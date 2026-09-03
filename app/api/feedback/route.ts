import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { GoogleGenAI, Type } from "@google/genai";
import { Prisma } from "@prisma/client";
import { prisma } from "@/app/lib/prisma";

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

async function getCurrentUser() {
  const cookieStore = await cookies();
  const userId = cookieStore.get("loop_user_id")?.value;

  if (!userId) {
    return null;
  }

  const parsedUserId = Number(userId);

  if (!Number.isInteger(parsedUserId) || parsedUserId <= 0) {
    return null;
  }

  const user = await prisma.user.findUnique({
    where: {
      id: parsedUserId,
    },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      workspaceId: true,
    },
  });

  return user;
}

// GET — Fetch feedback for the current workspace
export async function GET(request: Request) {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      );
    }

    if (!user.workspaceId) {
      return NextResponse.json(
        { error: "User is not assigned to a workspace" },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);

    const search = searchParams.get("search") || "";
    const sentiment = searchParams.get("sentiment") || "";
    const status = searchParams.get("status") || "";
    const theme = searchParams.get("theme") || "";

    const page = Math.max(Number(searchParams.get("page")) || 1, 1);

    const limit = Math.min(
      Math.max(Number(searchParams.get("limit")) || 5, 1),
      100
    );

    const skip = (page - 1) * limit;

    const where: Prisma.FeedbackWhereInput = {
      workspaceId: user.workspaceId,
    };

    if (search) {
      where.OR = [
        {
          customerName: {
            contains: search,
            mode: "insensitive",
          },
        },
        {
          feedback: {
            contains: search,
            mode: "insensitive",
          },
        },
      ];
    }

    if (sentiment) {
      where.sentiment = sentiment;
    }

    if (status) {
      where.status = status;
    }

    if (theme) {
      where.theme = theme;
    }

    const [feedbacks, total] = await Promise.all([
      prisma.feedback.findMany({
        where,
        orderBy: {
          createdAt: "desc",
        },
        skip,
        take: limit,
      }),

      prisma.feedback.count({
        where,
      }),
    ]);

    return NextResponse.json({
      feedbacks,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    });
  } catch (error) {
    console.error("FEEDBACK GET ERROR:", error);

    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Failed to load feedback",
      },
      { status: 500 }
    );
  }
}

// POST — AI classify and save feedback
export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      );
    }

    if (!user.workspaceId) {
      return NextResponse.json(
        { error: "User is not assigned to a workspace" },
        { status: 403 }
      );
    }

    // Only ADMIN and ANALYST can add feedback
    if (user.role !== "ADMIN" && user.role !== "ANALYST") {
      return NextResponse.json(
        { error: "You do not have permission to add feedback" },
        { status: 403 }
      );
    }

    const { customerName, feedback, channel } = await request.json();

    if (!customerName || !feedback) {
      return NextResponse.json(
        {
          error: "Customer name and feedback are required",
        },
        { status: 400 }
      );
    }

    if (!process.env.GEMINI_API_KEY) {
      return NextResponse.json(
        {
          error: "Gemini API key is not configured",
        },
        { status: 500 }
      );
    }

    const prompt = `
You are an AI customer feedback analyst.

Analyze the following customer feedback.

Customer:
${customerName}

Feedback:
${feedback}

Classify the feedback into exactly one sentiment and exactly one theme.

Allowed sentiments:
- Positive
- Negative
- Neutral

Allowed themes:
- Bug
- Performance
- Billing
- UI/UX
- Product
- Support
- Security
- Other

Return only the classification.
`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            sentiment: {
              type: Type.STRING,
              enum: ["Positive", "Negative", "Neutral"],
            },
            theme: {
              type: Type.STRING,
              enum: [
                "Bug",
                "Performance",
                "Billing",
                "UI/UX",
                "Product",
                "Support",
                "Security",
                "Other",
              ],
            },
          },
          required: ["sentiment", "theme"],
        },
      },
    });

    const result = JSON.parse(response.text || "{}");

    const allowedSentiments = [
      "Positive",
      "Negative",
      "Neutral",
    ];

    const allowedThemes = [
      "Bug",
      "Performance",
      "Billing",
      "UI/UX",
      "Product",
      "Support",
      "Security",
      "Other",
    ];

    const sentiment = allowedSentiments.includes(result.sentiment)
      ? result.sentiment
      : "Neutral";

    const theme = allowedThemes.includes(result.theme)
      ? result.theme
      : "Other";

    const savedFeedback = await prisma.feedback.create({
      data: {
        customerName,
        feedback,
        sentiment,
        theme,
        channel: channel || "Manual",
        status: "NEW",
        workspaceId: user.workspaceId,
      },
    });

    return NextResponse.json(
      {
        message: "Feedback analyzed successfully",
        feedback: savedFeedback,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("FEEDBACK POST ERROR:", error);

    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Failed to analyze feedback",
      },
      { status: 500 }
    );
  }
}

// PATCH — Update feedback status
export async function PATCH(request: Request) {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      );
    }

    if (!user.workspaceId) {
      return NextResponse.json(
        { error: "User is not assigned to a workspace" },
        { status: 403 }
      );
    }

    // VIEWER IS STRICTLY READ-ONLY
    if (user.role === "VIEWER") {
  return NextResponse.json(
    { error: "Viewers cannot change feedback status" },
    { status: 403 }
  );
}

    // Only ADMIN and ANALYST can update feedback
    if (user.role !== "ADMIN" && user.role !== "ANALYST") {
      return NextResponse.json(
        {
          error: "You do not have permission to update feedback",
        },
        { status: 403 }
      );
    }

    const body = await request.json();

    const id = Number(body.id);
    const status = body.status;

    if (!Number.isInteger(id) || id <= 0 || !status) {
      return NextResponse.json(
        {
          error: "Valid feedback ID and status are required",
        },
        { status: 400 }
      );
    }

    const allowedStatuses = [
      "NEW",
      "REVIEWED",
      "ACTIONED",
    ];

    if (!allowedStatuses.includes(status)) {
      return NextResponse.json(
        {
          error: "Invalid status",
        },
        { status: 400 }
      );
    }

    // Find feedback only inside the current user's workspace
    const existingFeedback = await prisma.feedback.findFirst({
      where: {
        id,
        workspaceId: user.workspaceId,
      },
    });

    if (!existingFeedback) {
      return NextResponse.json(
        {
          error: "Feedback not found",
        },
        { status: 404 }
      );
    }

    const updatedFeedback = await prisma.feedback.update({
      where: {
        id: existingFeedback.id,
      },
      data: {
        status,
      },
    });

    return NextResponse.json(updatedFeedback);
  } catch (error) {
    console.error("FEEDBACK UPDATE ERROR:", error);

    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Failed to update feedback",
      },
      { status: 500 }
    );
  }
}
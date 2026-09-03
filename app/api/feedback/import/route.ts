import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { GoogleGenAI, Type } from "@google/genai";
import { prisma } from "@/app/lib/prisma";

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

const allowedSentiments = ["Positive", "Negative", "Neutral"];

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

async function getCurrentUser() {
  const cookieStore = await cookies();
  const userId = cookieStore.get("loop_user_id")?.value;

  if (!userId) {
    return null;
  }

  return prisma.user.findUnique({
    where: {
      id: Number(userId),
    },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      workspaceId: true,
    },
  });
}

function fallbackClassification(feedback: string) {
  const text = feedback.toLowerCase();

  let sentiment = "Neutral";
  let theme = "Other";

  const positiveWords = [
    "good",
    "great",
    "excellent",
    "love",
    "helpful",
    "easy",
    "happy",
    "amazing",
    "fast",
    "useful",
    "perfect",
  ];

  const negativeWords = [
    "bad",
    "terrible",
    "slow",
    "failed",
    "failure",
    "problem",
    "issue",
    "bug",
    "confusing",
    "hate",
    "error",
    "poor",
  ];

  const positiveCount = positiveWords.filter((word) =>
    text.includes(word)
  ).length;

  const negativeCount = negativeWords.filter((word) =>
    text.includes(word)
  ).length;

  if (positiveCount > negativeCount) {
    sentiment = "Positive";
  } else if (negativeCount > positiveCount) {
    sentiment = "Negative";
  }

  if (
    text.includes("payment") ||
    text.includes("billing") ||
    text.includes("charge") ||
    text.includes("refund")
  ) {
    theme = "Billing";
  } else if (
    text.includes("slow") ||
    text.includes("speed") ||
    text.includes("performance")
  ) {
    theme = "Performance";
  } else if (
    text.includes("bug") ||
    text.includes("error") ||
    text.includes("crash") ||
    text.includes("failed") ||
    text.includes("failure")
  ) {
    theme = "Bug";
  } else if (
    text.includes("interface") ||
    text.includes("design") ||
    text.includes("button") ||
    text.includes("layout") ||
    text.includes("confusing") ||
    text.includes("ui")
  ) {
    theme = "UI/UX";
  } else if (
    text.includes("support") ||
    text.includes("customer service") ||
    text.includes("help")
  ) {
    theme = "Support";
  } else if (
    text.includes("security") ||
    text.includes("password") ||
    text.includes("privacy")
  ) {
    theme = "Security";
  } else if (
    text.includes("feature") ||
    text.includes("product") ||
    text.includes("application") ||
    text.includes("app")
  ) {
    theme = "Product";
  }

  return {
    sentiment,
    theme,
  };
}

async function classifyFeedback(
  customerName: string,
  feedback: string
) {
  const fallback = fallbackClassification(feedback);

  if (!process.env.GEMINI_API_KEY) {
    return fallback;
  }

  try {
    const prompt = `
You are an AI customer feedback analyst.

Analyze this customer feedback.

Customer:
${customerName}

Feedback:
${feedback}

Return exactly one sentiment and one theme.

Allowed sentiments:
Positive
Negative
Neutral

Allowed themes:
Bug
Performance
Billing
UI/UX
Product
Support
Security
Other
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
              enum: allowedSentiments,
            },
            theme: {
              type: Type.STRING,
              enum: allowedThemes,
            },
          },
          required: ["sentiment", "theme"],
        },
      },
    });

    const result = JSON.parse(response.text || "{}");

    return {
      sentiment: allowedSentiments.includes(result.sentiment)
        ? result.sentiment
        : fallback.sentiment,

      theme: allowedThemes.includes(result.theme)
        ? result.theme
        : fallback.theme,
    };
  } catch (error) {
    console.error(
      "AI classification failed. Using fallback classification:",
      error
    );

    return fallback;
  }
}

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json(
        {
          error: "Authentication required",
        },
        { status: 401 }
      );
    }

    if (!user.workspaceId) {
      return NextResponse.json(
        {
          error: "User is not assigned to a workspace",
        },
        { status: 403 }
      );
    }

    if (user.role !== "ADMIN" && user.role !== "ANALYST") {
      return NextResponse.json(
        {
          error: "You do not have permission to import feedback",
        },
        { status: 403 }
      );
    }

    const formData = await request.formData();

    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        {
          error: "CSV file is required",
        },
        { status: 400 }
      );
    }

    if (!file.name.toLowerCase().endsWith(".csv")) {
      return NextResponse.json(
        {
          error: "Only CSV files are allowed",
        },
        { status: 400 }
      );
    }

    const csvText = await file.text();

    if (!csvText.trim()) {
      return NextResponse.json(
        {
          error: "CSV file is empty",
        },
        { status: 400 }
      );
    }

    const lines = csvText
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);

    if (lines.length < 2) {
      return NextResponse.json(
        {
          error:
            "CSV must contain a header row and at least one feedback row",
        },
        { status: 400 }
      );
    }

    const headers = lines[0]
      .split(",")
      .map((header) => header.trim().toLowerCase());

    const customerNameIndex = headers.indexOf("customername");
    const feedbackIndex = headers.indexOf("feedback");
    const channelIndex = headers.indexOf("channel");

    if (customerNameIndex === -1 || feedbackIndex === -1) {
      return NextResponse.json(
        {
          error:
            'CSV must contain "customerName" and "feedback" columns',
        },
        { status: 400 }
      );
    }

    let imported = 0;
    let failed = 0;

    const failedRows: Array<{
      row: number;
      reason: string;
    }> = [];

    for (let i = 1; i < lines.length; i++) {
      try {
        const values = lines[i].split(",");

        const customerName = values[customerNameIndex]?.trim();
        const feedback = values[feedbackIndex]?.trim();

        const channel =
          channelIndex !== -1
            ? values[channelIndex]?.trim() || "CSV"
            : "CSV";

        if (!customerName || !feedback) {
          failed++;
          failedRows.push({
            row: i + 1,
            reason: "Customer name or feedback is empty",
          });
          continue;
        }

        const classification = await classifyFeedback(
          customerName,
          feedback
        );

        await prisma.feedback.create({
          data: {
            customerName,
            feedback,
            sentiment: classification.sentiment,
            theme: classification.theme,
            channel,
            status: "NEW",
            workspaceId: user.workspaceId,
          },
        });

        imported++;
      } catch (error) {
        console.error(`CSV ROW ${i + 1} ERROR:`, error);

        failed++;

        failedRows.push({
          row: i + 1,
          reason:
            error instanceof Error
              ? error.message
              : "Unknown error",
        });
      }
    }

    return NextResponse.json({
      message: "CSV import completed",
      imported,
      failed,
      totalRows: lines.length - 1,
      failedRows,
    });
  } catch (error) {
    console.error("CSV IMPORT ERROR:", error);

    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Failed to import CSV",
      },
      { status: 500 }
    );
  }
}
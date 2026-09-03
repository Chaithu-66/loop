import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { GoogleGenAI } from "@google/genai";
import { prisma } from "@/app/lib/prisma";

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

async function getCurrentUser() {
  const cookieStore = await cookies();
  const userId = cookieStore.get("loop_user_id")?.value;

  if (!userId) return null;

  return prisma.user.findUnique({
    where: { id: Number(userId) },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      workspaceId: true,
    },
  });
}

function createFallbackAnswer(
  question: string,
  feedbacks: Array<{
    id: number;
    customerName: string;
    feedback: string;
    sentiment: string | null;
    theme: string | null;
    channel: string | null;
    status: string;
    createdAt: Date;
  }>
) {
  const q = question.toLowerCase();

  let relevant = feedbacks;

  // Filter by negative feedback
  if (
    q.includes("negative") ||
    q.includes("unhappy") ||
    q.includes("problem") ||
    q.includes("issue") ||
    q.includes("complaint")
  ) {
    relevant = feedbacks.filter(
      (item) => item.sentiment === "Negative"
    );
  }

  // Filter by positive feedback
  if (
    q.includes("positive") ||
    q.includes("happy") ||
    q.includes("good")
  ) {
    relevant = feedbacks.filter(
      (item) => item.sentiment === "Positive"
    );
  }

  // Detect requested theme
  const themes = [
    "Bug",
    "Performance",
    "Billing",
    "UI/UX",
    "Product",
    "Support",
    "Security",
    "Other",
  ];

  const requestedTheme = themes.find((theme) =>
    q.includes(theme.toLowerCase())
  );

  if (requestedTheme) {
    relevant = feedbacks.filter(
      (item) => item.theme === requestedTheme
    );
  }

  if (relevant.length === 0) {
    return {
      answer:
        "I could not find enough matching customer feedback in this workspace to answer that question.",
      sources: [],
    };
  }

  // Theme counts
  const themeCounts: Record<string, number> = {};

  for (const item of relevant) {
    const theme = item.theme || "Other";
    themeCounts[theme] = (themeCounts[theme] || 0) + 1;
  }

  const sortedThemes = Object.entries(themeCounts).sort(
    (a, b) => b[1] - a[1]
  );

  const topTheme = sortedThemes[0];

  // Sentiment counts
  const sentimentCounts = {
    Positive: 0,
    Negative: 0,
    Neutral: 0,
  };

  for (const item of relevant) {
    if (item.sentiment === "Positive") {
      sentimentCounts.Positive++;
    } else if (item.sentiment === "Negative") {
      sentimentCounts.Negative++;
    } else {
      sentimentCounts.Neutral++;
    }
  }

  let answer = "";

  if (requestedTheme) {
    answer += `I found ${relevant.length} customer feedback item${
      relevant.length === 1 ? "" : "s"
    } related to the ${requestedTheme} theme.\n\n`;
  } else {
    answer += `I analyzed ${relevant.length} relevant customer feedback item${
      relevant.length === 1 ? "" : "s"
    } from your workspace.\n\n`;
  }

  if (topTheme) {
    answer += `The most common theme in this feedback is ${topTheme[0]}, with ${topTheme[1]} item${
      topTheme[1] === 1 ? "" : "s"
    }.\n\n`;
  }

  answer += `Sentiment breakdown:\n`;
  answer += `• Positive: ${sentimentCounts.Positive}\n`;
  answer += `• Negative: ${sentimentCounts.Negative}\n`;
  answer += `• Neutral: ${sentimentCounts.Neutral}\n\n`;

  if (relevant.length > 0) {
    answer += "Key customer observations:\n";

    relevant.slice(0, 3).forEach((item) => {
      answer += `• Feedback #${item.id}: ${item.feedback}\n`;
    });
  }

  answer +=
    "\nThis answer is based only on customer feedback available in the current workspace.";

  const sources = relevant.slice(0, 10).map((item) => ({
    id: item.id,
    customerName: item.customerName,
    feedback: item.feedback,
    sentiment: item.sentiment,
    theme: item.theme,
    channel: item.channel,
    createdAt: item.createdAt,
  }));

  return {
    answer,
    sources,
  };
}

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

    const body = await request.json();
    const question = body.question?.trim();

    if (!question) {
      return NextResponse.json(
        { error: "Question is required" },
        { status: 400 }
      );
    }

    // Get feedback ONLY from the current workspace.
    const feedbacks = await prisma.feedback.findMany({
      where: {
        workspaceId: user.workspaceId,
      },
      select: {
        id: true,
        customerName: true,
        feedback: true,
        sentiment: true,
        theme: true,
        channel: true,
        status: true,
        createdAt: true,
      },
      orderBy: {
        createdAt: "desc",
      },
      take: 100,
    });

    if (feedbacks.length === 0) {
      return NextResponse.json({
        answer:
          "There is not enough customer feedback in your workspace yet to answer this question.",
        sources: [],
      });
    }

    /*
     * Try Gemini first.
     *
     * If Gemini quota is available, use the AI answer.
     * If Gemini returns 429 or another error, automatically
     * use the local fallback based on real database feedback.
     */

    if (process.env.GEMINI_API_KEY) {
      try {
        const context = feedbacks
          .map(
            (item) => `
Feedback ID: ${item.id}
Customer: ${item.customerName}
Feedback: ${item.feedback}
Sentiment: ${item.sentiment || "Unknown"}
Theme: ${item.theme || "Unknown"}
Channel: ${item.channel || "Unknown"}
Status: ${item.status}
Date: ${item.createdAt.toISOString()}
`
          )
          .join("\n---\n");

        const prompt = `
You are LOOP, an AI customer feedback intelligence assistant.

Answer the user's question ONLY using the customer feedback data provided below.

IMPORTANT RULES:
1. Do not invent customer feedback.
2. Do not make up statistics.
3. If there is not enough information, say so.
4. Base important claims on the provided feedback.
5. Mention specific Feedback IDs when using evidence.
6. Keep the answer concise and business-friendly.
7. If the user asks about negative feedback, focus on negative feedback.
8. If the user asks about a theme, use the matching theme.
9. You are answering for the current workspace only.

USER QUESTION:
${question}

CUSTOMER FEEDBACK DATA:
${context}

Provide a clear business-friendly answer.
`;

        const response = await ai.models.generateContent({
          model: "gemini-3.5-flash",
          contents: prompt,
        });

        const answer =
          response.text?.trim() ||
          "I could not generate an answer from the available feedback.";

        const sources = feedbacks
          .filter((item) =>
            answer.includes(`Feedback #${item.id}`)
          )
          .slice(0, 10)
          .map((item) => ({
            id: item.id,
            customerName: item.customerName,
            feedback: item.feedback,
            sentiment: item.sentiment,
            theme: item.theme,
            channel: item.channel,
            createdAt: item.createdAt,
          }));

        return NextResponse.json({
          answer,
          sources,
          mode: "AI",
        });
      } catch (aiError) {
        console.warn(
          "Gemini unavailable. Using local Ask LOOP fallback.",
          aiError
        );
      }
    }

    // Gemini unavailable/quota exceeded.
    const fallback = createFallbackAnswer(
      question,
      feedbacks
    );

    return NextResponse.json({
      ...fallback,
      mode: "Fallback",
    });
  } catch (error) {
    console.error("ASK LOOP ERROR:", error);

    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Failed to process Ask LOOP question",
      },
      { status: 500 }
    );
  }
}
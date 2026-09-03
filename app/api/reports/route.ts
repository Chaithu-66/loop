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

function createFallbackReport(
  feedbacks: Array<{
    id: number;
    customerName: string;
    feedback: string;
    sentiment: string | null;
    theme: string | null;
    channel: string | null;
    createdAt: Date;
  }>
) {
  const total = feedbacks.length;

  const positive = feedbacks.filter(
    (item) => item.sentiment === "Positive"
  ).length;

  const negative = feedbacks.filter(
    (item) => item.sentiment === "Negative"
  ).length;

  const neutral = feedbacks.filter(
    (item) => item.sentiment === "Neutral"
  ).length;

  const themeCounts: Record<string, number> = {};

  for (const item of feedbacks) {
    const theme = item.theme || "Other";
    themeCounts[theme] = (themeCounts[theme] || 0) + 1;
  }

  const topThemes = Object.entries(themeCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  const negativeFeedback = feedbacks
    .filter((item) => item.sentiment === "Negative")
    .slice(0, 3);

  const quotes = feedbacks.slice(0, 5);

  let report = `# Voice-of-Customer Report

## Executive Summary

This report analyzes ${total} customer feedback item${
    total === 1 ? "" : "s"
  } from the selected reporting period.

The overall sentiment shows ${positive} positive, ${negative} negative, and ${neutral} neutral feedback items.

## Sentiment Overview

- Positive: ${positive}
- Negative: ${negative}
- Neutral: ${neutral}

## Top Customer Themes

`;

  if (topThemes.length === 0) {
    report += "No themes were available.\n";
  } else {
    topThemes.forEach(([theme, count], index) => {
      report += `${index + 1}. ${theme}: ${count} feedback item${
        count === 1 ? "" : "s"
      }\n`;
    });
  }

  report += `

## Sentiment Insights

`;

  if (negative > positive) {
    report +=
      "Negative feedback is higher than positive feedback. The team should prioritize the most frequently reported customer issues.\n";
  } else if (positive > negative) {
    report +=
      "Positive feedback is higher than negative feedback, indicating generally favorable customer sentiment.\n";
  } else {
    report +=
      "Positive and negative feedback are relatively balanced during this period.\n";
  }

  report += `

## Notable Customer Feedback

`;

  quotes.forEach((item) => {
    report += `- Customer ${item.customerName}: "${item.feedback}"\n`;
  });

  report += `

## Recommended Actions

`;

  if (negativeFeedback.length > 0) {
    report +=
      "1. Review the most common negative themes and prioritize recurring customer problems.\n";
    report +=
      "2. Investigate negative feedback from frequently affected channels.\n";
    report +=
      "3. Convert recurring complaints into product or support improvement tasks.\n";
  } else {
    report +=
      "1. Continue monitoring customer sentiment and emerging themes.\n";
    report +=
      "2. Identify successful product experiences and maintain them.\n";
    report +=
      "3. Continue collecting feedback across multiple channels.\n";
  }

  report += `

## Conclusion

The VoC analysis provides a consolidated view of customer sentiment, recurring themes, and notable feedback. These insights can help the organization prioritize product, support, and customer-experience improvements.

This report is based only on feedback available in the current workspace.
`;

  return report;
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

    if (user.role !== "ADMIN" && user.role !== "ANALYST") {
      return NextResponse.json(
        { error: "You do not have permission to generate reports" },
        { status: 403 }
      );
    }

    const body = await request.json();

    const periodStart = body.periodStart
      ? new Date(body.periodStart)
      : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

    const periodEnd = body.periodEnd
      ? new Date(body.periodEnd)
      : new Date();

    if (
      Number.isNaN(periodStart.getTime()) ||
      Number.isNaN(periodEnd.getTime())
    ) {
      return NextResponse.json(
        { error: "Invalid reporting dates" },
        { status: 400 }
      );
    }

    if (periodStart > periodEnd) {
      return NextResponse.json(
        { error: "Start date must be before end date" },
        { status: 400 }
      );
    }

    const feedbacks = await prisma.feedback.findMany({
      where: {
        workspaceId: user.workspaceId,
        createdAt: {
          gte: periodStart,
          lte: periodEnd,
        },
      },
      select: {
        id: true,
        customerName: true,
        feedback: true,
        sentiment: true,
        theme: true,
        channel: true,
        createdAt: true,
      },
      orderBy: {
        createdAt: "desc",
      },
      take: 500,
    });

    if (feedbacks.length === 0) {
      return NextResponse.json(
        {
          error:
            "No customer feedback was found for the selected reporting period.",
        },
        { status: 404 }
      );
    }

    let reportContent = "";

    /*
     * Try Gemini first.
     * If Gemini quota is unavailable, use local fallback.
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
Date: ${item.createdAt.toISOString()}
`
          )
          .join("\n---\n");

        const prompt = `
You are LOOP, an AI Voice-of-Customer analyst.

Create a professional Voice-of-Customer report using ONLY the customer feedback provided below.

Reporting period:
${periodStart.toISOString()} to ${periodEnd.toISOString()}

IMPORTANT:
- Do not invent feedback.
- Do not invent statistics.
- Use only the provided customer feedback.
- Mention actual feedback when giving examples.
- Identify the most important themes.
- Summarize positive, negative and neutral sentiment.
- Identify important sentiment patterns or shifts if supported by the data.
- Include notable customer quotes.
- Provide practical recommended actions.
- Keep the report professional and suitable for a business presentation.

Use these sections:

# Voice-of-Customer Report

## Executive Summary

## Sentiment Overview

## Top Customer Themes

## Sentiment Insights

## Notable Customer Feedback

## Recommended Actions

## Conclusion

CUSTOMER FEEDBACK:
${context}
`;

        const response = await ai.models.generateContent({
          model: "gemini-3.5-flash",
          contents: prompt,
        });

        reportContent =
          response.text?.trim() || createFallbackReport(feedbacks);
      } catch (aiError) {
        console.warn(
          "Gemini unavailable for VoC report. Using local fallback.",
          aiError
        );

        reportContent = createFallbackReport(feedbacks);
      }
    } else {
      reportContent = createFallbackReport(feedbacks);
    }

    const report = await prisma.report.create({
      data: {
        title: "Voice-of-Customer Report",
        periodStart,
        periodEnd,
        content: reportContent,
        workspaceId: user.workspaceId,
      },
    });

    return NextResponse.json(
      {
        message: "VoC report generated successfully",
        report,
        feedbackCount: feedbacks.length,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("REPORT GENERATION ERROR:", error);

    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Failed to generate VoC report",
      },
      { status: 500 }
    );
  }
}

/*
 * GET — List saved reports for current workspace
 */
export async function GET() {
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

    const reports = await prisma.report.findMany({
      where: {
        workspaceId: user.workspaceId,
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return NextResponse.json({
      reports,
    });
  } catch (error) {
    console.error("REPORT GET ERROR:", error);

    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Failed to load reports",
      },
      { status: 500 }
    );
  }
}
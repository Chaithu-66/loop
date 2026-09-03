import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import { prisma } from "@/app/lib/prisma";

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

export async function GET() {
  try {
    if (!process.env.GEMINI_API_KEY) {
      return NextResponse.json(
        { error: "Gemini API key is not configured" },
        { status: 500 }
      );
    }

    const feedbacks = await prisma.feedback.findMany({
      orderBy: {
        createdAt: "desc",
      },
      take: 200,
      select: {
        customerName: true,
        feedback: true,
        sentiment: true,
        theme: true,
        status: true,
      },
    });

    if (feedbacks.length === 0) {
      return NextResponse.json({
        report: "No customer feedback is available to generate a report.",
      });
    }

    const feedbackContext = feedbacks
      .map(
        (item, index) =>
          `${index + 1}. Customer: ${item.customerName}
Feedback: ${item.feedback}
Sentiment: ${item.sentiment || "Not analyzed"}
Theme: ${item.theme || "Other"}
Status: ${item.status}`
      )
      .join("\n\n");

    const prompt = `
You are LOOP, an AI Customer Feedback Intelligence assistant.

Create a Voice of Customer report using ONLY the customer feedback provided below.

Do not invent information.

Create a professional business report with these sections:

1. Executive Summary
2. Overall Customer Sentiment
3. Most Common Themes
4. Major Customer Problems
5. Positive Customer Feedback
6. Key Insights
7. Recommended Actions

Keep the report clear, concise, and useful for a business team.

CUSTOMER FEEDBACK:
${feedbackContext}
`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
    });

    const report = response.text;

    return NextResponse.json({
      report: report || "Could not generate the Voice of Customer report.",
    });
  } catch (error) {
    console.error("VOICE OF CUSTOMER ERROR:", error);

    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Failed to generate Voice of Customer report",
      },
      { status: 500 }
    );
  }
}
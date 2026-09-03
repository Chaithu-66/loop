import { NextResponse } from "next/server";
import { prisma } from "@/app/lib/prisma";

export async function GET() {
  try {
    const feedbacks = await prisma.feedback.findMany({
      orderBy: {
        createdAt: "desc",
      },
    });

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

    return NextResponse.json({
      total,
      positive,
      negative,
      neutral,
      feedbacks,
    });
  } catch (error) {
    console.error("ANALYSIS ERROR:", error);

    return NextResponse.json(
      { error: "Failed to analyze feedback" },
      { status: 500 }
    );
  }
}
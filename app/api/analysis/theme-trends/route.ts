import { NextResponse } from "next/server";
import { prisma } from "@/app/lib/prisma";

export async function GET() {
  try {
    const feedbacks = await prisma.feedback.findMany({
      select: {
        theme: true,
      },
    });

    const themeCounts: Record<string, number> = {};

    feedbacks.forEach((item) => {
      const theme = item.theme || "Other";

      themeCounts[theme] = (themeCounts[theme] || 0) + 1;
    });

    const trends = Object.entries(themeCounts)
      .map(([theme, count]) => ({
        theme,
        count,
      }))
      .sort((a, b) => b.count - a.count);

    return NextResponse.json({
      trends,
    });
  } catch (error) {
    console.error("THEME TRENDS ERROR:", error);

    return NextResponse.json(
      {
        error: "Failed to load theme trends",
      },
      { status: 500 }
    );
  }
}
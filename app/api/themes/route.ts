import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "@/app/lib/prisma";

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

    const feedbacks = await prisma.feedback.findMany({
      where: {
        workspaceId: user.workspaceId,
        theme: {
          not: null,
        },
      },
      select: {
        id: true,
        customerName: true,
        feedback: true,
        theme: true,
        sentiment: true,
        createdAt: true,
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    const themeMap: Record<
      string,
      {
        count: number;
        positive: number;
        negative: number;
        neutral: number;
        recentCount: number;
      }
    > = {};

    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    for (const item of feedbacks) {
      const theme = item.theme || "Other";

      if (!themeMap[theme]) {
        themeMap[theme] = {
          count: 0,
          positive: 0,
          negative: 0,
          neutral: 0,
          recentCount: 0,
        };
      }

      themeMap[theme].count++;

      if (item.sentiment === "Positive") {
        themeMap[theme].positive++;
      } else if (item.sentiment === "Negative") {
        themeMap[theme].negative++;
      } else {
        themeMap[theme].neutral++;
      }

      if (new Date(item.createdAt) >= sevenDaysAgo) {
        themeMap[theme].recentCount++;
      }
    }

    const themes = Object.entries(themeMap)
      .map(([name, data]) => ({
        name,
        ...data,
      }))
      .sort((a, b) => b.count - a.count);

    return NextResponse.json({
      themes,
      totalFeedback: feedbacks.length,
      feedbacks,
    });
  } catch (error) {
    console.error("THEMES API ERROR:", error);

    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Failed to load theme trends",
      },
      { status: 500 }
    );
  }
}
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "@/app/lib/prisma";

type SimulatedFeedback = {
  customerName: string;
  feedback: string;
  sentiment: string;
  theme: string;
};

const channelFeedback: Record<string, SimulatedFeedback[]> = {
  Email: [
    {
      customerName: "Rahul",
      feedback: "The new dashboard is very useful and easy to understand.",
      sentiment: "Positive",
      theme: "UI/UX",
    },
    {
      customerName: "Priya",
      feedback: "My payment failed twice even though money was deducted.",
      sentiment: "Negative",
      theme: "Billing",
    },
    {
      customerName: "Arun",
      feedback: "The application takes too long to load.",
      sentiment: "Negative",
      theme: "Performance",
    },
  ],

  Chat: [
    {
      customerName: "Sneha",
      feedback: "The support team solved my problem very quickly.",
      sentiment: "Positive",
      theme: "Support",
    },
    {
      customerName: "Vikram",
      feedback: "I cannot log in after updating my password.",
      sentiment: "Negative",
      theme: "Bug",
    },
    {
      customerName: "Ananya",
      feedback: "The mobile interface is confusing.",
      sentiment: "Negative",
      theme: "UI/UX",
    },
  ],

  "Social Media": [
    {
      customerName: "Kiran",
      feedback: "I really like the new features in the application.",
      sentiment: "Positive",
      theme: "Product",
    },
    {
      customerName: "Meera",
      feedback: "The app crashes whenever I open the reports section.",
      sentiment: "Negative",
      theme: "Bug",
    },
    {
      customerName: "Rohit",
      feedback: "Please improve the response time of the application.",
      sentiment: "Negative",
      theme: "Performance",
    },
  ],
};

export async function POST(request: Request) {
  try {
    // Get logged-in user
    const cookieStore = await cookies();
    const userId = cookieStore.get("loop_user_id")?.value;

    if (!userId) {
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      );
    }

    // Find user and workspace
    const user = await prisma.user.findUnique({
      where: {
        id: Number(userId),
      },
      select: {
        id: true,
        role: true,
        workspaceId: true,
      },
    });

    if (!user) {
      return NextResponse.json(
        { error: "User not found" },
        { status: 401 }
      );
    }

    if (!user.workspaceId) {
      return NextResponse.json(
        { error: "User is not assigned to a workspace" },
        { status: 403 }
      );
    }

    // Only Admin and Analyst can ingest feedback
    if (user.role !== "ADMIN" && user.role !== "ANALYST") {
      return NextResponse.json(
        {
          error: "You do not have permission to simulate feedback",
        },
        { status: 403 }
      );
    }

    const body = await request.json();
    const channel = body.channel;

    if (!channel || !channelFeedback[channel]) {
      return NextResponse.json(
        {
          error: "Invalid channel",
        },
        { status: 400 }
      );
    }

    const items = channelFeedback[channel];

    // Add all simulated feedback to the user's workspace
    const imported = await prisma.$transaction(
      items.map((item) =>
        prisma.feedback.create({
          data: {
            customerName: item.customerName,
            feedback: item.feedback,
            sentiment: item.sentiment,
            theme: item.theme,
            channel,
            status: "NEW",
            workspaceId: user.workspaceId!,
          },
        })
      )
    );

    return NextResponse.json({
      message: `${channel} feedback simulated successfully`,
      channel,
      imported: imported.length,
      feedback: imported,
    });
  } catch (error) {
    console.error("SIMULATE FEEDBACK ERROR:", error);

    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Failed to simulate feedback",
      },
      { status: 500 }
    );
  }
}
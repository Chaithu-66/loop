import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import bcrypt from "bcryptjs";
import { prisma } from "@/app/lib/prisma";

async function getCurrentUser() {
  const cookieStore = await cookies();
  const userId = cookieStore.get("loop_user_id")?.value;

  if (!userId) {
    return null;
  }

  const user = await prisma.user.findUnique({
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

  return user;
}

// GET — Admin can view workspace members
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

    if (user.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Only workspace admins can manage members" },
        { status: 403 }
      );
    }

    const members = await prisma.user.findMany({
      where: {
        workspaceId: user.workspaceId,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
      },
      orderBy: {
        createdAt: "asc",
      },
    });

    return NextResponse.json({
      members,
      total: members.length,
    });
  } catch (error) {
    console.error("MEMBERS GET ERROR:", error);

    return NextResponse.json(
      { error: "Failed to load workspace members" },
      { status: 500 }
    );
  }
}

// POST — Admin can add a new workspace member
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

    if (user.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Only workspace admins can add members" },
        { status: 403 }
      );
    }

    const { name, email, password, role } = await request.json();

    if (!name || !email || !password || !role) {
      return NextResponse.json(
        {
          error: "Name, email, password and role are required",
        },
        { status: 400 }
      );
    }

    const allowedRoles = ["ADMIN", "ANALYST", "VIEWER"];

    if (!allowedRoles.includes(role)) {
      return NextResponse.json(
        { error: "Invalid role" },
        { status: 400 }
      );
    }

    const normalizedEmail = String(email).trim().toLowerCase();

    const existingUser = await prisma.user.findUnique({
      where: {
        email: normalizedEmail,
      },
    });

    if (existingUser) {
      return NextResponse.json(
        { error: "A user with this email already exists" },
        { status: 409 }
      );
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const newMember = await prisma.user.create({
      data: {
        name: String(name).trim(),
        email: normalizedEmail,
        password: hashedPassword,
        role,
        workspaceId: user.workspaceId,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        workspaceId: true,
        createdAt: true,
      },
    });

    return NextResponse.json(
      {
        message: "Member added successfully",
        member: newMember,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("MEMBERS POST ERROR:", error);

    return NextResponse.json(
      { error: "Failed to add member" },
      { status: 500 }
    );
  }
}

// PATCH — Admin can change a member's role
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

    if (user.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Only workspace admins can change member roles" },
        { status: 403 }
      );
    }

    const { id, role } = await request.json();

    if (!id || !role) {
      return NextResponse.json(
        { error: "Member ID and role are required" },
        { status: 400 }
      );
    }

    const allowedRoles = ["ADMIN", "ANALYST", "VIEWER"];

    if (!allowedRoles.includes(role)) {
      return NextResponse.json(
        { error: "Invalid role" },
        { status: 400 }
      );
    }

    const member = await prisma.user.findFirst({
      where: {
        id: Number(id),
        workspaceId: user.workspaceId,
      },
    });

    if (!member) {
      return NextResponse.json(
        { error: "Member not found in your workspace" },
        { status: 404 }
      );
    }

    const updatedMember = await prisma.user.update({
      where: {
        id: member.id,
      },
      data: {
        role,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        workspaceId: true,
        createdAt: true,
      },
    });

    return NextResponse.json({
      message: "Member role updated successfully",
      member: updatedMember,
    });
  } catch (error) {
    console.error("MEMBERS PATCH ERROR:", error);

    return NextResponse.json(
      { error: "Failed to update member role" },
      { status: 500 }
    );
  }
}

// DELETE — Admin can remove a member
export async function DELETE(request: Request) {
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

    if (user.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Only workspace admins can remove members" },
        { status: 403 }
      );
    }

    const { id } = await request.json();

    if (!id) {
      return NextResponse.json(
        { error: "Member ID is required" },
        { status: 400 }
      );
    }

    const member = await prisma.user.findFirst({
      where: {
        id: Number(id),
        workspaceId: user.workspaceId,
      },
    });

    if (!member) {
      return NextResponse.json(
        { error: "Member not found in your workspace" },
        { status: 404 }
      );
    }

    if (member.id === user.id) {
      return NextResponse.json(
        { error: "You cannot remove your own account" },
        { status: 400 }
      );
    }

    await prisma.user.delete({
      where: {
        id: member.id,
      },
    });

    return NextResponse.json({
      message: "Member removed successfully",
    });
  } catch (error) {
    console.error("MEMBERS DELETE ERROR:", error);

    return NextResponse.json(
      { error: "Failed to remove member" },
      { status: 500 }
    );
  }
}
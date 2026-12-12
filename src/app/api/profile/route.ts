import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import { z } from "zod";
import { destroyCurrentSession, getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { recalculateUserRankings } from "@/lib/ranking";

const UpdateProfileSchema = z.object({
  fullName: z.string().trim().min(2).max(100).optional(),
  department: z.string().trim().min(2).max(100).optional(),
  designation: z.enum(["STUDENT", "FACULTY"]).optional(),
  bio: z.string().trim().max(1000).optional(),
  avatarUrl: z.string().trim().max(500).nullable().optional(),
  onboardingCompleted: z.boolean().optional(),
});

export async function GET() {
  const current = await getCurrentUser();
  if (!current) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const profile = await prisma.user.findUnique({
    where: { id: current.id },
    select: {
      id: true,
      email: true,
      fullName: true,
      avatarUrl: true,
      department: true,
      designation: true,
      bio: true,
      onboardingCompleted: true,
      overallScore: true,
      createdAt: true,
      availability: true,
      contactPreference: true,
      userSkills: { include: { skill: true }, orderBy: { skillScore: "desc" } },
      portfolioLinks: { orderBy: { createdAt: "desc" } },
      cvDocuments: {
        orderBy: { uploadedAt: "desc" },
        take: 1,
        select: {
          id: true,
          originalName: true,
          mimeType: true,
          sizeBytes: true,
          extractionStatus: true,
          uploadedAt: true,
        },
      },
      cvAssessments: {
        orderBy: { createdAt: "desc" },
        take: 1,
        include: { evidenceItems: true },
      },
      feedbackReceived: {
        include: {
          author: { select: { id: true, fullName: true, department: true, designation: true } },
        },
        orderBy: { createdAt: "desc" },
      },
    },
  });

  return NextResponse.json({ profile });
}

export async function PATCH(req: Request) {
  const current = await getCurrentUser();
  if (!current) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = UpdateProfileSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid profile data." },
      { status: 400 }
    );
  }

  const updated = await prisma.user.update({
    where: { id: current.id },
    data: parsed.data,
    select: {
      id: true,
      fullName: true,
      department: true,
      designation: true,
      bio: true,
      avatarUrl: true,
      onboardingCompleted: true,
      overallScore: true,
    },
  });

  await recalculateUserRankings(current.id);

  return NextResponse.json({ user: updated });
}

export async function DELETE() {
  const current = await getCurrentUser();
  if (!current) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const docs = await prisma.cVDocument.findMany({
    where: { userId: current.id },
    select: { storagePath: true },
  });

  for (const doc of docs) {
    const absPath = path.resolve(process.cwd(), doc.storagePath);
    if (absPath.startsWith(path.resolve(process.cwd(), "storage")) && fs.existsSync(absPath)) {
      fs.unlinkSync(absPath);
    }
  }

  await destroyCurrentSession();
  await prisma.user.delete({ where: { id: current.id } });

  return NextResponse.json({ message: "Account and associated records deleted." });
}

import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const current = await getCurrentUser();
  if (!current) {
    return NextResponse.json({ user: null }, { status: 401 });
  }

  const fullUser = await prisma.user.findUnique({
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
      emailVerifiedAt: true,
      availability: true,
      contactPreference: true,
      userSkills: {
        include: { skill: true },
        orderBy: { skillScore: "desc" },
      },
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
      notifications: {
        orderBy: { createdAt: "desc" },
        take: 10,
      },
    },
  });

  return NextResponse.json({ user: fullUser });
}

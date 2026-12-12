import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { sanitizeContactDetails } from "@/lib/security";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const current = await getCurrentUser();

  const user = await prisma.user.findUnique({
    where: { id },
    include: {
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
          author: {
            select: {
              id: true,
              fullName: true,
              department: true,
              designation: true,
            },
          },
          task: { select: { id: true, title: true } },
        },
        orderBy: { createdAt: "desc" },
      },
    },
  });

  if (!user || !user.emailVerifiedAt) {
    return NextResponse.json({ error: "Provider not found." }, { status: 404 });
  }

  const isOwner = current?.id === user.id;

  return NextResponse.json({
    provider: {
      id: user.id,
      fullName: user.fullName,
      avatarUrl: user.avatarUrl,
      department: user.department,
      designation: user.designation,
      bio: user.bio,
      overallScore: user.overallScore,
      createdAt: user.createdAt,
      availability:
        user.availability && (user.availability.isVisible || isOwner)
          ? user.availability
          : null,
      contact: current
        ? sanitizeContactDetails(user.email, user.contactPreference, isOwner)
        : {
            preferredMethod: "SIGN_IN_REQUIRED",
            email: null,
            phone: null,
            portfolioContactUrl: null,
            otherContact: null,
            hasVisibleContact: false,
          },
      userSkills: user.userSkills,
      portfolioLinks: user.portfolioLinks,
      latestCv: user.cvDocuments[0] ?? null,
      latestAssessment: user.cvAssessments[0] ?? null,
      feedbackReceived: user.feedbackReceived,
    },
  });
}

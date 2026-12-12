import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { sanitizeContactDetails } from "@/lib/security";

const UpdateTaskStatusSchema = z.object({
  status: z.enum(["OPEN", "IN_PROGRESS", "COMPLETED", "CLOSED"]),
});

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const current = await getCurrentUser();

  const task = await prisma.task.findUnique({
    where: { id },
    include: {
      creator: {
        select: {
          id: true,
          fullName: true,
          email: true,
          department: true,
          designation: true,
          contactPreference: true,
        },
      },
      requiredSkills: { include: { skill: true } },
      matchResults: {
        orderBy: { matchScore: "desc" },
        include: {
          provider: {
            include: {
              availability: true,
              contactPreference: true,
              userSkills: { include: { skill: true } },
              portfolioLinks: {
                select: {
                  id: true,
                  title: true,
                  url: true,
                  platform: true,
                  inspectionStatus: true,
                },
              },
              evidenceItems: {
                select: {
                  id: true,
                  claimText: true,
                  category: true,
                  rationale: true,
                },
              },
              feedbackReceived: { select: { rating: true } },
            },
          },
        },
      },
    },
  });

  if (!task) {
    return NextResponse.json({ error: "Task not found." }, { status: 404 });
  }

  return NextResponse.json({
    task: {
      id: task.id,
      title: task.title,
      description: task.description,
      deliverables: task.deliverables,
      deadline: task.deadline,
      availabilityPref: task.availabilityPref,
      contactPref: task.contactPref,
      status: task.status,
      aiExtractedSkillsJson: task.aiExtractedSkillsJson,
      createdAt: task.createdAt,
      creator: {
        id: task.creator.id,
        fullName: task.creator.fullName,
        department: task.creator.department,
        designation: task.creator.designation,
        contact: current
          ? sanitizeContactDetails(
              task.creator.email,
              task.creator.contactPreference,
              current.id === task.creator.id
            )
          : null,
      },
      requiredSkills: task.requiredSkills,
      matchResults: task.matchResults.map((mr) => ({
        id: mr.id,
        providerId: mr.providerId,
        matchScore: mr.matchScore,
        skillMatchScore: mr.skillMatchScore,
        portfolioEvidenceScore: mr.portfolioEvidenceScore,
        cvEvidenceScore: mr.cvEvidenceScore,
        feedbackScore: mr.feedbackScore,
        availabilityScore: mr.availabilityScore,
        hasFeedback: mr.hasFeedback,
        explanation: mr.explanation,
        matchedSkillsJson: mr.matchedSkillsJson,
        missingSkillsJson: mr.missingSkillsJson,
        providerUsed: mr.providerUsed,
        provider: {
          id: mr.provider.id,
          fullName: mr.provider.fullName,
          department: mr.provider.department,
          designation: mr.provider.designation,
          overallScore: mr.provider.overallScore,
          availability: mr.provider.availability,
          userSkills: mr.provider.userSkills,
          portfolioLinks: mr.provider.portfolioLinks,
          evidenceItems: mr.provider.evidenceItems,
          feedbackCount: mr.provider.feedbackReceived.length,
          contact: current
            ? sanitizeContactDetails(
                mr.provider.email,
                mr.provider.contactPreference,
                current.id === mr.provider.id
              )
            : null,
        },
      })),
    },
  });
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const current = await getCurrentUser();
  if (!current) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const existing = await prisma.task.findUnique({ where: { id } });
  if (!existing || existing.creatorId !== current.id) {
    return NextResponse.json({ error: "Task not found or access denied." }, { status: 404 });
  }

  const body = await req.json().catch(() => null);
  const parsed = UpdateTaskStatusSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid status." }, { status: 400 });
  }

  const updated = await prisma.task.update({
    where: { id },
    data: { status: parsed.data.status },
  });

  return NextResponse.json({ task: updated });
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const current = await getCurrentUser();
  if (!current) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const existing = await prisma.task.findUnique({ where: { id } });
  if (!existing || existing.creatorId !== current.id) {
    return NextResponse.json({ error: "Task not found or access denied." }, { status: 404 });
  }

  await prisma.task.delete({ where: { id } });
  return NextResponse.json({ message: "Task deleted." });
}

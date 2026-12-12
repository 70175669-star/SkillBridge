import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { matchProvidersForTask } from "@/lib/ai/agents";

export async function POST(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const current = await getCurrentUser();
  if (!current) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const task = await prisma.task.findUnique({
    where: { id },
    include: { requiredSkills: { include: { skill: true } } },
  });

  if (!task) {
    return NextResponse.json({ error: "Task not found." }, { status: 404 });
  }
  if (task.creatorId !== current.id) {
    return NextResponse.json({ error: "Only the task creator can rerun matching." }, { status: 403 });
  }

  const candidates = await prisma.user.findMany({
    where: {
      id: { not: task.creatorId },
      emailVerifiedAt: { not: null },
      onboardingCompleted: true,
    },
    include: {
      userSkills: { include: { skill: true } },
      portfolioLinks: true,
      evidenceItems: true,
      feedbackReceived: true,
      availability: true,
    },
  });

  const matches = await matchProvidersForTask({
    taskTitle: task.title,
    taskDescription: task.description,
    availabilityPref: task.availabilityPref,
    requiredSkills: task.requiredSkills.map((rs) => ({
      skillName: rs.skill.name,
      minProficiency: rs.minProficiency,
    })),
    candidates: candidates.map((u) => ({ user: u })),
  });

  await prisma.matchResult.deleteMany({ where: { taskId: task.id } });

  for (const m of matches) {
    await prisma.matchResult.create({
      data: {
        taskId: task.id,
        providerId: m.providerId,
        matchScore: m.matchScore,
        skillMatchScore: m.skillMatchScore,
        portfolioEvidenceScore: m.portfolioEvidenceScore,
        cvEvidenceScore: m.cvEvidenceScore,
        feedbackScore: m.feedbackScore,
        availabilityScore: m.availabilityScore,
        hasFeedback: m.hasFeedback,
        explanation: m.explanation,
        matchedSkillsJson: JSON.stringify(m.matchedSkills),
        missingSkillsJson: JSON.stringify(m.missingSkills),
        providerUsed: m.providerUsed,
      },
    });
  }

  return NextResponse.json({ matchCount: matches.length });
}

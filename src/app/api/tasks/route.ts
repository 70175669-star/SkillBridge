import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { extractSkillsFromTaskDescription, matchProvidersForTask } from "@/lib/ai/agents";

const CreateTaskSchema = z.object({
  title: z.string().trim().min(4, "Task title must be at least 4 characters.").max(140),
  description: z.string().trim().min(15, "Provide a clear task description.").max(3000),
  deliverables: z.string().trim().max(1000).default(""),
  deadline: z.string().refine((val) => !Number.isNaN(Date.parse(val)), "Valid deadline is required."),
  availabilityPref: z.enum(["AVAILABLE", "ANY"]).default("AVAILABLE"),
  contactPref: z.enum(["EMAIL", "PHONE", "PORTFOLIO", "OTHER"]).default("EMAIL"),
  requiredSkills: z
    .array(
      z.object({
        skillName: z.string().trim().min(1).max(60),
        minProficiency: z.enum(["BEGINNER", "INTERMEDIATE", "ADVANCED"]).default("INTERMEDIATE"),
      })
    )
    .max(12)
    .default([]),
});

function toSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/\+\+/g, "pp")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const mineOnly = searchParams.get("mine") === "true";
  const current = await getCurrentUser();

  const tasks = await prisma.task.findMany({
    where: mineOnly && current ? { creatorId: current.id } : undefined,
    include: {
      creator: {
        select: { id: true, fullName: true, department: true, designation: true },
      },
      requiredSkills: { include: { skill: true } },
      _count: { select: { matchResults: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ tasks });
}

export async function POST(req: Request) {
  const current = await getCurrentUser();
  if (!current) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = CreateTaskSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid task details." },
      { status: 400 }
    );
  }

  const knownSkills = await prisma.skill.findMany();
  const aiExtracted = await extractSkillsFromTaskDescription(
    parsed.data.title,
    parsed.data.description,
    knownSkills.map((s) => s.name)
  );

  const combinedSkillSpecs = [...parsed.data.requiredSkills];
  if (combinedSkillSpecs.length === 0) {
    for (const sName of aiExtracted.slice(0, 5)) {
      combinedSkillSpecs.push({ skillName: sName, minProficiency: "INTERMEDIATE" });
    }
  }

  const resolvedSkillRows: Array<{ skillId: string; skillName: string; minProficiency: "BEGINNER" | "INTERMEDIATE" | "ADVANCED" }> = [];
  for (const item of combinedSkillSpecs) {
    const slug = toSlug(item.skillName) || `skill-${Date.now()}`;
    let skill = await prisma.skill.findFirst({
      where: { OR: [{ slug }, { name: item.skillName }] },
    });
    if (!skill) {
      skill = await prisma.skill.create({
        data: { name: item.skillName, slug, category: "Other" },
      });
    }
    if (!resolvedSkillRows.some((r) => r.skillId === skill.id)) {
      resolvedSkillRows.push({
        skillId: skill.id,
        skillName: skill.name,
        minProficiency: item.minProficiency,
      });
    }
  }

  const task = await prisma.task.create({
    data: {
      creatorId: current.id,
      title: parsed.data.title,
      description: parsed.data.description,
      deliverables: parsed.data.deliverables,
      deadline: new Date(parsed.data.deadline),
      availabilityPref: parsed.data.availabilityPref,
      contactPref: parsed.data.contactPref,
      aiExtractedSkillsJson: JSON.stringify(aiExtracted),
      requiredSkills: {
        create: resolvedSkillRows.map((r) => ({
          skillId: r.skillId,
          minProficiency: r.minProficiency,
        })),
      },
    },
    include: {
      requiredSkills: { include: { skill: true } },
    },
  });

  // Immediately run AI Project Matching Agent for this task
  const candidates = await prisma.user.findMany({
    where: {
      id: { not: current.id },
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
    requiredSkills: resolvedSkillRows.map((r) => ({
      skillName: r.skillName,
      minProficiency: r.minProficiency,
    })),
    candidates: candidates.map((u) => ({ user: u })),
  });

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

  // Notify top 3 matched providers
  for (const top of matches.slice(0, 3)) {
    await prisma.notification.create({
      data: {
        userId: top.providerId,
        type: "MATCH",
        title: `New Project Match: ${task.title}`,
        message: `You matched ${top.matchScore}/100 for a new task posted by ${current.fullName}.`,
        linkUrl: `/tasks/${task.id}`,
      },
    });
  }

  return NextResponse.json({ task, matchCount: matches.length }, { status: 201 });
}

import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { recalculateUserRankings } from "@/lib/ranking";

const UpsertSkillSchema = z.object({
  skillName: z.string().trim().min(1, "Skill name is required.").max(60),
  category: z.string().trim().max(60).optional(),
  proficiency: z.enum(["BEGINNER", "INTERMEDIATE", "ADVANCED"]),
  experienceDesc: z.string().trim().max(500).default(""),
  relatedLinks: z.array(z.string().trim().url()).max(10).default([]),
});

const DeleteSkillSchema = z.object({
  userSkillId: z.string().min(1),
});

function toSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/\+\+/g, "pp")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export async function POST(req: Request) {
  const current = await getCurrentUser();
  if (!current) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = UpsertSkillSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid skill details." },
      { status: 400 }
    );
  }

  const cleanName = parsed.data.skillName;
  const slug = toSlug(cleanName) || `skill-${Date.now()}`;

  let skill = await prisma.skill.findFirst({
    where: {
      OR: [{ slug }, { name: cleanName }],
    },
  });

  if (!skill) {
    skill = await prisma.skill.create({
      data: {
        name: cleanName,
        slug,
        category: parsed.data.category || "Other",
      },
    });
  }

  const userSkill = await prisma.userSkill.upsert({
    where: {
      userId_skillId: {
        userId: current.id,
        skillId: skill.id,
      },
    },
    update: {
      proficiency: parsed.data.proficiency,
      experienceDesc: parsed.data.experienceDesc,
      relatedLinksJson: JSON.stringify(parsed.data.relatedLinks),
    },
    create: {
      userId: current.id,
      skillId: skill.id,
      proficiency: parsed.data.proficiency,
      experienceDesc: parsed.data.experienceDesc,
      relatedLinksJson: JSON.stringify(parsed.data.relatedLinks),
    },
    include: { skill: true },
  });

  const overallScore = await recalculateUserRankings(current.id);
  const refreshed = await prisma.userSkill.findUnique({
    where: { id: userSkill.id },
    include: { skill: true },
  });

  return NextResponse.json({ userSkill: refreshed, overallScore }, { status: 201 });
}

export async function PATCH(req: Request) {
  return POST(req);
}

export async function DELETE(req: Request) {
  const current = await getCurrentUser();
  if (!current) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = DeleteSkillSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "userSkillId is required." }, { status: 400 });
  }

  const existing = await prisma.userSkill.findUnique({
    where: { id: parsed.data.userSkillId },
  });
  if (!existing || existing.userId !== current.id) {
    return NextResponse.json({ error: "Skill entry not found." }, { status: 404 });
  }

  await prisma.userSkill.delete({ where: { id: existing.id } });
  const overallScore = await recalculateUserRankings(current.id);

  return NextResponse.json({ message: "Skill removed.", overallScore });
}

import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const skillSlug = (searchParams.get("skill") || "").trim().toLowerCase();

  if (!skillSlug) {
    const overallTop = await prisma.user.findMany({
      where: { emailVerifiedAt: { not: null }, onboardingCompleted: true },
      orderBy: { overallScore: "desc" },
      take: 20,
      select: {
        id: true,
        fullName: true,
        department: true,
        designation: true,
        overallScore: true,
        availability: { select: { status: true } },
        userSkills: {
          orderBy: { skillScore: "desc" },
          take: 4,
          include: { skill: true },
        },
      },
    });
    return NextResponse.json({ mode: "overall", rankings: overallTop });
  }

  const skill = await prisma.skill.findFirst({
    where: {
      OR: [{ slug: skillSlug }, { name: skillSlug }],
    },
  });

  if (!skill) {
    return NextResponse.json({ mode: "skill", skill: null, rankings: [] });
  }

  const entries = await prisma.userSkill.findMany({
    where: {
      skillId: skill.id,
      user: { emailVerifiedAt: { not: null }, onboardingCompleted: true },
    },
    orderBy: { skillScore: "desc" },
    include: {
      user: {
        select: {
          id: true,
          fullName: true,
          department: true,
          designation: true,
          overallScore: true,
          availability: { select: { status: true } },
        },
      },
    },
  });

  return NextResponse.json({
    mode: "skill",
    skill,
    rankings: entries.map((e, index) => ({
      rank: index + 1,
      userId: e.user.id,
      fullName: e.user.fullName,
      department: e.user.department,
      designation: e.user.designation,
      proficiency: e.proficiency,
      skillScore: e.skillScore,
      evidenceStatus: e.evidenceStatus,
      overallScore: e.user.overallScore,
      availabilityStatus: e.user.availability?.status || "AVAILABLE",
    })),
  });
}

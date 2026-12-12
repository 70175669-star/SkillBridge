import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { sanitizeContactDetails } from "@/lib/security";

export async function GET(req: Request) {
  const current = await getCurrentUser();
  const { searchParams } = new URL(req.url);
  const q = (searchParams.get("q") || "").trim().toLowerCase();
  const skillFilter = (searchParams.get("skill") || "").trim().toLowerCase();
  const departmentFilter = (searchParams.get("department") || "").trim().toLowerCase();
  const availabilityFilter = (searchParams.get("availability") || "").trim().toUpperCase();
  const sort = searchParams.get("sort") || "overall";

  const users = await prisma.user.findMany({
    where: {
      emailVerifiedAt: { not: null },
      onboardingCompleted: true,
    },
    include: {
      availability: true,
      contactPreference: true,
      userSkills: {
        include: { skill: true },
        orderBy: { skillScore: "desc" },
      },
      portfolioLinks: {
        select: {
          id: true,
          title: true,
          platform: true,
          inspectionStatus: true,
          url: true,
        },
      },
      evidenceItems: {
        select: {
          id: true,
          category: true,
          userSkillId: true,
        },
      },
      feedbackReceived: {
        select: { rating: true },
      },
    },
    orderBy: { overallScore: "desc" },
  });

  const filtered = users
    .filter((u) => {
      if (departmentFilter && !u.department.toLowerCase().includes(departmentFilter)) {
        return false;
      }
      if (availabilityFilter && (u.availability?.status || "AVAILABLE") !== availabilityFilter) {
        return false;
      }
      if (skillFilter) {
        const hasSkill = u.userSkills.some(
          (us) =>
            us.skill.slug.toLowerCase() === skillFilter ||
            us.skill.name.toLowerCase() === skillFilter
        );
        if (!hasSkill) return false;
      }
      if (q) {
        const haystack = [
          u.fullName,
          u.department,
          u.bio,
          ...u.userSkills.map((us) => us.skill.name),
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    })
    .map((u) => {
      const targetSkill = skillFilter
        ? u.userSkills.find(
            (us) =>
              us.skill.slug.toLowerCase() === skillFilter ||
              us.skill.name.toLowerCase() === skillFilter
          )
        : u.userSkills[0];

      const feedbackCount = u.feedbackReceived.length;
      const avgRating =
        feedbackCount > 0
          ? Number(
              (
                u.feedbackReceived.reduce((sum, f) => sum + f.rating, 0) / feedbackCount
              ).toFixed(1)
            )
          : null;

      return {
        id: u.id,
        fullName: u.fullName,
        avatarUrl: u.avatarUrl,
        department: u.department,
        designation: u.designation,
        bio: u.bio,
        overallScore: u.overallScore,
        focusedSkillScore: targetSkill?.skillScore ?? u.overallScore,
        focusedSkillName: targetSkill?.skill.name ?? null,
        availability: u.availability
          ? {
              status: u.availability.isVisible ? u.availability.status : "UNAVAILABLE",
              responseTime: u.availability.responseTime,
              preferredDuration: u.availability.preferredDuration,
            }
          : null,
        userSkills: u.userSkills.map((us) => ({
          id: us.id,
          proficiency: us.proficiency,
          skillScore: us.skillScore,
          evidenceStatus: us.evidenceStatus,
          skill: us.skill,
        })),
        portfolioCount: u.portfolioLinks.length,
        supportedEvidenceCount: u.evidenceItems.filter(
          (e) => e.category === "SUPPORTED"
        ).length,
        feedbackCount,
        avgRating,
        contact: current
          ? sanitizeContactDetails(u.email, u.contactPreference, current.id === u.id)
          : null,
      };
    });

  if (sort === "skill" && skillFilter) {
    filtered.sort((a, b) => b.focusedSkillScore - a.focusedSkillScore);
  } else {
    filtered.sort((a, b) => b.overallScore - a.overallScore);
  }

  return NextResponse.json({ providers: filtered });
}

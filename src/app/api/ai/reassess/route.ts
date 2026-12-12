import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { runCvAnalysisAgent } from "@/lib/ai/agents";
import { recalculateUserRankings, safeParseArray } from "@/lib/ranking";

export async function POST() {
  const current = await getCurrentUser();
  if (!current) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const latestCv = await prisma.cVDocument.findFirst({
    where: { userId: current.id, extractionStatus: "EXTRACTED" },
    orderBy: { uploadedAt: "desc" },
  });

  if (!latestCv) {
    const overallScore = await recalculateUserRankings(current.id);
    return NextResponse.json({
      message: "Rankings recalculated from current profile and portfolio evidence.",
      overallScore,
      assessment: null,
    });
  }

  const [userSkills, portfolioLinks, knownSkills] = await Promise.all([
    prisma.userSkill.findMany({
      where: { userId: current.id },
      include: { skill: true },
    }),
    prisma.portfolioLink.findMany({ where: { userId: current.id } }),
    prisma.skill.findMany({ select: { name: true } }),
  ]);

  const analysis = await runCvAnalysisAgent({
    cvText: latestCv.extractedText,
    declaredSkills: userSkills.map((us) => ({
      skillName: us.skill.name,
      proficiency: us.proficiency,
      experienceDesc: us.experienceDesc,
    })),
    portfolioSummaries: portfolioLinks.map((pl) => ({
      title: pl.title,
      url: pl.url,
      summary: pl.extractedSummary,
      detectedSkills: safeParseArray(pl.detectedSkillsJson),
    })),
    knownSkillNames: knownSkills.map((s) => s.name),
  });

  await prisma.evidenceItem.deleteMany({
    where: { userId: current.id, sourceType: { in: ["CV", "COMBINED"] } },
  });

  const assessment = await prisma.cVAssessment.create({
    data: {
      userId: current.id,
      cvDocumentId: latestCv.id,
      providerUsed: analysis.providerUsed,
      status: analysis.status,
      overallSummary: analysis.result.overallSummary,
      extractedSkillsJson: JSON.stringify(analysis.result.extractedSkills),
      extractedProjectsJson: JSON.stringify(analysis.result.extractedProjects),
      extractedEducationJson: JSON.stringify(analysis.result.extractedEducation),
      rawJson: JSON.stringify(analysis.result),
    },
  });

  for (const claim of analysis.result.claimAssessments) {
    const matchedUs = userSkills.find(
      (us) => us.skill.name.toLowerCase() === claim.skillName.toLowerCase()
    );
    await prisma.evidenceItem.create({
      data: {
        userId: current.id,
        assessmentId: assessment.id,
        userSkillId: matchedUs?.id ?? null,
        claimText: claim.claimText,
        category: claim.category,
        rationale: claim.rationale,
        sourceType: "CV",
      },
    });
  }

  const overallScore = await recalculateUserRankings(current.id);
  const fullAssessment = await prisma.cVAssessment.findUnique({
    where: { id: assessment.id },
    include: { evidenceItems: true },
  });

  return NextResponse.json({
    assessment: fullAssessment,
    overallScore,
  });
}

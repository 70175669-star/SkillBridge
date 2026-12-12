import type {
  AvailabilityState,
  EvidenceCategory,
  Proficiency,
  SkillEvidenceStatus,
} from "@prisma/client";
import { prisma } from "./prisma";

/**
 * Configurable transparent scoring weights from idea.md Section 9:
 * - Required skill match & proficiency: 35%
 * - Portfolio & project evidence:       25%
 * - CV & experience evidence:           15%
 * - Completed project feedback:         15% (neutral baseline when no feedback exists)
 * - Availability compatibility:         10%
 */
export const RANKING_WEIGHTS = {
  skillProficiency: 0.35,
  portfolioEvidence: 0.25,
  cvEvidence: 0.15,
  projectFeedback: 0.15,
  availability: 0.1,
} as const;

export const NEUTRAL_FEEDBACK_BASELINE = 75;

export function proficiencyScore(proficiency: Proficiency): number {
  switch (proficiency) {
    case "ADVANCED":
      return 95;
    case "INTERMEDIATE":
      return 78;
    case "BEGINNER":
      return 58;
  }
}

export function availabilityScore(
  status: AvailabilityState | undefined,
  preferred: string = "AVAILABLE"
): number {
  const actual = status ?? "AVAILABLE";
  if (preferred === "ANY") {
    if (actual === "AVAILABLE") return 100;
    if (actual === "BUSY") return 80;
    return 35;
  }
  if (actual === "AVAILABLE") return 100;
  if (actual === "BUSY") return 55;
  return 15;
}

export function computeFeedbackComponent(ratings: number[]): {
  score: number;
  hasFeedback: boolean;
  averageRating: number | null;
} {
  if (!ratings.length) {
    return {
      score: NEUTRAL_FEEDBACK_BASELINE,
      hasFeedback: false,
      averageRating: null,
    };
  }
  const avg = ratings.reduce((acc, r) => acc + r, 0) / ratings.length;
  // Maps 1..5 stars to 30..100 cleanly
  const score = Math.round(Math.min(100, Math.max(30, ((avg - 1) / 4) * 70 + 30)));
  return {
    score,
    hasFeedback: true,
    averageRating: Number(avg.toFixed(2)),
  };
}

export function mapEvidenceCategoriesToSkillStatus(
  categories: EvidenceCategory[],
  hasPortfolioSupport: boolean,
  hasCvSupport: boolean
): SkillEvidenceStatus {
  if (categories.includes("INCONSISTENT")) return "INCONSISTENT";
  if (categories.includes("SUPPORTED") || (hasPortfolioSupport && hasCvSupport)) {
    return "STRONG_EVIDENCE";
  }
  if (
    categories.includes("PARTIALLY_SUPPORTED") ||
    hasPortfolioSupport ||
    hasCvSupport
  ) {
    return "PARTIALLY_SUPPORTED";
  }
  if (categories.includes("INSUFFICIENT_EVIDENCE")) {
    return "INSUFFICIENT_EVIDENCE";
  }
  return "NOT_YET_VERIFIED";
}

export interface ScoreBreakdown {
  skillProficiencyScore: number;
  portfolioEvidenceScore: number;
  cvEvidenceScore: number;
  feedbackScore: number;
  hasFeedback: boolean;
  availabilityScore: number;
  overallScore: number;
}

export function computeWeightedScore(parts: {
  skillProficiencyScore: number;
  portfolioEvidenceScore: number;
  cvEvidenceScore: number;
  feedbackScore: number;
  hasFeedback: boolean;
  availabilityScore: number;
}): ScoreBreakdown {
  const overall =
    parts.skillProficiencyScore * RANKING_WEIGHTS.skillProficiency +
    parts.portfolioEvidenceScore * RANKING_WEIGHTS.portfolioEvidence +
    parts.cvEvidenceScore * RANKING_WEIGHTS.cvEvidence +
    parts.feedbackScore * RANKING_WEIGHTS.projectFeedback +
    parts.availabilityScore * RANKING_WEIGHTS.availability;

  return {
    skillProficiencyScore: Math.round(parts.skillProficiencyScore),
    portfolioEvidenceScore: Math.round(parts.portfolioEvidenceScore),
    cvEvidenceScore: Math.round(parts.cvEvidenceScore),
    feedbackScore: Math.round(parts.feedbackScore),
    hasFeedback: parts.hasFeedback,
    availabilityScore: Math.round(parts.availabilityScore),
    overallScore: Number(overall.toFixed(1)),
  };
}

/**
 * Recalculates all individual skill scores, evidence statuses, and the overall
 * profile score for a user using stored profile, portfolio, CV, feedback, and availability data.
 */
export async function recalculateUserRankings(userId: string): Promise<number> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      userSkills: { include: { skill: true } },
      portfolioLinks: true,
      cvDocuments: { orderBy: { uploadedAt: "desc" }, take: 1 },
      evidenceItems: true,
      feedbackReceived: true,
      availability: true,
    },
  });

  if (!user) return 0;

  const feedback = computeFeedbackComponent(user.feedbackReceived.map((f) => f.rating));
  const availScore = availabilityScore(user.availability?.status);
  const latestCv = user.cvDocuments[0];
  const cvTextLower = (latestCv?.extractedText || "").toLowerCase();

  if (user.userSkills.length === 0) {
    await prisma.user.update({
      where: { id: userId },
      data: { overallScore: 0 },
    });
    return 0;
  }

  let skillScoreSum = 0;

  for (const us of user.userSkills) {
    const skillNameLower = us.skill.name.toLowerCase();
    const relatedLinks = safeParseArray(us.relatedLinksJson);

    const matchingPortfolioLinks = user.portfolioLinks.filter((pl) => {
      const detected = safeParseArray(pl.detectedSkillsJson).map((s) => s.toLowerCase());
      const inSummary = `${pl.title} ${pl.extractedSummary}`.toLowerCase().includes(skillNameLower);
      const explicitlyLinked = relatedLinks.includes(pl.url);
      return detected.includes(skillNameLower) || inSummary || explicitlyLinked;
    });

    const hasPortfolioSupport = matchingPortfolioLinks.length > 0 || relatedLinks.length > 0;
    const inspectedPortfolioCount = matchingPortfolioLinks.filter(
      (pl) => pl.inspectionStatus === "INSPECTED"
    ).length;

    let portfolioScore = 35; // baseline when user hasn't added portfolio links yet
    if (user.portfolioLinks.length > 0) portfolioScore = 52;
    if (hasPortfolioSupport) portfolioScore = 76;
    if (inspectedPortfolioCount > 0) portfolioScore = 90;
    if (inspectedPortfolioCount >= 2 || (hasPortfolioSupport && matchingPortfolioLinks.length >= 2)) {
      portfolioScore = 96;
    }

    const skillEvidence = user.evidenceItems.filter((e) => e.userSkillId === us.id);
    const categories = skillEvidence.map((e) => e.category);
    const cvMentionsSkill = cvTextLower.includes(skillNameLower);

    let cvScore = 40;
    if (categories.includes("SUPPORTED")) {
      cvScore = 95;
    } else if (categories.includes("PARTIALLY_SUPPORTED")) {
      cvScore = 72;
    } else if (categories.includes("INSUFFICIENT_EVIDENCE")) {
      cvScore = 45;
    } else if (categories.includes("INCONSISTENT")) {
      cvScore = 38;
    } else if (cvMentionsSkill && us.experienceDesc.trim().length > 20) {
      cvScore = 82;
    } else if (cvMentionsSkill || us.experienceDesc.trim().length > 20) {
      cvScore = 65;
    }

    const breakdown = computeWeightedScore({
      skillProficiencyScore: proficiencyScore(us.proficiency),
      portfolioEvidenceScore: portfolioScore,
      cvEvidenceScore: cvScore,
      feedbackScore: feedback.score,
      hasFeedback: feedback.hasFeedback,
      availabilityScore: availScore,
    });

    const evidenceStatus = mapEvidenceCategoriesToSkillStatus(
      categories,
      hasPortfolioSupport,
      cvMentionsSkill || categories.includes("SUPPORTED") || categories.includes("PARTIALLY_SUPPORTED")
    );

    await prisma.userSkill.update({
      where: { id: us.id },
      data: {
        skillScore: breakdown.overallScore,
        evidenceStatus,
        scoreBreakdownJson: JSON.stringify(breakdown),
      },
    });

    skillScoreSum += breakdown.overallScore;
  }

  // Overall score combines average of top skills + breadth bonus up to 4 skills
  const sortedScores = (
    await prisma.userSkill.findMany({
      where: { userId },
      orderBy: { skillScore: "desc" },
      select: { skillScore: true },
    })
  ).map((s) => s.skillScore);

  const topSlice = sortedScores.slice(0, 4);
  const avgTop = topSlice.reduce((a, b) => a + b, 0) / topSlice.length;
  const breadthBonus = Math.min(4, Math.max(0, sortedScores.length - 1)) * 1.0;
  const overallScore = Number(Math.min(100, avgTop + breadthBonus).toFixed(1));

  await prisma.user.update({
    where: { id: userId },
    data: { overallScore },
  });

  return overallScore;
}

export function safeParseArray(raw: string): string[] {
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}

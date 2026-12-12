import { z } from "zod";
import { executeStructuredAiTask, type AiProviderName } from "./provider";
import { matchKnownSkillsInText } from "../portfolio-inspector";
import {
  availabilityScore,
  computeFeedbackComponent,
  computeWeightedScore,
  proficiencyScore,
  safeParseArray,
} from "../ranking";
import type {
  Availability,
  EvidenceCategory,
  EvidenceItem,
  PortfolioLink,
  Proficiency,
  ProjectFeedback,
  Skill,
  User,
  UserSkill,
} from "@prisma/client";

const CvAssessmentOutputSchema = z.object({
  overallSummary: z.string().min(10).max(1200),
  extractedSkills: z.array(z.string()).max(40),
  extractedProjects: z
    .array(
      z.object({
        name: z.string(),
        summary: z.string(),
        technologies: z.array(z.string()).default([]),
      })
    )
    .max(20),
  extractedEducation: z.array(z.string()).max(15),
  claimAssessments: z
    .array(
      z.object({
        skillName: z.string(),
        claimText: z.string(),
        category: z.enum([
          "SUPPORTED",
          "PARTIALLY_SUPPORTED",
          "INSUFFICIENT_EVIDENCE",
          "INCONSISTENT",
          "UNABLE_TO_VERIFY",
        ]),
        rationale: z.string(),
      })
    )
    .max(30),
});

export type CvAssessmentOutput = z.infer<typeof CvAssessmentOutputSchema>;

export async function runCvAnalysisAgent(input: {
  cvText: string;
  declaredSkills: Array<{ skillName: string; proficiency: Proficiency; experienceDesc: string }>;
  portfolioSummaries: Array<{ title: string; url: string; summary: string; detectedSkills: string[] }>;
  knownSkillNames: string[];
}): Promise<{
  providerUsed: AiProviderName | "deterministic-fallback";
  status: "COMPLETED" | "FALLBACK";
  result: CvAssessmentOutput;
}> {
  const systemPrompt = [
    "You are the SkillBridge CV Analysis AI Agent for the University of Lahore.",
    "Analyze the provided CV text and compare it respectfully and accurately against declared profile skills and portfolio summaries.",
    "RULES:",
    "1. Never invent projects, employers, degrees, or experience not present in the CV or portfolio.",
    "2. Never accuse or label a user as fraudulent or dishonest. Missing evidence means INSUFFICIENT_EVIDENCE or UNABLE_TO_VERIFY, not fraud.",
    "3. Categorize each declared skill using exactly one of: SUPPORTED, PARTIALLY_SUPPORTED, INSUFFICIENT_EVIDENCE, INCONSISTENT, UNABLE_TO_VERIFY.",
    "4. If someone claims Advanced level in a skill with no supporting projects or experience in the CV/portfolio, mark PARTIALLY_SUPPORTED or INSUFFICIENT_EVIDENCE and explain calmly what evidence would strengthen it.",
    "5. Return valid JSON matching the exact schema: { overallSummary, extractedSkills, extractedProjects: [{name, summary, technologies}], extractedEducation, claimAssessments: [{skillName, claimText, category, rationale}] }.",
  ].join("\n");

  const userPrompt = JSON.stringify({
    declaredSkills: input.declaredSkills,
    portfolioSummaries: input.portfolioSummaries,
    cvText: input.cvText.slice(0, 12000),
  });

  const aiRes = await executeStructuredAiTask(
    systemPrompt,
    userPrompt,
    CvAssessmentOutputSchema
  );

  if (aiRes.ok && aiRes.data) {
    return {
      providerUsed: aiRes.provider,
      status: "COMPLETED",
      result: aiRes.data,
    };
  }

  // Deterministic fallback when AI keys are unconfigured or providers are unavailable
  const extractedSkills = matchKnownSkillsInText(input.cvText, input.knownSkillNames);
  const lowerCv = input.cvText.toLowerCase();

  const claimAssessments = input.declaredSkills.map((ds) => {
    const skillLower = ds.skillName.toLowerCase();
    const inCv = extractedSkills.some((s) => s.toLowerCase() === skillLower) || lowerCv.includes(skillLower);
    const inPortfolio = input.portfolioSummaries.some(
      (p) =>
        p.detectedSkills.some((s) => s.toLowerCase() === skillLower) ||
        `${p.title} ${p.summary}`.toLowerCase().includes(skillLower)
    );

    let category: EvidenceCategory = "INSUFFICIENT_EVIDENCE";
    let rationale = "";

    if (inCv && inPortfolio) {
      category = "SUPPORTED";
      rationale = `${ds.skillName} appears in both the uploaded CV text and submitted portfolio evidence.`;
    } else if (inCv && ds.proficiency === "ADVANCED") {
      category = "PARTIALLY_SUPPORTED";
      rationale = `${ds.skillName} is mentioned in the CV, though adding linked project deliverables would further substantiate an Advanced proficiency claim.`;
    } else if (inCv || inPortfolio) {
      category = ds.proficiency === "ADVANCED" ? "PARTIALLY_SUPPORTED" : "SUPPORTED";
      rationale = inCv
        ? `${ds.skillName} was identified in the CV text. Adding a relevant portfolio link can strengthen evidence further.`
        : `${ds.skillName} appears in portfolio evidence, though it was not explicitly detailed in the CV text.`;
    } else {
      category = "INSUFFICIENT_EVIDENCE";
      rationale = `No direct mention or project evidence for ${ds.skillName} was detected in the CV or inspected portfolio links yet. You can update your profile or attach project examples.`;
    }

    return {
      skillName: ds.skillName,
      claimText: `${ds.proficiency} ${ds.skillName}`,
      category,
      rationale,
    };
  });

  const supportedCount = claimAssessments.filter((c) => c.category === "SUPPORTED").length;
  const partialCount = claimAssessments.filter((c) => c.category === "PARTIALLY_SUPPORTED").length;

  return {
    providerUsed: "deterministic-fallback",
    status: "FALLBACK",
    result: {
      overallSummary: `Deterministic CV inspection extracted ${extractedSkills.length} recognized skill(s) from the uploaded document. Across ${claimAssessments.length} declared skill(s): ${supportedCount} supported and ${partialCount} partially supported.`,
      extractedSkills,
      extractedProjects: [],
      extractedEducation: [],
      claimAssessments,
    },
  };
}

const TaskExtractionSchema = z.object({
  extractedSkills: z.array(z.string()).max(15),
});

const MatchExplanationSchema = z.object({
  explanations: z
    .array(
      z.object({
        providerId: z.string(),
        explanation: z.string().min(15).max(400),
      })
    )
    .max(20),
});

export async function extractSkillsFromTaskDescription(
  title: string,
  description: string,
  knownSkillNames: string[]
): Promise<string[]> {
  const deterministicMatches = matchKnownSkillsInText(`${title} ${description}`, knownSkillNames);

  const systemPrompt = [
    "Extract technical and creative skill names required by this University of Lahore project task.",
    "Only choose skills relevant to the task and prefer matching names from knownSkillNames when applicable.",
    'Return JSON: { "extractedSkills": ["Skill1", "Skill2"] }.',
  ].join("\n");

  const aiRes = await executeStructuredAiTask(
    systemPrompt,
    JSON.stringify({ title, description, knownSkillNames }),
    TaskExtractionSchema
  );

  if (aiRes.ok && aiRes.data) {
    const merged = new Set([...deterministicMatches, ...aiRes.data.extractedSkills]);
    return Array.from(merged);
  }

  return deterministicMatches;
}

export interface ProviderMatchCandidate {
  user: User & {
    userSkills: Array<UserSkill & { skill: Skill }>;
    portfolioLinks: PortfolioLink[];
    evidenceItems: EvidenceItem[];
    feedbackReceived: ProjectFeedback[];
    availability: Availability | null;
  };
}

export interface ComputedTaskMatch {
  providerId: string;
  matchScore: number;
  skillMatchScore: number;
  portfolioEvidenceScore: number;
  cvEvidenceScore: number;
  feedbackScore: number;
  availabilityScore: number;
  hasFeedback: boolean;
  matchedSkills: string[];
  missingSkills: string[];
  explanation: string;
  providerUsed: string;
}

function proficiencyRank(p: Proficiency): number {
  if (p === "ADVANCED") return 3;
  if (p === "INTERMEDIATE") return 2;
  return 1;
}

export async function matchProvidersForTask(input: {
  taskTitle: string;
  taskDescription: string;
  availabilityPref: string;
  requiredSkills: Array<{ skillName: string; minProficiency: Proficiency }>;
  candidates: ProviderMatchCandidate[];
}): Promise<ComputedTaskMatch[]> {
  const scored: ComputedTaskMatch[] = [];

  for (const { user } of input.candidates) {
    if (user.userSkills.length === 0) continue;

    const reqCount = input.requiredSkills.length || 1;
    let skillCoverageSum = 0;
    let portfolioSum = 0;
    let cvSum = 0;
    const matchedSkills: string[] = [];
    const missingSkills: string[] = [];

    for (const req of input.requiredSkills) {
      const found = user.userSkills.find(
        (us) => us.skill.name.toLowerCase() === req.skillName.toLowerCase()
      );
      if (!found) {
        missingSkills.push(req.skillName);
        continue;
      }

      matchedSkills.push(req.skillName);
      const baseProf = proficiencyScore(found.proficiency);
      const meetsMin = proficiencyRank(found.proficiency) >= proficiencyRank(req.minProficiency);
      skillCoverageSum += meetsMin ? baseProf : Math.max(45, baseProf - 18);

      const breakdown = safeParseBreakdown(found.scoreBreakdownJson);
      portfolioSum += breakdown?.portfolioEvidenceScore ?? 50;
      cvSum += breakdown?.cvEvidenceScore ?? 50;
    }

    // Skip candidates who match zero required skills when required skills were specified
    if (input.requiredSkills.length > 0 && matchedSkills.length === 0) {
      continue;
    }

    const avgSkillMatch =
      input.requiredSkills.length > 0
        ? skillCoverageSum / reqCount
        : user.overallScore || 60;
    const avgPortfolio =
      matchedSkills.length > 0 ? portfolioSum / matchedSkills.length : 45;
    const avgCv = matchedSkills.length > 0 ? cvSum / matchedSkills.length : 45;

    const feedback = computeFeedbackComponent(user.feedbackReceived.map((f) => f.rating));
    const avail = availabilityScore(user.availability?.status, input.availabilityPref);

    const weighted = computeWeightedScore({
      skillProficiencyScore: avgSkillMatch,
      portfolioEvidenceScore: avgPortfolio,
      cvEvidenceScore: avgCv,
      feedbackScore: feedback.score,
      hasFeedback: feedback.hasFeedback,
      availabilityScore: avail,
    });

    const availabilityLabel = user.availability?.status || "AVAILABLE";
    const fallbackExplanation = buildGroundedFallbackExplanation({
      matchedSkills,
      missingSkills,
      portfolioCount: user.portfolioLinks.length,
      availabilityLabel,
      hasFeedback: feedback.hasFeedback,
      weighted,
    });

    scored.push({
      providerId: user.id,
      matchScore: weighted.overallScore,
      skillMatchScore: weighted.skillProficiencyScore,
      portfolioEvidenceScore: weighted.portfolioEvidenceScore,
      cvEvidenceScore: weighted.cvEvidenceScore,
      feedbackScore: weighted.feedbackScore,
      availabilityScore: weighted.availabilityScore,
      hasFeedback: weighted.hasFeedback,
      matchedSkills,
      missingSkills,
      explanation: fallbackExplanation,
      providerUsed: "deterministic",
    });
  }

  scored.sort((a, b) => b.matchScore - a.matchScore);
  const topCandidates = scored.slice(0, 10);

  if (topCandidates.length > 0) {
    const aiInput = topCandidates.map((m) => {
      const candidate = input.candidates.find((c) => c.user.id === m.providerId)?.user;
      return {
        providerId: m.providerId,
        name: candidate?.fullName || "Provider",
        department: candidate?.department || "",
        matchScore: m.matchScore,
        matchedSkills: m.matchedSkills,
        missingSkills: m.missingSkills,
        portfolioLinksCount: candidate?.portfolioLinks.length ?? 0,
        availability: candidate?.availability?.status ?? "AVAILABLE",
        evidenceHighlights: (candidate?.evidenceItems || [])
          .slice(0, 4)
          .map((e) => `${e.claimText}: ${e.category}`),
      };
    });

    const systemPrompt = [
      "You are the SkillBridge AI Project Matching Agent.",
      "Write a concise, factual 1-2 sentence recommendation explanation for each pre-scored provider.",
      "Never invent projects, skills, or feedback. Only cite the provided matchedSkills, missingSkills, portfolioLinksCount, evidenceHighlights, and availability.",
      'Return JSON: { "explanations": [{ "providerId": "...", "explanation": "..." }] }.',
    ].join("\n");

    const aiRes = await executeStructuredAiTask(
      systemPrompt,
      JSON.stringify({
        taskTitle: input.taskTitle,
        taskDescription: input.taskDescription.slice(0, 1200),
        providers: aiInput,
      }),
      MatchExplanationSchema
    );

    if (aiRes.ok && aiRes.data) {
      const map = new Map(aiRes.data.explanations.map((e) => [e.providerId, e.explanation]));
      for (const item of topCandidates) {
        const exp = map.get(item.providerId);
        if (exp) {
          item.explanation = exp;
          item.providerUsed = aiRes.provider;
        }
      }
    }
  }

  return topCandidates;
}

function safeParseBreakdown(raw: string) {
  try {
    return JSON.parse(raw) as {
      portfolioEvidenceScore?: number;
      cvEvidenceScore?: number;
    };
  } catch {
    return null;
  }
}

function buildGroundedFallbackExplanation(params: {
  matchedSkills: string[];
  missingSkills: string[];
  portfolioCount: number;
  availabilityLabel: string;
  hasFeedback: boolean;
  weighted: ReturnType<typeof computeWeightedScore>;
}) {
  const parts: string[] = [];
  if (params.matchedSkills.length > 0) {
    parts.push(`Matches ${params.matchedSkills.join(", ")}`);
  }
  if (params.portfolioCount > 0) {
    parts.push(
      `with ${params.portfolioCount} submitted portfolio link(s) (portfolio score ${params.weighted.portfolioEvidenceScore}/100)`
    );
  } else {
    parts.push(`(CV evidence ${params.weighted.cvEvidenceScore}/100)`);
  }
  if (params.missingSkills.length > 0) {
    parts.push(`Missing listed skills: ${params.missingSkills.join(", ")}.`);
  }
  parts.push(
    `Currently marked ${params.availabilityLabel.toLowerCase()}${
      params.hasFeedback ? " with verified project feedback" : " (neutral feedback baseline applied)"
    }.`
  );
  return parts.join(" ");
}

export { safeParseArray };

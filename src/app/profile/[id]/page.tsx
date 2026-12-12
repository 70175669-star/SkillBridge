import Link from "next/link";
import { notFound } from "next/navigation";
import { Clock, FileText, Star } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { sanitizeContactDetails } from "@/lib/security";
import { AppShell } from "@/components/layout/AppShell";
import {
  AvailabilityStatus,
  EvidenceIndicator,
  RankingBadge,
  SkillLevelIndicator,
} from "@/components/ui/primitives";
import { getInitials, PortfolioLink } from "@/components/ui/domain-cards";
import { ContactPanel } from "@/components/profile/ContactPanel";

export const dynamic = "force-dynamic";

export default async function ProviderProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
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
            select: { id: true, fullName: true, department: true, designation: true },
          },
          task: { select: { id: true, title: true } },
        },
        orderBy: { createdAt: "desc" },
      },
    },
  });

  if (!user || !user.emailVerifiedAt) {
    notFound();
  }

  const isOwner = current?.id === user.id;
  const contact = sanitizeContactDetails(user.email, user.contactPreference, isOwner);
  const latestAssessment = user.cvAssessments[0] ?? null;
  const latestCv = user.cvDocuments[0] ?? null;

  return (
    <AppShell
      user={
        current
          ? {
              id: current.id,
              fullName: current.fullName,
              email: current.email,
              department: current.department,
              designation: current.designation,
            }
          : null
      }
      showSidebar={Boolean(current)}
    >
      <div className="space-y-6">
        {/* Header Card */}
        <section className="rounded-lg border border-[#DCE4E9] bg-white p-6 shadow-sm">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-start">
            <div className="flex items-start gap-4">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg bg-[#D9EEF2] text-[20px] font-semibold text-[#176B87]">
                {getInitials(user.fullName)}
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className="text-[28px] font-semibold text-[#202B33]">
                    {user.fullName}
                  </h1>
                  <AvailabilityStatus
                    status={
                      user.availability && (user.availability.isVisible || isOwner)
                        ? user.availability.status
                        : "UNAVAILABLE"
                    }
                  />
                </div>
                <p className="mt-0.5 text-[14px] text-[#667784]">
                  {user.department} ·{" "}
                  {user.designation === "FACULTY" ? "Faculty" : "Student"}
                </p>
                <p className="mt-3 max-w-2xl text-[14.5px] leading-relaxed text-[#202B33]">
                  {user.bio || "No personal introduction provided yet."}
                </p>
              </div>
            </div>

            <div className="flex flex-col items-start gap-3 md:items-end">
              <RankingBadge score={user.overallScore} label="Overall Profile Score" />
              {isOwner ? (
                <Link
                  href="/settings"
                  className="rounded-md border border-[#DCE4E9] bg-white px-4 py-2 text-[13.5px] font-medium text-[#202B33] hover:border-[#527C96]"
                >
                  Edit My Profile & Evidence
                </Link>
              ) : (
                <ContactPanel
                  providerName={user.fullName}
                  isSignedIn={Boolean(current)}
                  contact={contact}
                />
              )}
            </div>
          </div>

          {user.availability && (user.availability.isVisible || isOwner) && (
            <div className="mt-5 flex flex-wrap gap-5 border-t border-[#DCE4E9] pt-4 text-[13px] text-[#667784]">
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-4 w-4 text-[#527C96]" />
                Response: {user.availability.responseTime}
              </span>
              {user.availability.timeSlots && (
                <span>Slots: {user.availability.timeSlots}</span>
              )}
              <span>Preferred duration: {user.availability.preferredDuration}</span>
            </div>
          )}
        </section>

        {/* Skills & Explainable Score Breakdown */}
        <section className="rounded-lg border border-[#DCE4E9] bg-white p-6 shadow-sm">
          <h2 className="text-[20px] font-semibold text-[#202B33]">
            Skills & Explainable Assessment
          </h2>
          <p className="mt-1 text-[13px] text-[#667784]">
            Scores combine proficiency (35%), portfolio evidence (25%), CV evidence (15%),
            project feedback or neutral baseline (15%), and availability (10%).
          </p>

          {user.userSkills.length === 0 ? (
            <p className="mt-4 text-[14px] text-[#667784]">No skills listed yet.</p>
          ) : (
            <div className="mt-4 grid gap-3 md:grid-cols-2">
              {user.userSkills.map((us) => {
                let breakdown = null;
                try {
                  breakdown = JSON.parse(us.scoreBreakdownJson);
                } catch {
                  breakdown = null;
                }
                return (
                  <div
                    key={us.id}
                    className="rounded-md border border-[#DCE4E9] bg-[#F4F7F9]/55 p-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <h3 className="text-[16px] font-semibold text-[#202B33]">
                          {us.skill.name}
                        </h3>
                        <SkillLevelIndicator level={us.proficiency} />
                      </div>
                      <EvidenceIndicator status={us.evidenceStatus} />
                    </div>
                    {us.experienceDesc && (
                      <p className="mt-2 text-[13px] text-[#202B33]">
                        {us.experienceDesc}
                      </p>
                    )}
                    <div className="mt-3">
                      <RankingBadge
                        score={us.skillScore}
                        label={`${us.skill.name} Score`}
                        breakdown={breakdown}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* CV Evidence Summary & AI Breakdown */}
        <section className="grid gap-6 lg:grid-cols-12">
          <div className="rounded-lg border border-[#DCE4E9] bg-white p-6 shadow-sm lg:col-span-6">
            <h2 className="flex items-center gap-2 text-[18px] font-semibold text-[#202B33]">
              <FileText className="h-5 w-5 text-[#176B87]" />
              CV Evidence Summary
            </h2>
            {latestAssessment ? (
              <div className="mt-3 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] text-[#667784]">
                  <span>Document: {latestCv?.originalName || "Uploaded CV"}</span>
                  <span>Engine: {latestAssessment.providerUsed}</span>
                </div>
                <p className="text-[13.5px] leading-relaxed text-[#202B33]">
                  {latestAssessment.overallSummary}
                </p>

                {(() => {
                  let extractedSkills: string[] = [];
                  let extractedProjects: Array<{ name: string; summary: string }> = [];
                  let extractedEducation: string[] = [];
                  try {
                    extractedSkills = JSON.parse(latestAssessment.extractedSkillsJson || "[]");
                    extractedProjects = JSON.parse(latestAssessment.extractedProjectsJson || "[]");
                    extractedEducation = JSON.parse(latestAssessment.extractedEducationJson || "[]");
                  } catch {
                    // ignore parse issues
                  }
                  return (
                    <>
                      {extractedSkills.length > 0 && (
                        <div>
                          <p className="text-[11.5px] font-semibold uppercase tracking-wide text-[#667784]">
                            Detected in CV
                          </p>
                          <div className="mt-1.5 flex flex-wrap gap-1.5">
                            {extractedSkills.map((sk) => (
                              <span
                                key={sk}
                                className="rounded border border-[#DCE4E9] bg-[#F4F7F9] px-2 py-0.5 text-[11.5px] text-[#202B33]"
                              >
                                {sk}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                      {extractedProjects.length > 0 && (
                        <div>
                          <p className="text-[11.5px] font-semibold uppercase tracking-wide text-[#667784]">
                            Extracted Projects
                          </p>
                          <ul className="mt-1 space-y-1 text-[12.5px] text-[#202B33]">
                            {extractedProjects.map((proj, i) => (
                              <li key={i}>
                                <strong>{proj.name}:</strong> {proj.summary}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                      {extractedEducation.length > 0 && (
                        <p className="text-[12px] text-[#667784]">
                          Education: {extractedEducation.join(" · ")}
                        </p>
                      )}
                    </>
                  );
                })()}

                <div className="space-y-2 pt-2">
                  {latestAssessment.evidenceItems.map((ev) => (
                    <div
                      key={ev.id}
                      className="rounded border border-[#DCE4E9] bg-[#F4F7F9]/60 p-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[13px] font-semibold text-[#202B33]">
                          {ev.claimText}
                        </span>
                        <EvidenceIndicator status={ev.category} />
                      </div>
                      <p className="mt-1 text-[12.5px] text-[#667784]">
                        {ev.rationale}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <p className="mt-3 text-[13.5px] text-[#667784]">
                No CV assessment available yet. Missing CV evidence is marked &ldquo;Not yet
                verified&rdquo; and never treated as negative proof.
              </p>
            )}
          </div>

          <div className="rounded-lg border border-[#DCE4E9] bg-white p-6 shadow-sm lg:col-span-6">
            <h2 className="text-[18px] font-semibold text-[#202B33]">
              Portfolio & Project Links
            </h2>
            {user.portfolioLinks.length === 0 ? (
              <p className="mt-3 text-[13.5px] text-[#667784]">
                No public portfolio links submitted yet.
              </p>
            ) : (
              <div className="mt-3 space-y-3">
                {user.portfolioLinks.map((pl) => (
                  <PortfolioLink key={pl.id} link={pl} />
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Project Feedback */}
        <section className="rounded-lg border border-[#DCE4E9] bg-white p-6 shadow-sm">
          <h2 className="text-[18px] font-semibold text-[#202B33]">
            Completed Project Feedback
          </h2>
          {user.feedbackReceived.length === 0 ? (
            <p className="mt-2 text-[13.5px] text-[#667784]">
              No completed project feedback recorded yet. SkillBridge applies a neutral
              baseline (75/100) so new users are not unfairly penalized.
            </p>
          ) : (
            <div className="mt-3 space-y-3">
              {user.feedbackReceived.map((fb) => (
                <div
                  key={fb.id}
                  className="rounded-md border border-[#DCE4E9] bg-[#F4F7F9]/50 p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[14px] font-semibold text-[#202B33]">
                      {fb.author.fullName} · {fb.author.department}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[13px] font-semibold text-[#202B33]">
                      <Star className="h-4 w-4 fill-[#C58B25] text-[#C58B25]" />
                      {fb.rating}/5
                    </span>
                  </div>
                  {fb.task && (
                    <p className="mt-0.5 text-[12px] text-[#667784]">
                      Project: {fb.task.title}
                    </p>
                  )}
                  <p className="mt-2 text-[13.5px] text-[#202B33]">{fb.comment}</p>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
}

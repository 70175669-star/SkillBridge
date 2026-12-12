import { notFound } from "next/navigation";
import { Calendar } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { sanitizeContactDetails } from "@/lib/security";
import { AppShell } from "@/components/layout/AppShell";
import { SkillBadge } from "@/components/ui/primitives";
import { TaskMatchClient } from "@/components/tasks/TaskMatchClient";

export const dynamic = "force-dynamic";

export default async function TaskDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const current = await getCurrentUser();

  const task = await prisma.task.findUnique({
    where: { id },
    include: {
      creator: {
        select: {
          id: true,
          fullName: true,
          department: true,
          designation: true,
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
              portfolioLinks: {
                select: {
                  id: true,
                  title: true,
                  url: true,
                  inspectionStatus: true,
                },
              },
              evidenceItems: {
                select: { id: true, claimText: true, category: true },
              },
            },
          },
        },
      },
    },
  });

  if (!task) notFound();

  const isCreator = current?.id === task.creatorId;
  const deadlineStr = task.deadline.toLocaleDateString("en-PK", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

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
        <section className="rounded-lg border border-[#DCE4E9] bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h1 className="text-[28px] font-semibold text-[#202B33]">
                {task.title}
              </h1>
              <p className="mt-1 text-[13.5px] text-[#667784]">
                Posted by {task.creator.fullName} ({task.creator.department})
              </p>
            </div>
            <div className="flex items-center gap-2 text-[13px]">
              <span className="inline-flex items-center gap-1.5 rounded border border-[#DCE4E9] bg-[#F4F7F9] px-3 py-1 text-[#202B33]">
                <Calendar className="h-4 w-4 text-[#527C96]" />
                Deadline: {deadlineStr}
              </span>
              <span className="rounded border border-[#B9DCE5] bg-[#D9EEF2] px-2.5 py-1 font-semibold text-[#11566E]">
                {task.status}
              </span>
            </div>
          </div>

          <p className="mt-4 text-[14.5px] leading-relaxed text-[#202B33]">
            {task.description}
          </p>

          {task.deliverables && (
            <div className="mt-4 rounded-md border border-[#DCE4E9] bg-[#F4F7F9] p-3.5 text-[13.5px]">
              <span className="font-semibold text-[#202B33]">Deliverables: </span>
              <span className="text-[#667784]">{task.deliverables}</span>
            </div>
          )}

          <div className="mt-4 flex flex-wrap gap-1.5">
            {task.requiredSkills.map((rs) => (
              <SkillBadge
                key={rs.id}
                name={rs.skill.name}
                proficiency={rs.minProficiency}
              />
            ))}
          </div>
        </section>

        <TaskMatchClient
          taskId={task.id}
          isCreator={isCreator}
          isSignedIn={Boolean(current)}
          taskStatus={task.status}
          matches={task.matchResults.map((mr) => ({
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
              portfolioLinks: mr.provider.portfolioLinks,
              evidenceItems: mr.provider.evidenceItems,
              contact: current
                ? sanitizeContactDetails(
                    mr.provider.email,
                    mr.provider.contactPreference,
                    current.id === mr.provider.id
                  )
                : null,
            },
          }))}
        />
      </div>
    </AppShell>
  );
}

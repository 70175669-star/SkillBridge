"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { RefreshCw, Sparkles, Trash2 } from "lucide-react";
import {
  AvailabilityStatus,
  ConfirmationDialog,
  EmptyState,
  EvidenceIndicator,
  PrimaryButton,
  RankingBadge,
  SecondaryButton,
  SkillBadge,
  StatusBanner,
} from "@/components/ui/primitives";
import { ContactPanel } from "@/components/profile/ContactPanel";

interface MatchItem {
  id: string;
  providerId: string;
  matchScore: number;
  skillMatchScore: number;
  portfolioEvidenceScore: number;
  cvEvidenceScore: number;
  feedbackScore: number;
  availabilityScore: number;
  hasFeedback: boolean;
  explanation: string;
  matchedSkillsJson: string;
  missingSkillsJson: string;
  providerUsed: string;
  provider: {
    id: string;
    fullName: string;
    department: string;
    designation: string;
    overallScore: number;
    availability: { status: string; responseTime: string } | null;
    portfolioLinks: Array<{ id: string; title: string; url: string; inspectionStatus: string }>;
    evidenceItems: Array<{ id: string; claimText: string; category: string }>;
    contact: {
      preferredMethod: string;
      email: string | null;
      phone: string | null;
      portfolioContactUrl: string | null;
      otherContact: string | null;
      hasVisibleContact: boolean;
    } | null;
  };
}

export function TaskMatchClient({
  taskId,
  isCreator,
  isSignedIn,
  taskStatus,
  matches,
}: {
  taskId: string;
  isCreator: boolean;
  isSignedIn: boolean;
  taskStatus: string;
  matches: MatchItem[];
}) {
  const router = useRouter();
  const [rerunning, setRerunning] = useState(false);
  const [status, setStatus] = useState(taskStatus);
  const [banner, setBanner] = useState<string | null>(null);
  const [feedbackTarget, setFeedbackTarget] = useState<string | null>(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [submittingFb, setSubmittingFb] = useState(false);
  const [confirmDeleteTask, setConfirmDeleteTask] = useState(false);
  const [deletingTask, setDeletingTask] = useState(false);

  async function handleDeleteTask() {
    setDeletingTask(true);
    try {
      const res = await fetch(`/api/tasks/${taskId}`, { method: "DELETE" });
      if (res.ok) {
        router.push("/tasks");
        router.refresh();
      }
    } finally {
      setDeletingTask(false);
    }
  }

  async function handleRerunMatch() {
    setRerunning(true);
    setBanner(null);
    try {
      const res = await fetch(`/api/tasks/${taskId}/match`, { method: "POST" });
      if (res.ok) {
        setBanner("AI Matching Agent recalculated provider scores and explanations.");
        router.refresh();
      }
    } finally {
      setRerunning(false);
    }
  }

  async function handleStatusChange(nextStatus: string) {
    const res = await fetch(`/api/tasks/${taskId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    if (res.ok) {
      setStatus(nextStatus);
      setBanner(`Task status updated to ${nextStatus}.`);
    }
  }

  async function submitFeedback(e: React.FormEvent) {
    e.preventDefault();
    if (!feedbackTarget) return;
    setSubmittingFb(true);
    try {
      const res = await fetch(`/api/tasks/${taskId}/feedback`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ providerId: feedbackTarget, rating, comment }),
      });
      if (res.ok) {
        setFeedbackTarget(null);
        setComment("");
        setBanner("Project feedback recorded and provider score updated.");
        router.refresh();
      }
    } finally {
      setSubmittingFb(false);
    }
  }

  return (
    <div className="space-y-4">
      {banner && (
        <StatusBanner
          variant="success"
          message={banner}
          onDismiss={() => setBanner(null)}
        />
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-[20px] font-semibold text-[#202B33]">
          <Sparkles className="h-5 w-5 text-[#176B87]" />
          AI Matching Results ({matches.length})
        </h2>

        {isCreator && (
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Task status"
              value={status}
              onChange={(e) => handleStatusChange(e.target.value)}
              className="rounded-md border border-[#DCE4E9] bg-white px-3 py-1.5 text-[13px]"
            >
              <option value="OPEN">OPEN</option>
              <option value="IN_PROGRESS">IN_PROGRESS</option>
              <option value="COMPLETED">COMPLETED</option>
              <option value="CLOSED">CLOSED</option>
            </select>
            <SecondaryButton
              size="sm"
              onClick={handleRerunMatch}
              loading={rerunning}
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Rerun AI Matching
            </SecondaryButton>
            <button
              type="button"
              onClick={() => setConfirmDeleteTask(true)}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#E7BABA] bg-white px-3 py-1.5 text-[13px] font-medium text-[#C44D4D] hover:bg-[#FDF4F4]"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete Task
            </button>
          </div>
        )}
      </div>

      {matches.length === 0 ? (
        <EmptyState
          title="No matching providers found yet"
          description="Try rerunning matching or broadening required skills."
        />
      ) : (
        <div className="space-y-4">
          {matches.map((m, idx) => {
            const matchedSkills = parseJsonArr(m.matchedSkillsJson);
            const missingSkills = parseJsonArr(m.missingSkillsJson);
            return (
              <article
                key={m.id}
                className="rounded-lg border border-[#DCE4E9] bg-white p-5 shadow-sm"
              >
                <div className="flex flex-col justify-between gap-4 md:flex-row md:items-start">
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="rounded bg-[#D9EEF2] px-2 py-0.5 text-[12px] font-semibold text-[#11566E]">
                        #{idx + 1} Match
                      </span>
                      <Link
                        href={`/profile/${m.provider.id}`}
                        className="text-[18px] font-semibold text-[#202B33] hover:text-[#176B87] hover:underline"
                      >
                        {m.provider.fullName}
                      </Link>
                      <AvailabilityStatus status={m.provider.availability?.status} />
                    </div>
                    <p className="mt-0.5 text-[13px] text-[#667784]">
                      {m.provider.department} ·{" "}
                      {m.provider.designation === "FACULTY" ? "Faculty" : "Student"} ·
                      Match engine: {m.providerUsed}
                    </p>
                  </div>

                  <RankingBadge
                    score={m.matchScore}
                    label="Match Score"
                    breakdown={{
                      skillProficiencyScore: Math.round(m.skillMatchScore),
                      portfolioEvidenceScore: Math.round(m.portfolioEvidenceScore),
                      cvEvidenceScore: Math.round(m.cvEvidenceScore),
                      feedbackScore: Math.round(m.feedbackScore),
                      hasFeedback: m.hasFeedback,
                      availabilityScore: Math.round(m.availabilityScore),
                    }}
                  />
                </div>

                <p className="mt-3 rounded-md border border-[#DCE4E9] bg-[#F4F7F9] p-3 text-[13.5px] leading-relaxed text-[#202B33]">
                  {m.explanation}
                </p>

                <div className="mt-4 grid gap-4 md:grid-cols-2">
                  <div>
                    <p className="text-[12px] font-semibold uppercase tracking-wide text-[#667784]">
                      Required vs. Available Skills
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {matchedSkills.map((sk) => (
                        <SkillBadge key={sk} name={`${sk} ✓`} />
                      ))}
                      {missingSkills.map((sk) => (
                        <span
                          key={sk}
                          className="rounded-md border border-[#EED8A8] bg-[#FDF6E7] px-2.5 py-1 text-[12px] text-[#9A6A16]"
                        >
                          {sk} (not listed)
                        </span>
                      ))}
                    </div>
                  </div>

                  <div>
                    <p className="text-[12px] font-semibold uppercase tracking-wide text-[#667784]">
                      Supporting Evidence Highlights
                    </p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {m.provider.evidenceItems.slice(0, 3).map((ev) => (
                        <span
                          key={ev.id}
                          className="inline-flex items-center gap-1.5 text-[12px] text-[#202B33]"
                        >
                          <span>{ev.claimText}:</span>
                          <EvidenceIndicator status={ev.category} />
                        </span>
                      ))}
                      {m.provider.portfolioLinks.length > 0 && (
                        <span className="text-[12px] text-[#527C96]">
                          {m.provider.portfolioLinks.length} portfolio link(s)
                        </span>
                      )}
                      <span className="text-[12px] text-[#667784]">
                        Availability compatibility: {Math.round(m.availabilityScore)}%
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#DCE4E9] pt-3">
                  <div className="flex flex-wrap items-center gap-3">
                    <Link
                      href={`/profile/${m.provider.id}`}
                      className="text-[13.5px] font-medium text-[#176B87] hover:underline"
                    >
                      Inspect Full Profile →
                    </Link>
                    {isCreator && (
                      <SecondaryButton
                        size="sm"
                        onClick={() => setFeedbackTarget(m.provider.id)}
                      >
                        Leave Project Feedback
                      </SecondaryButton>
                    )}
                  </div>

                  {m.provider.contact && (
                    <ContactPanel
                      providerName={m.provider.fullName}
                      isSignedIn={isSignedIn}
                      contact={m.provider.contact}
                    />
                  )}
                </div>

                {feedbackTarget === m.provider.id && (
                  <form
                    onSubmit={submitFeedback}
                    className="mt-4 space-y-3 rounded-md border border-[#DCE4E9] bg-[#F4F7F9] p-4"
                  >
                    <p className="text-[13.5px] font-semibold text-[#202B33]">
                      Submit Completed Project Feedback for {m.provider.fullName}
                    </p>
                    <div className="flex items-center gap-3">
                      <label className="text-[13px] font-medium">Rating:</label>
                      <select
                        value={rating}
                        onChange={(e) => setRating(Number(e.target.value))}
                        className="rounded border border-[#DCE4E9] bg-white px-2.5 py-1 text-[13px]"
                      >
                        {[5, 4, 3, 2, 1].map((r) => (
                          <option key={r} value={r}>
                            {r} / 5
                          </option>
                        ))}
                      </select>
                    </div>
                    <textarea
                      rows={2}
                      required
                      value={comment}
                      onChange={(e) => setComment(e.target.value)}
                      placeholder="Describe collaboration quality and deliverables..."
                      className="w-full rounded border border-[#DCE4E9] bg-white px-3 py-2 text-[13.5px]"
                    />
                    <div className="flex gap-2">
                      <PrimaryButton size="sm" type="submit" loading={submittingFb}>
                        Submit Feedback
                      </PrimaryButton>
                      <SecondaryButton
                        size="sm"
                        type="button"
                        onClick={() => setFeedbackTarget(null)}
                      >
                        Cancel
                      </SecondaryButton>
                    </div>
                  </form>
                )}
              </article>
            );
          })}
        </div>
      )}

      <ConfirmationDialog
        open={confirmDeleteTask}
        title="Delete this task?"
        message="This removes the task and its generated match results permanently."
        confirmLabel="Delete Task"
        destructive
        loading={deletingTask}
        onConfirm={handleDeleteTask}
        onCancel={() => setConfirmDeleteTask(false)}
      />
    </div>
  );
}

function parseJsonArr(raw: string): string[] {
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

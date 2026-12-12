"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Award, Briefcase, Sparkles, UserCheck } from "lucide-react";
import {
  AvailabilityStatus,
  EvidenceIndicator,
  PrimaryButton,
  RankingBadge,
  SkillBadge,
  StatusBanner,
} from "@/components/ui/primitives";
import {
  NotificationItem,
  ProfileCard,
  type ProfileCardData,
  TaskCard,
} from "@/components/ui/domain-cards";

interface DashboardProps {
  user: {
    id: string;
    fullName: string;
    department: string;
    designation: string;
    bio: string;
    overallScore: number;
    availabilityStatus: string;
    userSkills: Array<{
      id: string;
      proficiency: string;
      skillScore: number;
      evidenceStatus: string;
      skill: { name: string };
    }>;
    portfolioCount: number;
    hasCv: boolean;
    latestAssessmentSummary: string | null;
    latestAssessmentProvider: string | null;
  };
  collaborators: ProfileCardData[];
  opportunities: Array<{
    id: string;
    title: string;
    description: string;
    deadline: string;
    availabilityPref: string;
    status: string;
    creator: { fullName: string; department: string; designation: string };
    requiredSkills: Array<{ skill: { name: string }; minProficiency: string }>;
    _count: { matchResults: number };
  }>;
  initialNotifications: Array<{
    id: string;
    title: string;
    message: string;
    linkUrl: string | null;
    isRead: boolean;
    createdAt: string;
  }>;
}

export function DashboardClient({
  user,
  collaborators,
  opportunities,
  initialNotifications,
}: DashboardProps) {
  const [avail, setAvail] = useState(user.availabilityStatus);
  const [updatingAvail, setUpdatingAvail] = useState(false);
  const [notifications, setNotifications] = useState(initialNotifications);
  const [banner, setBanner] = useState<string | null>(null);

  const completionSteps = [
    Boolean(user.bio.trim().length >= 10),
    user.userSkills.length > 0,
    user.portfolioCount > 0,
    user.hasCv,
    Boolean(user.availabilityStatus),
  ];
  const completionPct = Math.round(
    (completionSteps.filter(Boolean).length / completionSteps.length) * 100
  );

  async function updateAvailability(nextStatus: string) {
    setUpdatingAvail(true);
    setBanner(null);
    try {
      const res = await fetch("/api/availability", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (res.ok) {
        setAvail(nextStatus);
        setBanner(`Availability updated to ${nextStatus.toLowerCase()}.`);
      }
    } finally {
      setUpdatingAvail(false);
    }
  }

  async function markNotificationRead(id: string) {
    const res = await fetch(`/api/notifications/${id}/read`, { method: "PATCH" });
    if (res.ok) {
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
      );
    }
  }

  async function markAllRead() {
    const res = await fetch("/api/notifications/all/read", { method: "PATCH" });
    if (res.ok) {
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    }
  }

  return (
    <div className="space-y-6">
      {banner && (
        <StatusBanner
          variant="success"
          message={banner}
          onDismiss={() => setBanner(null)}
        />
      )}

      {/* Welcome & Top Metrics */}
      <section className="rounded-lg border border-[#DCE4E9] bg-white p-6 shadow-sm">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-[28px] font-semibold text-[#202B33]">
              Welcome back, {user.fullName}
            </h1>
            <p className="mt-0.5 text-[14px] text-[#667784]">
              {user.department} ·{" "}
              {user.designation === "FACULTY" ? "Faculty" : "Student"}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/tasks/new"
              className="rounded-md bg-[#176B87] px-4 py-2 text-[14px] font-medium text-white hover:bg-[#11566E]"
            >
              Post a Task
            </Link>
            <Link
              href="/settings"
              className="rounded-md border border-[#DCE4E9] bg-white px-4 py-2 text-[14px] font-medium text-[#202B33] hover:border-[#527C96]"
            >
              Edit Profile & CV
            </Link>
          </div>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-md border border-[#DCE4E9] bg-[#F4F7F9] p-4">
            <p className="text-[12px] font-medium text-[#667784]">
              Profile Completion
            </p>
            <p className="mt-1 text-[22px] font-semibold text-[#202B33]">
              {completionPct}%
            </p>
            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#DCE4E9]">
              <div
                className="h-full bg-[#176B87] transition-all"
                style={{ width: `${completionPct}%` }}
              />
            </div>
          </div>

          <div className="rounded-md border border-[#DCE4E9] bg-[#F4F7F9] p-4">
            <p className="text-[12px] font-medium text-[#667784]">
              Overall AI Skill Score
            </p>
            <div className="mt-1.5">
              <RankingBadge score={user.overallScore} label="Profile Score" />
            </div>
          </div>

          <div className="rounded-md border border-[#DCE4E9] bg-[#F4F7F9] p-4">
            <p className="text-[12px] font-medium text-[#667784]">
              Skills & Evidence
            </p>
            <p className="mt-1 text-[22px] font-semibold text-[#202B33]">
              {user.userSkills.length} skill{user.userSkills.length === 1 ? "" : "s"}
            </p>
            <p className="mt-1 text-[12px] text-[#667784]">
              {user.portfolioCount} portfolio · {user.hasCv ? "CV uploaded" : "No CV yet"}
            </p>
          </div>

          <div className="rounded-md border border-[#DCE4E9] bg-[#F4F7F9] p-4">
            <div className="flex items-center justify-between">
              <p className="text-[12px] font-medium text-[#667784]">Availability</p>
              <AvailabilityStatus status={avail} />
            </div>
            <select
              aria-label="Update availability status"
              value={avail}
              disabled={updatingAvail}
              onChange={(e) => updateAvailability(e.target.value)}
              className="mt-2.5 w-full rounded-md border border-[#DCE4E9] bg-white px-2.5 py-1.5 text-[13px] text-[#202B33]"
            >
              <option value="AVAILABLE">Available</option>
              <option value="BUSY">Busy</option>
              <option value="UNAVAILABLE">Unavailable</option>
            </select>
          </div>
        </div>
      </section>

      {/* AI Skill Ranking & CV Assessment Summary */}
      <section className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-lg border border-[#DCE4E9] bg-white p-5 shadow-sm lg:col-span-7">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-[18px] font-semibold text-[#202B33]">
              <Award className="h-5 w-5 text-[#176B87]" />
              Your Skill Rankings & Evidence
            </h2>
            <Link
              href={`/profile/${user.id}`}
              className="text-[13px] font-medium text-[#176B87] hover:underline"
            >
              Full breakdown →
            </Link>
          </div>

          {user.userSkills.length === 0 ? (
            <p className="mt-4 text-[14px] text-[#667784]">
              Add skills in Settings or Onboarding to receive skill-specific rankings.
            </p>
          ) : (
            <div className="mt-4 space-y-2.5">
              {user.userSkills.map((us) => (
                <div
                  key={us.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[#DCE4E9] bg-[#F4F7F9]/50 px-3.5 py-2.5"
                >
                  <SkillBadge
                    name={us.skill.name}
                    proficiency={us.proficiency}
                    score={us.skillScore}
                  />
                  <EvidenceIndicator status={us.evidenceStatus} />
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-lg border border-[#DCE4E9] bg-white p-5 shadow-sm lg:col-span-5">
          <h2 className="flex items-center gap-2 text-[18px] font-semibold text-[#202B33]">
            <Sparkles className="h-5 w-5 text-[#176B87]" />
            CV & Evidence Assessment
          </h2>
          {user.latestAssessmentSummary ? (
            <div className="mt-3 space-y-3">
              <p className="text-[13.5px] leading-relaxed text-[#202B33]">
                {user.latestAssessmentSummary}
              </p>
              <p className="text-[12px] text-[#667784]">
                Analysis engine: {user.latestAssessmentProvider}
              </p>
              <Link href="/settings">
                <PrimaryButton size="sm" className="mt-2">
                  Update CV or Portfolio
                </PrimaryButton>
              </Link>
            </div>
          ) : (
            <div className="mt-3 space-y-3">
              <p className="text-[13.5px] text-[#667784]">
                No CV uploaded yet. Upload a PDF or DOCX CV in Settings to generate
                evidence verification for your declared skills.
              </p>
              <Link
                href="/settings"
                className="inline-block rounded-md bg-[#176B87] px-3.5 py-2 text-[13px] font-medium text-white hover:bg-[#11566E]"
              >
                Upload CV
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* Recent Opportunities */}
      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-[20px] font-semibold text-[#202B33]">
            <Briefcase className="h-5 w-5 text-[#176B87]" />
            Recent Opportunities
          </h2>
          <Link
            href="/tasks"
            className="text-[13.5px] font-medium text-[#176B87] hover:underline"
          >
            View all tasks →
          </Link>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          {opportunities.map((task) => (
            <TaskCard key={task.id} task={task} />
          ))}
        </div>
      </section>

      {/* Suggested Collaborators */}
      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-[20px] font-semibold text-[#202B33]">
            <UserCheck className="h-5 w-5 text-[#176B87]" />
            Suggested Collaborators
          </h2>
          <Link
            href="/discover"
            className="text-[13.5px] font-medium text-[#176B87] hover:underline"
          >
            Discover all talent →
          </Link>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {collaborators.map((prov) => (
            <ProfileCard key={prov.id} provider={prov} />
          ))}
        </div>
      </section>

      {/* Notifications */}
      <section
        id="notifications"
        className="rounded-lg border border-[#DCE4E9] bg-white p-5 shadow-sm"
      >
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-[18px] font-semibold text-[#202B33]">Notifications</h2>
          {notifications.some((n) => !n.isRead) && (
            <button
              type="button"
              onClick={markAllRead}
              className="text-[13px] font-medium text-[#176B87] hover:underline"
            >
              Mark all as read
            </button>
          )}
        </div>
        {notifications.length === 0 ? (
          <p className="text-[13.5px] text-[#667784]">No notifications yet.</p>
        ) : (
          <div className="space-y-2.5">
            {notifications.map((n) => (
              <NotificationItem
                key={n.id}
                item={n}
                onMarkRead={markNotificationRead}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

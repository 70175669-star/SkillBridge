"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Calendar,
  ExternalLink,
  FileCheck2,
  FolderGit2,
  Search,
  Star,
} from "lucide-react";
import {
  AvailabilityStatus,
  EvidenceIndicator,
  RankingBadge,
  SkillBadge,
} from "./primitives";

export function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || "")
    .join("");
}

export interface ProfileCardData {
  id: string;
  fullName: string;
  department: string;
  designation: string;
  bio: string;
  overallScore: number;
  focusedSkillScore?: number;
  focusedSkillName?: string | null;
  availability?: { status: string; responseTime?: string } | null;
  userSkills: Array<{
    id: string;
    proficiency: string;
    skillScore: number;
    evidenceStatus: string;
    skill: { name: string; slug: string };
  }>;
  portfolioCount: number;
  supportedEvidenceCount: number;
  feedbackCount: number;
  avgRating: number | null;
}

export function ProfileCard({ provider }: { provider: ProfileCardData }) {
  const topSkills = provider.userSkills.slice(0, 4);
  const scoreToShow =
    provider.focusedSkillName && typeof provider.focusedSkillScore === "number"
      ? provider.focusedSkillScore
      : provider.overallScore;
  const scoreLabel = provider.focusedSkillName
    ? `${provider.focusedSkillName} Rank`
    : "Overall Score";

  return (
    <article className="flex flex-col justify-between rounded-lg border border-[#DCE4E9] bg-white p-5 shadow-sm transition-colors hover:border-[#527C96]">
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-[#D9EEF2] text-[14px] font-semibold text-[#176B87]">
              {getInitials(provider.fullName)}
            </div>
            <div>
              <h3 className="text-[16px] font-semibold text-[#202B33]">
                {provider.fullName}
              </h3>
              <p className="text-[13px] text-[#667784]">
                {provider.department} ·{" "}
                {provider.designation === "FACULTY" ? "Faculty" : "Student"}
              </p>
            </div>
          </div>
          <AvailabilityStatus status={provider.availability?.status} />
        </div>

        <p className="mt-3 line-clamp-2 text-[13.5px] leading-relaxed text-[#667784]">
          {provider.bio || "University of Lahore SkillBridge member."}
        </p>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {topSkills.map((us) => (
            <SkillBadge
              key={us.id}
              name={us.skill.name}
              proficiency={us.proficiency}
              score={us.skillScore}
            />
          ))}
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-[#DCE4E9] pt-3 text-[12px] text-[#667784]">
          <span className="inline-flex items-center gap-1">
            <FolderGit2 className="h-3.5 w-3.5 text-[#527C96]" />
            {provider.portfolioCount} portfolio link{provider.portfolioCount === 1 ? "" : "s"}
          </span>
          <span className="inline-flex items-center gap-1">
            <FileCheck2 className="h-3.5 w-3.5 text-[#527C96]" />
            {provider.supportedEvidenceCount} verified claim
            {provider.supportedEvidenceCount === 1 ? "" : "s"}
          </span>
          {provider.avgRating !== null && (
            <span className="inline-flex items-center gap-1 text-[#202B33]">
              <Star className="h-3.5 w-3.5 fill-[#C58B25] text-[#C58B25]" />
              {provider.avgRating} ({provider.feedbackCount})
            </span>
          )}
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between gap-2 pt-2">
        <RankingBadge score={scoreToShow} label={scoreLabel} />
        <Link
          href={`/profile/${provider.id}`}
          className="inline-flex items-center gap-1 text-[13.5px] font-medium text-[#176B87] hover:text-[#11566E]"
        >
          View Profile
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </article>
  );
}

export function PortfolioLink({
  link,
}: {
  link: {
    id: string;
    title: string;
    url: string;
    platform: string;
    inspectionStatus: string;
    extractedSummary: string;
    detectedSkillsJson?: string;
  };
}) {
  const statusLabel =
    link.inspectionStatus === "INSPECTED"
      ? "Inspected"
      : link.inspectionStatus === "BLOCKED"
      ? "Uninspected (site restricted)"
      : link.inspectionStatus === "UNAVAILABLE"
      ? "Unavailable right now"
      : "Not yet inspected";

  return (
    <div className="rounded-md border border-[#DCE4E9] bg-[#F4F7F9]/60 p-3.5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <a
            href={link.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-[#176B87] hover:underline"
          >
            {link.title}
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
          <p className="text-[12px] text-[#667784] break-all">{link.url}</p>
        </div>
        <span className="rounded border border-[#DCE4E9] bg-white px-2 py-0.5 text-[11px] font-medium text-[#527C96]">
          {link.platform} · {statusLabel}
        </span>
      </div>
      {link.extractedSummary && (
        <p className="mt-2 text-[13px] leading-relaxed text-[#202B33]">
          {link.extractedSummary}
        </p>
      )}
    </div>
  );
}

export function TaskCard({
  task,
}: {
  task: {
    id: string;
    title: string;
    description: string;
    deadline: string | Date;
    availabilityPref: string;
    status: string;
    creator: { fullName: string; department: string; designation: string };
    requiredSkills: Array<{ skill: { name: string }; minProficiency: string }>;
    _count?: { matchResults: number };
  };
}) {
  const deadlineStr = new Date(task.deadline).toLocaleDateString("en-PK", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  return (
    <article className="flex flex-col justify-between rounded-lg border border-[#DCE4E9] bg-white p-5 shadow-sm transition-colors hover:border-[#527C96]">
      <div>
        <div className="flex items-start justify-between gap-2">
          <h3 className="text-[16px] font-semibold text-[#202B33]">{task.title}</h3>
          <span className="shrink-0 rounded border border-[#B9DCE5] bg-[#D9EEF2] px-2 py-0.5 text-[11px] font-semibold text-[#11566E]">
            {task.status}
          </span>
        </div>
        <p className="mt-1 text-[12px] text-[#667784]">
          Posted by {task.creator.fullName} ({task.creator.department})
        </p>
        <p className="mt-2.5 line-clamp-2 text-[14px] text-[#202B33]">
          {task.description}
        </p>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {task.requiredSkills.map((rs, idx) => (
            <SkillBadge
              key={idx}
              name={rs.skill.name}
              proficiency={rs.minProficiency}
            />
          ))}
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#DCE4E9] pt-3 text-[12.5px] text-[#667784]">
        <span className="inline-flex items-center gap-1.5">
          <Calendar className="h-3.5 w-3.5 text-[#527C96]" />
          Due {deadlineStr}
        </span>
        <div className="flex items-center gap-3">
          {typeof task._count?.matchResults === "number" && (
            <span>{task._count.matchResults} AI matches</span>
          )}
          <Link
            href={`/tasks/${task.id}`}
            className="inline-flex items-center gap-1 font-medium text-[#176B87] hover:text-[#11566E]"
          >
            View Matches
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </article>
  );
}

export function SearchFilter({
  query,
  onQueryChange,
  skill,
  onSkillChange,
  department,
  onDepartmentChange,
  availability,
  onAvailabilityChange,
  skills,
  departments,
}: {
  query: string;
  onQueryChange: (v: string) => void;
  skill: string;
  onSkillChange: (v: string) => void;
  department: string;
  onDepartmentChange: (v: string) => void;
  availability: string;
  onAvailabilityChange: (v: string) => void;
  skills: Array<{ name: string; slug: string }>;
  departments: string[];
}) {
  return (
    <div className="grid gap-3 rounded-lg border border-[#DCE4E9] bg-white p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-4">
      <div className="relative">
        <label htmlFor="talent-search" className="sr-only">
          Search talent
        </label>
        <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#667784]" />
        <input
          id="talent-search"
          type="search"
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          placeholder="Search name, skill, or bio..."
          className="w-full rounded-md border border-[#DCE4E9] bg-white py-2 pl-9 pr-3 text-[14px] text-[#202B33] placeholder-[#667784] focus:border-[#176B87] focus:outline-none"
        />
      </div>

      <div>
        <label htmlFor="skill-filter" className="sr-only">
          Filter by skill
        </label>
        <select
          id="skill-filter"
          value={skill}
          onChange={(e) => onSkillChange(e.target.value)}
          className="w-full rounded-md border border-[#DCE4E9] bg-white px-3 py-2 text-[14px] text-[#202B33] focus:border-[#176B87] focus:outline-none"
        >
          <option value="">All skills</option>
          {skills.map((s) => (
            <option key={s.slug} value={s.slug}>
              {s.name}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="department-filter" className="sr-only">
          Filter by department
        </label>
        <select
          id="department-filter"
          value={department}
          onChange={(e) => onDepartmentChange(e.target.value)}
          className="w-full rounded-md border border-[#DCE4E9] bg-white px-3 py-2 text-[14px] text-[#202B33] focus:border-[#176B87] focus:outline-none"
        >
          <option value="">All departments</option>
          {departments.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="availability-filter" className="sr-only">
          Filter by availability
        </label>
        <select
          id="availability-filter"
          value={availability}
          onChange={(e) => onAvailabilityChange(e.target.value)}
          className="w-full rounded-md border border-[#DCE4E9] bg-white px-3 py-2 text-[14px] text-[#202B33] focus:border-[#176B87] focus:outline-none"
        >
          <option value="">Any availability</option>
          <option value="AVAILABLE">Available now</option>
          <option value="BUSY">Busy</option>
          <option value="UNAVAILABLE">Unavailable</option>
        </select>
      </div>
    </div>
  );
}

export function NotificationItem({
  item,
  onMarkRead,
}: {
  item: {
    id: string;
    title: string;
    message: string;
    linkUrl: string | null;
    isRead: boolean;
    createdAt: string;
  };
  onMarkRead?: (id: string) => void;
}) {
  return (
    <div
      className={`flex items-start justify-between gap-3 rounded-md border p-3.5 ${
        item.isRead
          ? "border-[#DCE4E9] bg-white"
          : "border-[#B9DCE5] bg-[#D9EEF2]/35"
      }`}
    >
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          {!item.isRead && (
            <span className="h-2 w-2 rounded-full bg-[#176B87]" aria-label="Unread" />
          )}
          <p className="text-[13.5px] font-semibold text-[#202B33]">{item.title}</p>
        </div>
        <p className="text-[13px] text-[#667784]">{item.message}</p>
        {item.linkUrl && (
          <Link
            href={item.linkUrl}
            className="inline-block text-[12.5px] font-medium text-[#176B87] hover:underline"
          >
            Open details →
          </Link>
        )}
      </div>
      {!item.isRead && onMarkRead && (
        <button
          type="button"
          onClick={() => onMarkRead(item.id)}
          className="shrink-0 text-[12px] font-medium text-[#527C96] hover:text-[#176B87]"
        >
          Mark read
        </button>
      )}
    </div>
  );
}

export { EvidenceIndicator };

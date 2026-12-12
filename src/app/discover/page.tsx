"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Trophy } from "lucide-react";
import { AppShell, type NavUser } from "@/components/layout/AppShell";
import {
  EmptyState,
  ErrorState,
  EvidenceIndicator,
  LoadingState,
  SecondaryButton,
} from "@/components/ui/primitives";
import {
  ProfileCard,
  type ProfileCardData,
  SearchFilter,
} from "@/components/ui/domain-cards";

const DEPARTMENTS = [
  "Computer Science",
  "Software Engineering",
  "Electrical Engineering",
  "Visual Communication Design",
  "Media & Mass Communication",
];

function DiscoverContent() {
  const searchParams = useSearchParams();
  const [navUser, setNavUser] = useState<NavUser | null>(null);

  const [query, setQuery] = useState("");
  const [skill, setSkill] = useState(searchParams.get("skill") || "");
  const [department, setDepartment] = useState("");
  const [availability, setAvailability] = useState("");
  const [sort, setSort] = useState<"overall" | "skill">("overall");

  const [skills, setSkills] = useState<Array<{ name: string; slug: string }>>([]);
  const [providers, setProviders] = useState<ProfileCardData[]>([]);
  const [skillLeaderboard, setSkillLeaderboard] = useState<
    Array<{
      rank: number;
      userId: string;
      fullName: string;
      department: string;
      skillScore: number;
      evidenceStatus: string;
    }>
  >([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.user) setNavUser(d.user);
      })
      .catch(() => {});

    fetch("/api/skills")
      .then((r) => r.json())
      .then((d) => setSkills(d.skills || []))
      .catch(() => {});
  }, []);

  async function fetchProviders() {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (query) params.set("q", query);
      if (skill) params.set("skill", skill);
      if (department) params.set("department", department);
      if (availability) params.set("availability", availability);
      params.set("sort", skill ? "skill" : sort);

      const res = await fetch(`/api/providers?${params.toString()}`);
      if (!res.ok) throw new Error("Failed to load providers.");
      const data = await res.json();
      setProviders(data.providers || []);

      if (skill) {
        const rankRes = await fetch(
          `/api/rankings?skill=${encodeURIComponent(skill)}`
        );
        if (rankRes.ok) {
          const rankData = await rankRes.json();
          setSkillLeaderboard(rankData.rankings || []);
        }
      } else {
        setSkillLeaderboard([]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error loading talent.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchProviders();
    }, 180);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, skill, department, availability, sort]);

  return (
    <AppShell user={navUser} showSidebar={Boolean(navUser)}>
      <div className="space-y-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <h1 className="text-[28px] font-semibold text-[#202B33]">
              Discover Talent
            </h1>
            <p className="mt-1 text-[14px] text-[#667784]">
              Search University of Lahore students and faculty ranked by verified skill
              evidence and availability.
            </p>
          </div>
          {skill && (
            <SecondaryButton
              size="sm"
              onClick={() => {
                setSkill("");
                setSort("overall");
              }}
            >
              Clear skill ranking filter
            </SecondaryButton>
          )}
        </div>

        <SearchFilter
          query={query}
          onQueryChange={setQuery}
          skill={skill}
          onSkillChange={(v) => {
            setSkill(v);
            setSort(v ? "skill" : "overall");
          }}
          department={department}
          onDepartmentChange={setDepartment}
          availability={availability}
          onAvailabilityChange={setAvailability}
          skills={skills}
          departments={DEPARTMENTS}
        />

        {skill && skillLeaderboard.length > 0 && (
          <section className="rounded-lg border border-[#DCE4E9] bg-white p-5 shadow-sm">
            <h2 className="flex items-center gap-2 text-[17px] font-semibold text-[#202B33]">
              <Trophy className="h-4 w-4 text-[#176B87]" />
              Skill-Specific Ranking:{" "}
              {skills.find((s) => s.slug === skill)?.name || skill}
            </h2>
            <div className="mt-3 divide-y divide-[#DCE4E9]">
              {skillLeaderboard.map((row) => (
                <div
                  key={row.userId}
                  className="flex flex-wrap items-center justify-between gap-2 py-2 text-[13.5px]"
                >
                  <div className="flex items-center gap-3">
                    <span className="flex h-6 w-6 items-center justify-center rounded bg-[#D9EEF2] text-[12px] font-semibold text-[#11566E]">
                      #{row.rank}
                    </span>
                    <span className="font-medium text-[#202B33]">{row.fullName}</span>
                    <span className="text-[#667784]">{row.department}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <EvidenceIndicator status={row.evidenceStatus} />
                    <span className="font-semibold text-[#176B87]">
                      {Math.round(row.skillScore)}/100
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {loading ? (
          <LoadingState message="Loading University of Lahore talent directory..." />
        ) : error ? (
          <ErrorState message={error} onRetry={fetchProviders} />
        ) : providers.length === 0 ? (
          <EmptyState
            title="No matching profiles found"
            description="Try clearing a filter or searching for a broader skill or department."
            action={
              <SecondaryButton
                onClick={() => {
                  setQuery("");
                  setSkill("");
                  setDepartment("");
                  setAvailability("");
                }}
              >
                Reset filters
              </SecondaryButton>
            }
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {providers.map((p) => (
              <ProfileCard key={p.id} provider={p} />
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}

export default function DiscoverPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl p-6">
          <LoadingState message="Loading Discover Talent..." />
        </div>
      }
    >
      <DiscoverContent />
    </Suspense>
  );
}

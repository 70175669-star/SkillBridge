"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, X } from "lucide-react";
import { AppShell, type NavUser } from "@/components/layout/AppShell";
import {
  FormInput,
  LoadingState,
  PrimaryButton,
  SecondaryButton,
  StatusBanner,
} from "@/components/ui/primitives";

export default function NewTaskPage() {
  const router = useRouter();
  const [navUser, setNavUser] = useState<NavUser | null>(null);
  const [catalogSkills, setCatalogSkills] = useState<Array<{ name: string }>>([]);
  const [loadingPage, setLoadingPage] = useState(true);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [deliverables, setDeliverables] = useState("");
  const [deadline, setDeadline] = useState(() => {
    const d = new Date(Date.now() + 10 * 24 * 60 * 60 * 1000);
    return d.toISOString().slice(0, 10);
  });
  const [availabilityPref, setAvailabilityPref] = useState<"AVAILABLE" | "ANY">(
    "AVAILABLE"
  );
  const [contactPref, setContactPref] = useState<"EMAIL" | "PHONE" | "PORTFOLIO">(
    "EMAIL"
  );

  const [skillInput, setSkillInput] = useState("");
  const [skillProf, setSkillProf] = useState<"BEGINNER" | "INTERMEDIATE" | "ADVANCED">(
    "INTERMEDIATE"
  );
  const [requiredSkills, setRequiredSkills] = useState<
    Array<{ skillName: string; minProficiency: "BEGINNER" | "INTERMEDIATE" | "ADVANCED" }>
  >([]);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([fetch("/api/auth/me"), fetch("/api/skills")]).then(
      async ([meRes, skRes]) => {
        if (meRes.status === 401) {
          router.push("/login");
          return;
        }
        const meData = await meRes.json();
        const skData = await skRes.json();
        setNavUser(meData.user);
        setCatalogSkills(skData.skills || []);
        setLoadingPage(false);
      }
    );
  }, [router]);

  function addRequiredSkill() {
    const trimmed = skillInput.trim();
    if (!trimmed) return;
    if (
      requiredSkills.some(
        (s) => s.skillName.toLowerCase() === trimmed.toLowerCase()
      )
    ) {
      return;
    }
    setRequiredSkills((prev) => [
      ...prev,
      { skillName: trimmed, minProficiency: skillProf },
    ]);
    setSkillInput("");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          description,
          deliverables,
          deadline: new Date(deadline).toISOString(),
          availabilityPref,
          contactPref,
          requiredSkills,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to create task.");
        return;
      }
      router.push(`/tasks/${data.task.id}`);
    } catch {
      setError("Network error while creating task.");
    } finally {
      setSubmitting(false);
    }
  }

  if (loadingPage || !navUser) {
    return (
      <div className="mx-auto max-w-4xl p-6">
        <LoadingState message="Loading task composer..." />
      </div>
    );
  }

  return (
    <AppShell user={navUser}>
      <div className="mx-auto max-w-2xl space-y-6">
        <div>
          <h1 className="text-[28px] font-semibold text-[#202B33]">Post a Task</h1>
          <p className="mt-1 text-[14px] text-[#667784]">
            Describe your project requirements. SkillBridge will automatically analyze
            required skills and match ranked UOL providers.
          </p>
        </div>

        {error && <StatusBanner variant="error" message={error} />}

        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-lg border border-[#DCE4E9] bg-white p-6 shadow-sm"
        >
          <FormInput
            label="Task Title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. University Society Website"
            required
          />

          <div className="space-y-1.5">
            <label
              htmlFor="task-desc"
              className="block text-[13px] font-medium text-[#202B33]"
            >
              Project Description
            </label>
            <textarea
              id="task-desc"
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Explain goals, context, and technical/creative expectations..."
              required
              className="w-full rounded-md border border-[#DCE4E9] bg-white px-3 py-2 text-[14px] focus:border-[#176B87] focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="task-deliv"
              className="block text-[13px] font-medium text-[#202B33]"
            >
              Expected Deliverables
            </label>
            <textarea
              id="task-deliv"
              rows={2}
              value={deliverables}
              onChange={(e) => setDeliverables(e.target.value)}
              placeholder="e.g. Responsive homepage, event signup form, GitHub source code"
              className="w-full rounded-md border border-[#DCE4E9] bg-white px-3 py-2 text-[14px] focus:border-[#176B87] focus:outline-none"
            />
          </div>

          {/* Required Skills */}
          <div className="space-y-2 rounded-md border border-[#DCE4E9] bg-[#F4F7F9] p-4">
            <p className="text-[13px] font-semibold text-[#202B33]">
              Required Skills (leave empty to let AI extract from description)
            </p>
            <div className="grid gap-2 sm:grid-cols-12">
              <div className="sm:col-span-6">
                <input
                  list="task-skill-catalog"
                  value={skillInput}
                  onChange={(e) => setSkillInput(e.target.value)}
                  placeholder="Add skill (e.g. JavaScript, Figma)"
                  className="w-full rounded-md border border-[#DCE4E9] bg-white px-3 py-2 text-[13.5px]"
                />
                <datalist id="task-skill-catalog">
                  {catalogSkills.map((s) => (
                    <option key={s.name} value={s.name} />
                  ))}
                </datalist>
              </div>
              <div className="sm:col-span-4">
                <select
                  aria-label="Minimum proficiency"
                  value={skillProf}
                  onChange={(e) =>
                    setSkillProf(
                      e.target.value as "BEGINNER" | "INTERMEDIATE" | "ADVANCED"
                    )
                  }
                  className="w-full rounded-md border border-[#DCE4E9] bg-white px-3 py-2 text-[13.5px]"
                >
                  <option value="BEGINNER">Beginner+</option>
                  <option value="INTERMEDIATE">Intermediate+</option>
                  <option value="ADVANCED">Advanced</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <SecondaryButton
                  type="button"
                  onClick={addRequiredSkill}
                  className="w-full"
                >
                  <Plus className="h-4 w-4" />
                  Add
                </SecondaryButton>
              </div>
            </div>

            {requiredSkills.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-2">
                {requiredSkills.map((rs) => (
                  <span
                    key={rs.skillName}
                    className="inline-flex items-center gap-1.5 rounded border border-[#B9DCE5] bg-white px-2.5 py-1 text-[12px] font-medium text-[#202B33]"
                  >
                    {rs.skillName} ({rs.minProficiency.toLowerCase()})
                    <button
                      type="button"
                      onClick={() =>
                        setRequiredSkills((prev) =>
                          prev.filter((item) => item.skillName !== rs.skillName)
                        )
                      }
                      aria-label={`Remove ${rs.skillName}`}
                      className="text-[#667784] hover:text-[#C44D4D]"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <FormInput
              label="Deadline"
              type="date"
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
              required
            />
            <div className="space-y-1.5">
              <label
                htmlFor="task-avail"
                className="block text-[13px] font-medium text-[#202B33]"
              >
                Availability Preference
              </label>
              <select
                id="task-avail"
                value={availabilityPref}
                onChange={(e) =>
                  setAvailabilityPref(e.target.value as "AVAILABLE" | "ANY")
                }
                className="w-full rounded-md border border-[#DCE4E9] bg-white px-3 py-2 text-[14px]"
              >
                <option value="AVAILABLE">Available now</option>
                <option value="ANY">Flexible / Any</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <label
                htmlFor="task-contact"
                className="block text-[13px] font-medium text-[#202B33]"
              >
                Contact Preference
              </label>
              <select
                id="task-contact"
                value={contactPref}
                onChange={(e) =>
                  setContactPref(
                    e.target.value as "EMAIL" | "PHONE" | "PORTFOLIO"
                  )
                }
                className="w-full rounded-md border border-[#DCE4E9] bg-white px-3 py-2 text-[14px]"
              >
                <option value="EMAIL">University Email</option>
                <option value="PHONE">Phone</option>
                <option value="PORTFOLIO">Portfolio Link</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <SecondaryButton type="button" onClick={() => router.back()}>
              Cancel
            </SecondaryButton>
            <PrimaryButton type="submit" loading={submitting}>
              Publish Task & Run AI Matching
            </PrimaryButton>
          </div>
        </form>
      </div>
    </AppShell>
  );
}

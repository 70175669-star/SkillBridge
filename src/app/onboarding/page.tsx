"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, FileUp, Plus, Trash2 } from "lucide-react";
import { AppShell, type NavUser } from "@/components/layout/AppShell";
import {
  EvidenceIndicator,
  FormInput,
  LoadingState,
  PrimaryButton,
  SecondaryButton,
  SkillBadge,
  StatusBanner,
} from "@/components/ui/primitives";
import { PortfolioLink } from "@/components/ui/domain-cards";

interface ProfileResponse {
  id: string;
  email: string;
  fullName: string;
  department: string;
  designation: "STUDENT" | "FACULTY";
  bio: string;
  onboardingCompleted: boolean;
  overallScore: number;
  availability: {
    status: "AVAILABLE" | "BUSY" | "UNAVAILABLE";
    timeSlots: string;
    responseTime: string;
    preferredDuration: string;
  } | null;
  contactPreference: {
    preferredMethod: "EMAIL" | "PHONE" | "PORTFOLIO" | "OTHER";
    showEmail: boolean;
    showPhone: boolean;
    phone: string;
    showPortfolio: boolean;
    portfolioContactUrl: string;
  } | null;
  userSkills: Array<{
    id: string;
    proficiency: "BEGINNER" | "INTERMEDIATE" | "ADVANCED";
    experienceDesc: string;
    skillScore: number;
    skill: { name: string };
  }>;
  portfolioLinks: Array<{
    id: string;
    title: string;
    url: string;
    platform: string;
    inspectionStatus: string;
    extractedSummary: string;
  }>;
  cvDocuments: Array<{ id: string; originalName: string; extractionStatus: string }>;
  cvAssessments: Array<{
    providerUsed: string;
    overallSummary: string;
    evidenceItems: Array<{
      id: string;
      claimText: string;
      category: string;
      rationale: string;
    }>;
  }>;
}

const STEPS = ["Profile Info", "Skills", "CV & Portfolio", "Availability & Contact"];

export default function OnboardingPage() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [loadingPage, setLoadingPage] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingCv, setUploadingCv] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const [profile, setProfile] = useState<ProfileResponse | null>(null);
  const [catalogSkills, setCatalogSkills] = useState<Array<{ name: string }>>([]);

  // Step 1 fields
  const [fullName, setFullName] = useState("");
  const [department, setDepartment] = useState("Computer Science");
  const [designation, setDesignation] = useState<"STUDENT" | "FACULTY">("STUDENT");
  const [bio, setBio] = useState("");

  // Step 2 fields
  const [skillName, setSkillName] = useState("JavaScript");
  const [proficiency, setProficiency] = useState<"BEGINNER" | "INTERMEDIATE" | "ADVANCED">(
    "INTERMEDIATE"
  );
  const [experienceDesc, setExperienceDesc] = useState("");

  // Step 3 fields
  const [portTitle, setPortTitle] = useState("");
  const [portUrl, setPortUrl] = useState("");

  // Step 4 fields
  const [availStatus, setAvailStatus] = useState<"AVAILABLE" | "BUSY" | "UNAVAILABLE">(
    "AVAILABLE"
  );
  const [timeSlots, setTimeSlots] = useState("");
  const [responseTime, setResponseTime] = useState("Within 24 hours");
  const [preferredMethod, setPreferredMethod] = useState<
    "EMAIL" | "PHONE" | "PORTFOLIO" | "OTHER"
  >("EMAIL");
  const [showEmail, setShowEmail] = useState(true);
  const [showPhone, setShowPhone] = useState(false);
  const [phone, setPhone] = useState("");
  const [showPortfolio, setShowPortfolio] = useState(true);
  const [portfolioContactUrl, setPortfolioContactUrl] = useState("");

  async function loadProfile() {
    const [meRes, skillsRes] = await Promise.all([
      fetch("/api/auth/me"),
      fetch("/api/skills"),
    ]);
    if (meRes.status === 401) {
      router.push("/login");
      return;
    }
    const meData = await meRes.json();
    const skillsData = await skillsRes.json();
    const u = meData.user as ProfileResponse;
    setProfile(u);
    setCatalogSkills(skillsData.skills || []);
    setFullName(u.fullName);
    setDepartment(u.department);
    setDesignation(u.designation);
    setBio(u.bio || "");
    if (u.availability) {
      setAvailStatus(u.availability.status);
      setTimeSlots(u.availability.timeSlots || "");
      setResponseTime(u.availability.responseTime || "Within 24 hours");
    }
    if (u.contactPreference) {
      setPreferredMethod(u.contactPreference.preferredMethod);
      setShowEmail(u.contactPreference.showEmail);
      setShowPhone(u.contactPreference.showPhone);
      setPhone(u.contactPreference.phone || "");
      setShowPortfolio(u.contactPreference.showPortfolio);
      setPortfolioContactUrl(u.contactPreference.portfolioContactUrl || "");
    }
    setLoadingPage(false);
  }

  useEffect(() => {
    loadProfile();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function saveBasicInfo() {
    setError(null);
    setSaving(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName, department, designation, bio }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not save profile.");
        return;
      }
      setStatusMsg("Profile details saved.");
      setStep(1);
    } finally {
      setSaving(false);
    }
  }

  async function addSkill(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const res = await fetch("/api/profile/skills", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ skillName, proficiency, experienceDesc }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to add skill.");
        return;
      }
      setExperienceDesc("");
      setStatusMsg(`Added ${skillName}.`);
      await loadProfile();
    } finally {
      setSaving(false);
    }
  }

  async function removeSkill(userSkillId: string) {
    setError(null);
    const res = await fetch("/api/profile/skills", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userSkillId }),
    });
    if (res.ok) await loadProfile();
  }

  async function addPortfolioLink(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const res = await fetch("/api/portfolio", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: portTitle, url: portUrl }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to add portfolio link.");
        return;
      }
      setPortTitle("");
      setPortUrl("");
      setStatusMsg("Portfolio link stored and inspected.");
      await loadProfile();
    } finally {
      setSaving(false);
    }
  }

  async function removePortfolioLink(portfolioLinkId: string) {
    setError(null);
    const res = await fetch("/api/portfolio", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ portfolioLinkId }),
    });
    if (res.ok) {
      setStatusMsg("Portfolio link removed.");
      await loadProfile();
    }
  }

  async function handleCvUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setStatusMsg(null);
    setUploadingCv(true);
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch("/api/cv", { method: "POST", body: form });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "CV analysis failed.");
        return;
      }
      setStatusMsg("CV text extracted and AI evidence assessment generated.");
      await loadProfile();
    } finally {
      setUploadingCv(false);
      e.target.value = "";
    }
  }

  async function finishOnboarding() {
    setError(null);
    setSaving(true);
    try {
      const [availRes, contactRes, profRes] = await Promise.all([
        fetch("/api/availability", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            status: availStatus,
            availableDays: ["Mon", "Wed", "Fri"],
            timeSlots,
            responseTime,
            preferredDuration: "1-2 weeks",
            isVisible: true,
          }),
        }),
        fetch("/api/contact-preferences", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            preferredMethod,
            showEmail,
            showPhone,
            phone,
            showPortfolio,
            portfolioContactUrl,
          }),
        }),
        fetch("/api/profile", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ onboardingCompleted: true }),
        }),
      ]);

      if (!availRes.ok || !contactRes.ok || !profRes.ok) {
        setError("Failed to finalize onboarding preferences.");
        return;
      }

      router.push("/dashboard");
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  if (loadingPage || !profile) {
    return (
      <div className="mx-auto max-w-4xl p-6">
        <LoadingState message="Loading onboarding workspace..." />
      </div>
    );
  }

  const navUser: NavUser = {
    id: profile.id,
    fullName: profile.fullName,
    email: profile.email,
    department: profile.department,
    designation: profile.designation,
  };

  const latestAssessment = profile.cvAssessments[0];

  return (
    <AppShell user={navUser} showSidebar={false}>
      <div className="mx-auto max-w-3xl space-y-6">
        <div>
          <h1 className="text-[28px] font-semibold text-[#202B33]">
            Complete Your SkillBridge Profile
          </h1>
          <p className="mt-1 text-[14px] text-[#667784]">
            Follow these steps so peers and faculty can evaluate your skills and evidence.
          </p>
        </div>

        {/* Step progress bar */}
        <ol className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {STEPS.map((label, idx) => {
            const done = idx < step;
            const active = idx === step;
            return (
              <li key={label}>
                <button
                  type="button"
                  onClick={() => setStep(idx)}
                  className={`flex w-full items-center gap-2 rounded-md border px-3 py-2 text-left text-[12.5px] font-medium ${
                    active
                      ? "border-[#176B87] bg-[#D9EEF2] text-[#11566E]"
                      : done
                      ? "border-[#BBE0CD] bg-[#E9F5EF] text-[#21865A]"
                      : "border-[#DCE4E9] bg-white text-[#667784]"
                  }`}
                >
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-current text-[11px]">
                    {done ? <Check className="h-3 w-3" /> : idx + 1}
                  </span>
                  <span className="truncate">{label}</span>
                </button>
              </li>
            );
          })}
        </ol>

        {error && <StatusBanner variant="error" message={error} onDismiss={() => setError(null)} />}
        {statusMsg && (
          <StatusBanner variant="success" message={statusMsg} onDismiss={() => setStatusMsg(null)} />
        )}

        <div className="rounded-lg border border-[#DCE4E9] bg-white p-6 shadow-sm">
          {step === 0 && (
            <div className="space-y-4">
              <h2 className="text-[20px] font-semibold text-[#202B33]">
                Personal Introduction & Role
              </h2>
              <FormInput
                label="Full Name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />
              <div className="grid gap-4 sm:grid-cols-2">
                <FormInput
                  label="Department"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                />
                <div className="space-y-1.5">
                  <label
                    htmlFor="onb-role"
                    className="block text-[13px] font-medium text-[#202B33]"
                  >
                    Designation
                  </label>
                  <select
                    id="onb-role"
                    value={designation}
                    onChange={(e) =>
                      setDesignation(e.target.value as "STUDENT" | "FACULTY")
                    }
                    className="w-full rounded-md border border-[#DCE4E9] bg-white px-3 py-2 text-[14px]"
                  >
                    <option value="STUDENT">Student</option>
                    <option value="FACULTY">Faculty</option>
                  </select>
                </div>
              </div>
              <div className="space-y-1.5">
                <label
                  htmlFor="onb-bio"
                  className="block text-[13px] font-medium text-[#202B33]"
                >
                  Short Professional Introduction
                </label>
                <textarea
                  id="onb-bio"
                  rows={3}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Describe your semester, focus areas, or types of university tasks you want to collaborate on..."
                  className="w-full rounded-md border border-[#DCE4E9] bg-white px-3 py-2 text-[14px] focus:border-[#176B87] focus:outline-none"
                />
              </div>
              <div className="flex justify-end">
                <PrimaryButton onClick={saveBasicInfo} loading={saving}>
                  Save & Continue
                </PrimaryButton>
              </div>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-5">
              <div>
                <h2 className="text-[20px] font-semibold text-[#202B33]">
                  Skills Offered
                </h2>
                <p className="text-[13px] text-[#667784]">
                  Add the skills you want to be ranked and matched on.
                </p>
              </div>

              <form onSubmit={addSkill} className="grid gap-3 rounded-md border border-[#DCE4E9] bg-[#F4F7F9] p-4 sm:grid-cols-12">
                <div className="sm:col-span-5">
                  <FormInput
                    label="Skill Name"
                    list="catalog-skills-list"
                    value={skillName}
                    onChange={(e) => setSkillName(e.target.value)}
                    placeholder="e.g. React, Python, Figma"
                    required
                  />
                  <datalist id="catalog-skills-list">
                    {catalogSkills.map((s) => (
                      <option key={s.name} value={s.name} />
                    ))}
                  </datalist>
                </div>
                <div className="space-y-1.5 sm:col-span-4">
                  <label
                    htmlFor="onb-prof"
                    className="block text-[13px] font-medium text-[#202B33]"
                  >
                    Proficiency
                  </label>
                  <select
                    id="onb-prof"
                    value={proficiency}
                    onChange={(e) =>
                      setProficiency(
                        e.target.value as "BEGINNER" | "INTERMEDIATE" | "ADVANCED"
                      )
                    }
                    className="w-full rounded-md border border-[#DCE4E9] bg-white px-3 py-2 text-[14px]"
                  >
                    <option value="BEGINNER">Beginner</option>
                    <option value="INTERMEDIATE">Intermediate</option>
                    <option value="ADVANCED">Advanced</option>
                  </select>
                </div>
                <div className="flex items-end sm:col-span-3">
                  <PrimaryButton type="submit" loading={saving} className="w-full">
                    <Plus className="h-4 w-4" />
                    Add
                  </PrimaryButton>
                </div>
                <div className="sm:col-span-12">
                  <FormInput
                    label="Experience Note (optional)"
                    value={experienceDesc}
                    onChange={(e) => setExperienceDesc(e.target.value)}
                    placeholder="Briefly note courses, society projects, or deliverables"
                  />
                </div>
              </form>

              <div className="space-y-2">
                {profile.userSkills.length === 0 ? (
                  <p className="text-[13px] text-[#667784]">
                    No skills added yet. Add at least one skill above.
                  </p>
                ) : (
                  profile.userSkills.map((us) => (
                    <div
                      key={us.id}
                      className="flex items-center justify-between rounded-md border border-[#DCE4E9] px-3.5 py-2.5"
                    >
                      <div>
                        <SkillBadge
                          name={us.skill.name}
                          proficiency={us.proficiency}
                          score={us.skillScore}
                        />
                        {us.experienceDesc && (
                          <p className="mt-1 text-[12.5px] text-[#667784]">
                            {us.experienceDesc}
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => removeSkill(us.id)}
                        aria-label={`Remove ${us.skill.name}`}
                        className="rounded p-1.5 text-[#667784] hover:bg-[#FDF4F4] hover:text-[#C44D4D]"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))
                )}
              </div>

              <div className="flex justify-between">
                <SecondaryButton onClick={() => setStep(0)}>Back</SecondaryButton>
                <PrimaryButton onClick={() => setStep(2)}>
                  Continue to CV & Portfolio
                </PrimaryButton>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-[20px] font-semibold text-[#202B33]">
                  Portfolio Links & CV Analysis
                </h2>
                <p className="text-[13px] text-[#667784]">
                  Provide public project URLs (GitHub, Behance, live demos) and upload a PDF
                  or DOCX CV for transparent AI evidence analysis.
                </p>
              </div>

              <form onSubmit={addPortfolioLink} className="grid gap-3 rounded-md border border-[#DCE4E9] bg-[#F4F7F9] p-4 sm:grid-cols-12">
                <div className="sm:col-span-5">
                  <FormInput
                    label="Project or Portfolio Title"
                    value={portTitle}
                    onChange={(e) => setPortTitle(e.target.value)}
                    placeholder="e.g. GitHub Society Portal"
                    required
                  />
                </div>
                <div className="sm:col-span-5">
                  <FormInput
                    label="Public URL"
                    type="url"
                    value={portUrl}
                    onChange={(e) => setPortUrl(e.target.value)}
                    placeholder="https://github.com/username/repo"
                    required
                  />
                </div>
                <div className="flex items-end sm:col-span-2">
                  <PrimaryButton type="submit" loading={saving} className="w-full">
                    Add
                  </PrimaryButton>
                </div>
              </form>

              {profile.portfolioLinks.length > 0 && (
                <div className="space-y-2.5">
                  {profile.portfolioLinks.map((pl) => (
                    <div key={pl.id} className="space-y-1">
                      <PortfolioLink link={pl} />
                      <button
                        type="button"
                        onClick={() => removePortfolioLink(pl.id)}
                        className="text-[12px] font-medium text-[#C44D4D] hover:underline"
                      >
                        Remove link
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div className="rounded-md border border-[#DCE4E9] p-4">
                <label className="flex cursor-pointer flex-col items-center justify-center rounded-md border border-dashed border-[#527C96] bg-[#F4F7F9] p-6 text-center hover:bg-[#D9EEF2]/30">
                  <FileUp className="mb-2 h-6 w-6 text-[#176B87]" />
                  <span className="text-[14px] font-semibold text-[#202B33]">
                    {uploadingCv
                      ? "Extracting text & running CV Analysis AI Agent..."
                      : "Upload CV (PDF or DOCX, max 4 MB)"}
                  </span>
                  <span className="mt-1 text-[12px] text-[#667784]">
                    Stored privately. Never exposed publicly.
                  </span>
                  <input
                    type="file"
                    accept=".pdf,.docx"
                    onChange={handleCvUpload}
                    disabled={uploadingCv}
                    className="sr-only"
                  />
                </label>

                {latestAssessment && (
                  <div className="mt-4 space-y-2.5 border-t border-[#DCE4E9] pt-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-[14px] font-semibold text-[#202B33]">
                        CV Assessment Result
                      </h3>
                      <span className="text-[11.5px] text-[#667784]">
                        Engine: {latestAssessment.providerUsed}
                      </span>
                    </div>
                    <p className="text-[13px] text-[#202B33]">
                      {latestAssessment.overallSummary}
                    </p>
                    <div className="space-y-2">
                      {latestAssessment.evidenceItems.map((ev) => (
                        <div
                          key={ev.id}
                          className="rounded border border-[#DCE4E9] bg-[#F4F7F9]/60 p-2.5 text-[12.5px]"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-[#202B33]">
                              {ev.claimText}
                            </span>
                            <EvidenceIndicator status={ev.category} />
                          </div>
                          <p className="mt-1 text-[#667784]">{ev.rationale}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="flex justify-between">
                <SecondaryButton onClick={() => setStep(1)}>Back</SecondaryButton>
                <PrimaryButton onClick={() => setStep(3)}>
                  Continue to Availability & Contact
                </PrimaryButton>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-5">
              <div>
                <h2 className="text-[20px] font-semibold text-[#202B33]">
                  Availability & Contact Consent
                </h2>
                <p className="text-[13px] text-[#667784]">
                  Control when you can take on projects and which contact details
                  authenticated UOL members may view.
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label
                    htmlFor="onb-avail"
                    className="block text-[13px] font-medium text-[#202B33]"
                  >
                    Availability Status
                  </label>
                  <select
                    id="onb-avail"
                    value={availStatus}
                    onChange={(e) =>
                      setAvailStatus(
                        e.target.value as "AVAILABLE" | "BUSY" | "UNAVAILABLE"
                      )
                    }
                    className="w-full rounded-md border border-[#DCE4E9] bg-white px-3 py-2 text-[14px]"
                  >
                    <option value="AVAILABLE">Available</option>
                    <option value="BUSY">Busy</option>
                    <option value="UNAVAILABLE">Unavailable</option>
                  </select>
                </div>
                <FormInput
                  label="Preferred Response Time"
                  value={responseTime}
                  onChange={(e) => setResponseTime(e.target.value)}
                />
              </div>

              <FormInput
                label="Available Time Slots (optional)"
                value={timeSlots}
                onChange={(e) => setTimeSlots(e.target.value)}
                placeholder="e.g. Weekdays 3:00 PM - 7:00 PM PKT"
              />

              <div className="space-y-3 rounded-md border border-[#DCE4E9] bg-[#F4F7F9] p-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="onb-contact-method"
                    className="block text-[13px] font-medium text-[#202B33]"
                  >
                    Preferred Contact Method
                  </label>
                  <select
                    id="onb-contact-method"
                    value={preferredMethod}
                    onChange={(e) =>
                      setPreferredMethod(
                        e.target.value as "EMAIL" | "PHONE" | "PORTFOLIO" | "OTHER"
                      )
                    }
                    className="w-full rounded-md border border-[#DCE4E9] bg-white px-3 py-2 text-[14px]"
                  >
                    <option value="EMAIL">University Email</option>
                    <option value="PHONE">Phone / WhatsApp</option>
                    <option value="PORTFOLIO">Portfolio Contact Link</option>
                    <option value="OTHER">Other</option>
                  </select>
                </div>

                <label className="flex items-center gap-2.5 text-[13.5px] text-[#202B33]">
                  <input
                    type="checkbox"
                    checked={showEmail}
                    onChange={(e) => setShowEmail(e.target.checked)}
                    className="h-4 w-4 rounded border-[#DCE4E9] text-[#176B87]"
                  />
                  Allow authenticated UOL members to see my email ({profile.email})
                </label>

                <label className="flex items-center gap-2.5 text-[13.5px] text-[#202B33]">
                  <input
                    type="checkbox"
                    checked={showPhone}
                    onChange={(e) => setShowPhone(e.target.checked)}
                    className="h-4 w-4 rounded border-[#DCE4E9] text-[#176B87]"
                  />
                  Show my phone number (only when enabled)
                </label>
                {showPhone && (
                  <FormInput
                    label="Phone Number"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+92-300-XXXXXXX"
                  />
                )}

                <label className="flex items-center gap-2.5 text-[13.5px] text-[#202B33]">
                  <input
                    type="checkbox"
                    checked={showPortfolio}
                    onChange={(e) => setShowPortfolio(e.target.checked)}
                    className="h-4 w-4 rounded border-[#DCE4E9] text-[#176B87]"
                  />
                  Show portfolio contact link
                </label>
                {showPortfolio && (
                  <FormInput
                    label="Portfolio Contact URL"
                    type="url"
                    value={portfolioContactUrl}
                    onChange={(e) => setPortfolioContactUrl(e.target.value)}
                    placeholder="https://github.com/your-handle"
                  />
                )}
              </div>

              <div className="flex justify-between">
                <SecondaryButton onClick={() => setStep(2)}>Back</SecondaryButton>
                <PrimaryButton onClick={finishOnboarding} loading={saving}>
                  Complete Onboarding
                </PrimaryButton>
              </div>
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}

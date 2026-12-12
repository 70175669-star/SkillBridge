"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { FileUp, Plus, RefreshCw, Trash2 } from "lucide-react";
import { AppShell, type NavUser } from "@/components/layout/AppShell";
import {
  ConfirmationDialog,
  EvidenceIndicator,
  FormInput,
  LoadingState,
  PrimaryButton,
  RankingBadge,
  SecondaryButton,
  SkillBadge,
  StatusBanner,
} from "@/components/ui/primitives";
import { PortfolioLink } from "@/components/ui/domain-cards";

interface FullProfile {
  id: string;
  email: string;
  fullName: string;
  department: string;
  designation: "STUDENT" | "FACULTY";
  bio: string;
  overallScore: number;
  availability: {
    status: "AVAILABLE" | "BUSY" | "UNAVAILABLE";
    timeSlots: string;
    responseTime: string;
    preferredDuration: string;
    isVisible: boolean;
  } | null;
  contactPreference: {
    preferredMethod: "EMAIL" | "PHONE" | "PORTFOLIO" | "OTHER";
    showEmail: boolean;
    showPhone: boolean;
    phone: string;
    showPortfolio: boolean;
    portfolioContactUrl: string;
    showOther: boolean;
    otherContact: string;
  } | null;
  userSkills: Array<{
    id: string;
    proficiency: "BEGINNER" | "INTERMEDIATE" | "ADVANCED";
    experienceDesc: string;
    relatedLinksJson: string;
    skillScore: number;
    evidenceStatus: string;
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
  cvDocuments: Array<{
    id: string;
    originalName: string;
    sizeBytes: number;
    extractionStatus: string;
  }>;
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

export default function SettingsPage() {
  const router = useRouter();
  const [profile, setProfile] = useState<FullProfile | null>(null);
  const [catalogSkills, setCatalogSkills] = useState<Array<{ name: string }>>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingCv, setUploadingCv] = useState(false);
  const [reassessing, setReassessing] = useState(false);
  const [confirmDeleteCv, setConfirmDeleteCv] = useState(false);
  const [confirmDeleteAccount, setConfirmDeleteAccount] = useState(false);
  const [banner, setBanner] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  );

  // Profile form
  const [fullName, setFullName] = useState("");
  const [department, setDepartment] = useState("");
  const [designation, setDesignation] = useState<"STUDENT" | "FACULTY">("STUDENT");
  const [bio, setBio] = useState("");

  // Add/Edit skill form
  const [skillName, setSkillName] = useState("");
  const [proficiency, setProficiency] = useState<"BEGINNER" | "INTERMEDIATE" | "ADVANCED">(
    "INTERMEDIATE"
  );
  const [experienceDesc, setExperienceDesc] = useState("");
  const [relatedSkillUrl, setRelatedSkillUrl] = useState("");

  // Portfolio form
  const [portTitle, setPortTitle] = useState("");
  const [portUrl, setPortUrl] = useState("");

  // Availability form
  const [availStatus, setAvailStatus] = useState<"AVAILABLE" | "BUSY" | "UNAVAILABLE">(
    "AVAILABLE"
  );
  const [timeSlots, setTimeSlots] = useState("");
  const [responseTime, setResponseTime] = useState("Within 24 hours");
  const [preferredDuration, setPreferredDuration] = useState("1-2 weeks");
  const [availVisible, setAvailVisible] = useState(true);

  // Contact form
  const [preferredMethod, setPreferredMethod] = useState<
    "EMAIL" | "PHONE" | "PORTFOLIO" | "OTHER"
  >("EMAIL");
  const [showEmail, setShowEmail] = useState(false);
  const [showPhone, setShowPhone] = useState(false);
  const [phone, setPhone] = useState("");
  const [showPortfolio, setShowPortfolio] = useState(true);
  const [portfolioContactUrl, setPortfolioContactUrl] = useState("");
  const [showOther, setShowOther] = useState(false);
  const [otherContact, setOtherContact] = useState("");

  async function loadAll() {
    const [profRes, skRes] = await Promise.all([
      fetch("/api/profile"),
      fetch("/api/skills"),
    ]);
    if (profRes.status === 401) {
      router.push("/login");
      return;
    }
    const profData = await profRes.json();
    const skData = await skRes.json();
    const p = profData.profile as FullProfile;
    setProfile(p);
    setCatalogSkills(skData.skills || []);

    setFullName(p.fullName);
    setDepartment(p.department);
    setDesignation(p.designation);
    setBio(p.bio || "");

    if (p.availability) {
      setAvailStatus(p.availability.status);
      setTimeSlots(p.availability.timeSlots || "");
      setResponseTime(p.availability.responseTime || "Within 24 hours");
      setPreferredDuration(p.availability.preferredDuration || "1-2 weeks");
      setAvailVisible(p.availability.isVisible);
    }

    if (p.contactPreference) {
      setPreferredMethod(p.contactPreference.preferredMethod);
      setShowEmail(p.contactPreference.showEmail);
      setShowPhone(p.contactPreference.showPhone);
      setPhone(p.contactPreference.phone || "");
      setShowPortfolio(p.contactPreference.showPortfolio);
      setPortfolioContactUrl(p.contactPreference.portfolioContactUrl || "");
      setShowOther(p.contactPreference.showOther);
      setOtherContact(p.contactPreference.otherContact || "");
    }

    setLoading(false);
  }

  useEffect(() => {
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setBanner(null);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName, department, designation, bio }),
      });
      const data = await res.json();
      if (!res.ok) {
        setBanner({ type: "error", text: data.error || "Update failed." });
        return;
      }
      setBanner({ type: "success", text: "Profile details updated." });
      await loadAll();
    } finally {
      setSaving(false);
    }
  }

  async function addSkill(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setBanner(null);
    try {
      const relatedLinks = relatedSkillUrl.trim() ? [relatedSkillUrl.trim()] : [];
      const res = await fetch("/api/profile/skills", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          skillName,
          proficiency,
          experienceDesc,
          relatedLinks,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setBanner({ type: "error", text: data.error || "Could not add skill." });
        return;
      }
      setSkillName("");
      setExperienceDesc("");
      setRelatedSkillUrl("");
      setBanner({ type: "success", text: "Skill saved and rankings recalculated." });
      await loadAll();
    } finally {
      setSaving(false);
    }
  }

  async function deleteSkill(userSkillId: string) {
    const res = await fetch("/api/profile/skills", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userSkillId }),
    });
    if (res.ok) {
      setBanner({ type: "success", text: "Skill removed and rankings updated." });
      await loadAll();
    }
  }

  async function addPortfolio(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setBanner(null);
    try {
      const res = await fetch("/api/portfolio", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: portTitle, url: portUrl }),
      });
      const data = await res.json();
      if (!res.ok) {
        setBanner({ type: "error", text: data.error || "Could not add portfolio link." });
        return;
      }
      setPortTitle("");
      setPortUrl("");
      setBanner({ type: "success", text: "Portfolio link inspected and added." });
      await loadAll();
    } finally {
      setSaving(false);
    }
  }

  async function deletePortfolio(portfolioLinkId: string) {
    const res = await fetch("/api/portfolio", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ portfolioLinkId }),
    });
    if (res.ok) {
      setBanner({ type: "success", text: "Portfolio link removed." });
      await loadAll();
    }
  }

  async function handleCvUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingCv(true);
    setBanner(null);
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch("/api/cv", { method: "POST", body: form });
      const data = await res.json();
      if (!res.ok) {
        setBanner({ type: "error", text: data.error || "CV processing failed." });
        return;
      }
      setBanner({
        type: "success",
        text: "CV uploaded, text extracted, and AI skill evidence updated.",
      });
      await loadAll();
    } finally {
      setUploadingCv(false);
      e.target.value = "";
    }
  }

  async function handleReassess() {
    setReassessing(true);
    setBanner(null);
    try {
      const res = await fetch("/api/ai/reassess", { method: "POST" });
      if (res.ok) {
        setBanner({
          type: "success",
          text: "AI assessment and ranking scores refreshed.",
        });
        await loadAll();
      }
    } finally {
      setReassessing(false);
    }
  }

  async function handleDeleteCv() {
    setSaving(true);
    try {
      const res = await fetch("/api/cv", { method: "DELETE" });
      if (res.ok) {
        setConfirmDeleteCv(false);
        setBanner({ type: "success", text: "CV deleted." });
        await loadAll();
      }
    } finally {
      setSaving(false);
    }
  }

  async function saveAvailability(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setBanner(null);
    try {
      const res = await fetch("/api/availability", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: availStatus,
          availableDays: ["Mon", "Tue", "Wed", "Thu", "Fri"],
          timeSlots,
          responseTime,
          preferredDuration,
          isVisible: availVisible,
        }),
      });
      if (res.ok) {
        setBanner({ type: "success", text: "Availability settings saved." });
        await loadAll();
      }
    } finally {
      setSaving(false);
    }
  }

  async function saveContact(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setBanner(null);
    try {
      const res = await fetch("/api/contact-preferences", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          preferredMethod,
          showEmail,
          showPhone,
          phone,
          showPortfolio,
          portfolioContactUrl,
          showOther,
          otherContact,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setBanner({ type: "error", text: data.error || "Failed to update contact settings." });
        return;
      }
      setBanner({ type: "success", text: "Contact visibility preferences updated." });
      await loadAll();
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteAccount() {
    setSaving(true);
    try {
      const res = await fetch("/api/profile", { method: "DELETE" });
      if (res.ok) {
        router.push("/");
        router.refresh();
      }
    } finally {
      setSaving(false);
    }
  }

  if (loading || !profile) {
    return (
      <div className="mx-auto max-w-4xl p-6">
        <LoadingState message="Loading profile settings..." />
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

  const latestCv = profile.cvDocuments[0];
  const latestAssessment = profile.cvAssessments[0];

  return (
    <AppShell user={navUser}>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-[28px] font-semibold text-[#202B33]">
              Profile & Settings
            </h1>
            <p className="mt-1 text-[14px] text-[#667784]">
              Manage your skills, CV evidence, portfolio links, availability, and contact
              privacy.
            </p>
          </div>
          <RankingBadge score={profile.overallScore} label="Overall Score" />
        </div>

        {banner && (
          <StatusBanner
            variant={banner.type}
            message={banner.text}
            onDismiss={() => setBanner(null)}
          />
        )}

        {/* Personal Info */}
        <form
          onSubmit={saveProfile}
          className="space-y-4 rounded-lg border border-[#DCE4E9] bg-white p-6 shadow-sm"
        >
          <h2 className="text-[18px] font-semibold text-[#202B33]">
            Personal Information
          </h2>
          <div className="grid gap-4 sm:grid-cols-3">
            <FormInput
              label="Full Name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
            />
            <FormInput
              label="Department"
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              required
            />
            <div className="space-y-1.5">
              <label className="block text-[13px] font-medium text-[#202B33]">
                Role
              </label>
              <select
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
            <label className="block text-[13px] font-medium text-[#202B33]">
              Introduction
            </label>
            <textarea
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="w-full rounded-md border border-[#DCE4E9] bg-white px-3 py-2 text-[14px]"
            />
          </div>
          <div className="flex justify-end">
            <PrimaryButton type="submit" loading={saving}>
              Save Profile
            </PrimaryButton>
          </div>
        </form>

        {/* Skills */}
        <section className="space-y-4 rounded-lg border border-[#DCE4E9] bg-white p-6 shadow-sm">
          <h2 className="text-[18px] font-semibold text-[#202B33]">Manage Skills</h2>
          <form
            onSubmit={addSkill}
            className="grid gap-3 rounded-md border border-[#DCE4E9] bg-[#F4F7F9] p-4 sm:grid-cols-12"
          >
            <div className="sm:col-span-5">
              <FormInput
                label="Skill Name"
                list="settings-skills-list"
                value={skillName}
                onChange={(e) => setSkillName(e.target.value)}
                placeholder="e.g. Python, React, UI/UX Design"
                required
              />
              <datalist id="settings-skills-list">
                {catalogSkills.map((s) => (
                  <option key={s.name} value={s.name} />
                ))}
              </datalist>
            </div>
            <div className="space-y-1.5 sm:col-span-4">
              <label className="block text-[13px] font-medium text-[#202B33]">
                Proficiency
              </label>
              <select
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
                Save Skill
              </PrimaryButton>
            </div>
            <div className="sm:col-span-6">
              <FormInput
                label="Experience Summary"
                value={experienceDesc}
                onChange={(e) => setExperienceDesc(e.target.value)}
                placeholder="Describe projects or coursework demonstrating this skill"
              />
            </div>
            <div className="sm:col-span-6">
              <FormInput
                label="Related Project Link (optional)"
                type="url"
                value={relatedSkillUrl}
                onChange={(e) => setRelatedSkillUrl(e.target.value)}
                placeholder="https://github.com/username/project"
              />
            </div>
          </form>

          <div className="space-y-2">
            {profile.userSkills.map((us) => {
              let firstLink = "";
              try {
                const arr = JSON.parse(us.relatedLinksJson || "[]");
                if (Array.isArray(arr) && arr[0]) firstLink = arr[0];
              } catch {
                // ignore
              }
              return (
                <div
                  key={us.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[#DCE4E9] px-3.5 py-2.5"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <SkillBadge
                      name={us.skill.name}
                      proficiency={us.proficiency}
                      score={us.skillScore}
                    />
                    <EvidenceIndicator status={us.evidenceStatus} />
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setSkillName(us.skill.name);
                        setProficiency(us.proficiency);
                        setExperienceDesc(us.experienceDesc || "");
                        setRelatedSkillUrl(firstLink);
                      }}
                      className="rounded px-2 py-1 text-[12px] font-medium text-[#176B87] hover:bg-[#D9EEF2]/50"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteSkill(us.id)}
                      aria-label={`Delete ${us.skill.name}`}
                      className="rounded p-1.5 text-[#667784] hover:bg-[#FDF4F4] hover:text-[#C44D4D]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* CV Upload & Portfolio */}
        <section className="grid gap-6 lg:grid-cols-2">
          <div className="space-y-4 rounded-lg border border-[#DCE4E9] bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <h2 className="text-[18px] font-semibold text-[#202B33]">
                CV Document & AI Assessment
              </h2>
              <SecondaryButton
                size="sm"
                onClick={handleReassess}
                loading={reassessing}
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Re-run Assessment
              </SecondaryButton>
            </div>

            {latestCv && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[#DCE4E9] bg-[#F4F7F9] px-3.5 py-2.5 text-[13px]">
                <span>
                  Current CV: <strong>{latestCv.originalName}</strong> (
                  {Math.round(latestCv.sizeBytes / 1024)} KB)
                </span>
                <div className="flex items-center gap-3">
                  <a
                    href="/api/cv"
                    className="text-[12px] font-medium text-[#176B87] hover:underline"
                  >
                    Download CV
                  </a>
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteCv(true)}
                    className="text-[12px] font-medium text-[#C44D4D] hover:underline"
                  >
                    Remove CV
                  </button>
                </div>
              </div>
            )}

            <label className="flex cursor-pointer flex-col items-center justify-center rounded-md border border-dashed border-[#527C96] bg-[#F4F7F9] p-5 text-center hover:bg-[#D9EEF2]/30">
              <FileUp className="mb-1.5 h-5 w-5 text-[#176B87]" />
              <span className="text-[13.5px] font-semibold text-[#202B33]">
                {uploadingCv ? "Analyzing CV..." : "Upload or Replace CV (PDF / DOCX, max 4 MB)"}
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
              <div className="space-y-2 border-t border-[#DCE4E9] pt-3 text-[13px]">
                <p className="text-[#202B33]">{latestAssessment.overallSummary}</p>
                {latestAssessment.evidenceItems.map((ev) => (
                  <div
                    key={ev.id}
                    className="rounded border border-[#DCE4E9] bg-[#F4F7F9]/60 p-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold">{ev.claimText}</span>
                      <EvidenceIndicator status={ev.category} />
                    </div>
                    <p className="mt-1 text-[12px] text-[#667784]">{ev.rationale}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-4 rounded-lg border border-[#DCE4E9] bg-white p-6 shadow-sm">
            <h2 className="text-[18px] font-semibold text-[#202B33]">
              Portfolio Links
            </h2>
            <form onSubmit={addPortfolio} className="space-y-3">
              <FormInput
                label="Title"
                value={portTitle}
                onChange={(e) => setPortTitle(e.target.value)}
                placeholder="e.g. GitHub Repository"
                required
              />
              <FormInput
                label="Public URL"
                type="url"
                value={portUrl}
                onChange={(e) => setPortUrl(e.target.value)}
                placeholder="https://github.com/..."
                required
              />
              <PrimaryButton type="submit" loading={saving} size="sm">
                Add & Inspect URL
              </PrimaryButton>
            </form>

            <div className="space-y-2.5">
              {profile.portfolioLinks.map((pl) => (
                <div key={pl.id} className="space-y-1">
                  <PortfolioLink link={pl} />
                  <button
                    type="button"
                    onClick={() => deletePortfolio(pl.id)}
                    className="text-[12px] font-medium text-[#C44D4D] hover:underline"
                  >
                    Remove link
                  </button>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Availability & Contact Visibility */}
        <section className="grid gap-6 lg:grid-cols-2">
          <form
            onSubmit={saveAvailability}
            className="space-y-4 rounded-lg border border-[#DCE4E9] bg-white p-6 shadow-sm"
          >
            <h2 className="text-[18px] font-semibold text-[#202B33]">
              Availability Management
            </h2>
            <div className="space-y-1.5">
              <label className="block text-[13px] font-medium text-[#202B33]">
                Current Status
              </label>
              <select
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
              label="Available Time Slots"
              value={timeSlots}
              onChange={(e) => setTimeSlots(e.target.value)}
            />
            <FormInput
              label="Expected Response Time"
              value={responseTime}
              onChange={(e) => setResponseTime(e.target.value)}
            />
            <FormInput
              label="Preferred Project Duration"
              value={preferredDuration}
              onChange={(e) => setPreferredDuration(e.target.value)}
            />
            <label className="flex items-center gap-2 text-[13.5px]">
              <input
                type="checkbox"
                checked={availVisible}
                onChange={(e) => setAvailVisible(e.target.checked)}
              />
              Show availability to authenticated UOL members
            </label>
            <PrimaryButton type="submit" loading={saving}>
              Save Availability
            </PrimaryButton>
          </form>

          <form
            onSubmit={saveContact}
            className="space-y-4 rounded-lg border border-[#DCE4E9] bg-white p-6 shadow-sm"
          >
            <h2 className="text-[18px] font-semibold text-[#202B33]">
              Contact Visibility & Consent
            </h2>
            <div className="space-y-1.5">
              <label className="block text-[13px] font-medium text-[#202B33]">
                Preferred Contact Method
              </label>
              <select
                value={preferredMethod}
                onChange={(e) =>
                  setPreferredMethod(
                    e.target.value as "EMAIL" | "PHONE" | "PORTFOLIO" | "OTHER"
                  )
                }
                className="w-full rounded-md border border-[#DCE4E9] bg-white px-3 py-2 text-[14px]"
              >
                <option value="EMAIL">University Email</option>
                <option value="PHONE">Phone</option>
                <option value="PORTFOLIO">Portfolio Link</option>
                <option value="OTHER">Other</option>
              </select>
            </div>

            <label className="flex items-center gap-2 text-[13.5px]">
              <input
                type="checkbox"
                checked={showEmail}
                onChange={(e) => setShowEmail(e.target.checked)}
              />
              Show University Email ({profile.email})
            </label>
            <label className="flex items-center gap-2 text-[13.5px]">
              <input
                type="checkbox"
                checked={showPhone}
                onChange={(e) => setShowPhone(e.target.checked)}
              />
              Show Phone Number
            </label>
            {showPhone && (
              <FormInput
                label="Phone Number"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            )}
            <label className="flex items-center gap-2 text-[13.5px]">
              <input
                type="checkbox"
                checked={showPortfolio}
                onChange={(e) => setShowPortfolio(e.target.checked)}
              />
              Show Portfolio Contact URL
            </label>
            {showPortfolio && (
              <FormInput
                label="Portfolio Contact URL"
                type="url"
                value={portfolioContactUrl}
                onChange={(e) => setPortfolioContactUrl(e.target.value)}
              />
            )}
            <label className="flex items-center gap-2 text-[13.5px]">
              <input
                type="checkbox"
                checked={showOther}
                onChange={(e) => setShowOther(e.target.checked)}
              />
              Show Other Contact Handle
            </label>
            {showOther && (
              <FormInput
                label="Other Contact"
                value={otherContact}
                onChange={(e) => setOtherContact(e.target.value)}
              />
            )}
            <PrimaryButton type="submit" loading={saving}>
              Save Contact Preferences
            </PrimaryButton>
          </form>
        </section>

        {/* Danger Zone */}
        <section className="rounded-lg border border-[#E7BABA] bg-white p-6 shadow-sm">
          <h2 className="text-[18px] font-semibold text-[#C44D4D]">Account Removal</h2>
          <p className="mt-1 text-[13.5px] text-[#667784]">
            Permanently delete your SkillBridge profile, uploaded CV files, and task data.
          </p>
          <button
            type="button"
            onClick={() => setConfirmDeleteAccount(true)}
            className="mt-4 rounded-md bg-[#C44D4D] px-4 py-2 text-[13.5px] font-medium text-white hover:bg-[#A63E3E]"
          >
            Delete My Account
          </button>
        </section>
      </div>

      <ConfirmationDialog
        open={confirmDeleteCv}
        title="Remove uploaded CV?"
        message="This deletes your stored CV file and clears CV-derived evidence items until you upload a new CV."
        confirmLabel="Remove CV"
        destructive
        loading={saving}
        onConfirm={handleDeleteCv}
        onCancel={() => setConfirmDeleteCv(false)}
      />

      <ConfirmationDialog
        open={confirmDeleteAccount}
        title="Delete your SkillBridge account?"
        message="This permanently removes your profile, skills, uploaded CV, portfolio links, and posted tasks. This action cannot be undone."
        confirmLabel="Delete Account"
        destructive
        loading={saving}
        onConfirm={handleDeleteAccount}
        onCancel={() => setConfirmDeleteAccount(false)}
      />
    </AppShell>
  );
}

import Link from "next/link";
import {
  CheckCircle2,
  Compass,
  FileSearch,
  Layers,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AppShell } from "@/components/layout/AppShell";
import { ProfileCard } from "@/components/ui/domain-cards";

export const dynamic = "force-dynamic";

export default async function LandingPage() {
  const currentUser = await getCurrentUser();

  const [featuredProviders, skills] = await Promise.all([
    prisma.user.findMany({
      where: { emailVerifiedAt: { not: null }, onboardingCompleted: true },
      orderBy: { overallScore: "desc" },
      take: 3,
      include: {
        availability: true,
        userSkills: { include: { skill: true }, orderBy: { skillScore: "desc" } },
        portfolioLinks: { select: { id: true } },
        evidenceItems: { select: { category: true } },
        feedbackReceived: { select: { rating: true } },
      },
    }),
    prisma.skill.findMany({
      orderBy: { name: "asc" },
      include: { _count: { select: { userSkills: true } } },
    }),
  ]);

  const categoriesMap = new Map<string, string[]>();
  for (const s of skills) {
    const arr = categoriesMap.get(s.category) || [];
    arr.push(s.name);
    categoriesMap.set(s.category, arr);
  }

  return (
    <AppShell
      user={
        currentUser
          ? {
              id: currentUser.id,
              fullName: currentUser.fullName,
              email: currentUser.email,
              department: currentUser.department,
              designation: currentUser.designation,
            }
          : null
      }
      showSidebar={false}
    >
      {/* Hero */}
      <section className="rounded-lg border border-[#DCE4E9] bg-white px-6 py-10 shadow-sm sm:px-10 sm:py-14">
        <div className="grid items-center gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <span className="inline-flex items-center gap-1.5 rounded border border-[#B9DCE5] bg-[#D9EEF2] px-2.5 py-1 text-[12px] font-semibold text-[#11566E]">
              <ShieldCheck className="h-3.5 w-3.5" />
              Exclusive to University of Lahore (@uol.edu.pk)
            </span>
            <h1 className="mt-4 text-[30px] font-semibold leading-tight tracking-tight text-[#202B33] sm:text-[34px]">
              Find the skills. Build something great.
            </h1>
            <p className="mt-3 max-w-2xl text-[15.5px] leading-relaxed text-[#667784]">
              SkillBridge connects University of Lahore students and faculty for
              academic projects, society initiatives, and collaborative tasks—backed
              by transparent CV and portfolio evidence assessment rather than
              guesswork.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link
                href={currentUser ? "/dashboard" : "/register"}
                className="inline-flex items-center justify-center rounded-md bg-[#176B87] px-5 py-2.5 text-[14px] font-medium text-white transition-colors hover:bg-[#11566E]"
              >
                {currentUser ? "Go to Dashboard" : "Join SkillBridge"}
              </Link>
              <Link
                href="/discover"
                className="inline-flex items-center justify-center gap-2 rounded-md border border-[#DCE4E9] bg-white px-5 py-2.5 text-[14px] font-medium text-[#202B33] transition-colors hover:border-[#527C96] hover:bg-[#F4F7F9]"
              >
                <Compass className="h-4 w-4 text-[#176B87]" />
                Explore Talent
              </Link>
            </div>
          </div>

          <div className="rounded-lg border border-[#DCE4E9] bg-[#F4F7F9] p-5 lg:col-span-5">
            <h2 className="text-[16px] font-semibold text-[#202B33]">
              Transparent Scoring Model
            </h2>
            <p className="mt-1 text-[13px] text-[#667784]">
              Every ranking uses consistent, explainable criteria—never hidden black-box
              labels.
            </p>
            <dl className="mt-4 space-y-2.5 text-[13px]">
              {[
                ["Skill Match & Proficiency", "35%"],
                ["Portfolio & Project Evidence", "25%"],
                ["CV & Experience Evidence", "15%"],
                ["Completed Project Feedback (neutral baseline if new)", "15%"],
                ["Availability Compatibility", "10%"],
              ].map(([label, weight]) => (
                <div
                  key={label}
                  className="flex items-center justify-between border-b border-[#DCE4E9] pb-1.5 last:border-b-0 last:pb-0"
                >
                  <dt className="text-[#202B33]">{label}</dt>
                  <dd className="font-semibold text-[#176B87]">{weight}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="mt-10">
        <div className="mb-4">
          <h2 className="text-[22px] font-semibold text-[#202B33]">How It Works</h2>
          <p className="text-[14px] text-[#667784]">
            From verified UOL onboarding to evidence-backed project collaboration.
          </p>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {[
            {
              icon: Users,
              step: "1. Verify UOL Identity & Build Profile",
              body: "Register with your @uol.edu.pk or @*.uol.edu.pk address, list your skills and proficiency, and set your availability and contact visibility.",
            },
            {
              icon: FileSearch,
              step: "2. Analyze CV & Portfolio Evidence",
              body: "Upload a PDF or DOCX CV and link GitHub, Behance, or live demos. Our AI agent compares claims against evidence respectfully and transparently.",
            },
            {
              icon: Sparkles,
              step: "3. Match & Collaborate on Tasks",
              body: "Post a project task or browse ranked talent. Receive explainable match scores showing matched skills, evidence, and availability fit.",
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                className="rounded-lg border border-[#DCE4E9] bg-white p-5 shadow-sm"
              >
                <div className="inline-flex h-9 w-9 items-center justify-center rounded-md bg-[#D9EEF2] text-[#176B87]">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-3 text-[16px] font-semibold text-[#202B33]">
                  {item.step}
                </h3>
                <p className="mt-1.5 text-[13.5px] leading-relaxed text-[#667784]">
                  {item.body}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Featured Skill Categories */}
      <section className="mt-10">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-[22px] font-semibold text-[#202B33]">
              Featured Skill Categories
            </h2>
            <p className="text-[14px] text-[#667784]">
              Discover students and faculty across technical, design, and media disciplines.
            </p>
          </div>
          <Link
            href="/discover"
            className="text-[13.5px] font-medium text-[#176B87] hover:underline"
          >
            Browse all talent →
          </Link>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from(categoriesMap.entries()).map(([category, items]) => (
            <div
              key={category}
              className="rounded-lg border border-[#DCE4E9] bg-white p-4 shadow-sm"
            >
              <div className="flex items-center gap-2">
                <Layers className="h-4 w-4 text-[#176B87]" />
                <h3 className="text-[15px] font-semibold text-[#202B33]">{category}</h3>
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {items.map((name) => (
                  <Link
                    key={name}
                    href={`/discover?skill=${encodeURIComponent(
                      name.toLowerCase().replace(/\+\+/g, "pp").replace(/[^a-z0-9]+/g, "-")
                    )}`}
                    className="rounded border border-[#DCE4E9] bg-[#F4F7F9] px-2.5 py-1 text-[12px] font-medium text-[#202B33] hover:border-[#176B87] hover:text-[#176B87]"
                  >
                    {name}
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Example Talent Profiles */}
      <section className="mt-10">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-[22px] font-semibold text-[#202B33]">
              Example Talent Profiles
            </h2>
            <p className="text-[14px] text-[#667784]">
              Realistic sample University of Lahore profiles ranked by verified evidence.
            </p>
          </div>
          <Link
            href="/discover"
            className="text-[13.5px] font-medium text-[#176B87] hover:underline"
          >
            See full directory →
          </Link>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {featuredProviders.map((u) => {
            const fbCount = u.feedbackReceived.length;
            const avgRating =
              fbCount > 0
                ? Number(
                    (
                      u.feedbackReceived.reduce((a, b) => a + b.rating, 0) / fbCount
                    ).toFixed(1)
                  )
                : null;
            return (
              <ProfileCard
                key={u.id}
                provider={{
                  id: u.id,
                  fullName: u.fullName,
                  department: u.department,
                  designation: u.designation,
                  bio: u.bio,
                  overallScore: u.overallScore,
                  availability: u.availability,
                  userSkills: u.userSkills,
                  portfolioCount: u.portfolioLinks.length,
                  supportedEvidenceCount: u.evidenceItems.filter(
                    (e) => e.category === "SUPPORTED"
                  ).length,
                  feedbackCount: fbCount,
                  avgRating,
                }}
              />
            );
          })}
        </div>
      </section>

      {/* Trust & Eligibility */}
      <section className="mt-10 rounded-lg border border-[#DCE4E9] bg-white p-6 shadow-sm">
        <h2 className="text-[20px] font-semibold text-[#202B33]">
          Trust, Eligibility & Privacy
        </h2>
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          {[
            [
              "Strict UOL Domain Verification",
              "Only @uol.edu.pk and valid @*.uol.edu.pk subdomains (student, faculty, department) can register.",
            ],
            [
              "Respectful Evidence Assessment",
              "Missing CV or portfolio evidence is marked 'Not yet verified'—never labeled dishonest or fraudulent.",
            ],
            [
              "Consent-Controlled Contact",
              "Your email, phone number, and links are only shown to authenticated members when you opt in.",
            ],
          ].map(([title, desc]) => (
            <div key={title} className="flex items-start gap-2.5">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#21865A]" />
              <div>
                <h3 className="text-[14px] font-semibold text-[#202B33]">{title}</h3>
                <p className="mt-1 text-[13px] text-[#667784]">{desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </AppShell>
  );
}

"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { SkillBridgeLogo } from "@/components/layout/AppShell";
import { FormInput, PrimaryButton, StatusBanner } from "@/components/ui/primitives";

const DEMO_ACCOUNTS = [
  {
    label: "Ayesha Tariq (CS Student · Frontend)",
    email: "ayesha.tariq@student.uol.edu.pk",
  },
  {
    label: "Hamza Siddiqui (SE Student · Python & Mismatch Demo)",
    email: "hamza.siddiqui@student.uol.edu.pk",
  },
  {
    label: "Dr. Bilal Chaudhry (Faculty · Task Creator)",
    email: "bilal.chaudhry@faculty.uol.edu.pk",
  },
];

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [verifyEmail, setVerifyEmail] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setVerifyEmail(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Sign in failed.");
        if (data.needsVerification && data.email) {
          setVerifyEmail(data.email);
        }
        return;
      }
      router.push(data.user.onboardingCompleted ? "/dashboard" : "/onboarding");
      router.refresh();
    } catch {
      setError("Network error while signing in.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F4F7F9] px-4 py-8">
      <div className="mx-auto max-w-md">
        <div className="mb-6 flex items-center justify-between">
          <SkillBridgeLogo />
          <Link
            href="/register"
            className="text-[13.5px] font-medium text-[#176B87] hover:underline"
          >
            New to SkillBridge? Join
          </Link>
        </div>

        <div className="rounded-lg border border-[#DCE4E9] bg-white p-6 shadow-sm sm:p-8">
          <h1 className="text-[26px] font-semibold text-[#202B33]">Sign In</h1>
          <p className="mt-1 text-[14px] text-[#667784]">
            Access your University of Lahore SkillBridge workspace.
          </p>

          {error && (
            <div className="mt-4 space-y-2">
              <StatusBanner variant="error" message={error} />
              {verifyEmail && (
                <Link
                  href={`/register?verify=${encodeURIComponent(verifyEmail)}`}
                  className="inline-block text-[13px] font-medium text-[#176B87] hover:underline"
                >
                  Verify {verifyEmail} now →
                </Link>
              )}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <FormInput
              label="UOL Email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@student.uol.edu.pk"
              required
            />
            <FormInput
              label="Password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <PrimaryButton type="submit" loading={loading} className="w-full">
              Sign In
            </PrimaryButton>
          </form>

          <div className="mt-6 border-t border-[#DCE4E9] pt-4">
            <p className="text-[12px] font-semibold uppercase tracking-wide text-[#667784]">
              Seeded Demo Accounts (Password: DemoUser@2026)
            </p>
            <div className="mt-2 space-y-1.5">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  onClick={() => {
                    setEmail(acc.email);
                    setPassword("DemoUser@2026");
                    setError(null);
                  }}
                  className="block w-full rounded border border-[#DCE4E9] bg-[#F4F7F9] px-3 py-1.5 text-left text-[12.5px] text-[#202B33] hover:border-[#176B87] hover:bg-[#D9EEF2]/40"
                >
                  {acc.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

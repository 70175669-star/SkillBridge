"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { SkillBridgeLogo } from "@/components/layout/AppShell";
import {
  FormInput,
  LoadingState,
  PrimaryButton,
  SecondaryButton,
  StatusBanner,
} from "@/components/ui/primitives";

const UOL_DEPARTMENTS = [
  "Computer Science",
  "Software Engineering",
  "Information Technology",
  "Electrical Engineering",
  "Visual Communication Design",
  "Media & Mass Communication",
  "Lahore Business School",
  "Data Science & AI",
  "Pharmacy",
  "Civil Engineering",
  "Mathematics",
];

function RegisterContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const verifyParam = searchParams.get("verify") || "";

  const [step, setStep] = useState<"register" | "verify">(
    verifyParam ? "verify" : "register"
  );
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState(verifyParam);
  const [emailTouched, setEmailTouched] = useState(false);
  const [department, setDepartment] = useState("Computer Science");
  const [designation, setDesignation] = useState<"STUDENT" | "FACULTY">("STUDENT");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [code, setCode] = useState("");
  const [devCode, setDevCode] = useState<string | null>(null);
  const [deliveryMode, setDeliveryMode] = useState<"smtp" | "development" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const trimmedEmail = email.trim().toLowerCase();
  const atIdx = trimmedEmail.lastIndexOf("@");
  const emailDomain = atIdx > 0 ? trimmedEmail.slice(atIdx + 1) : "";
  const isDomainEligible =
    Boolean(emailDomain) &&
    (emailDomain === "uol.edu.pk" || emailDomain.endsWith(".uol.edu.pk"));

  const liveEmailError =
    emailTouched && emailDomain && !isDomainEligible
      ? "Only @uol.edu.pk or @*.uol.edu.pk addresses are eligible."
      : undefined;

  useEffect(() => {
    if (!verifyParam) return;
    setEmail(verifyParam);
    setStep("verify");
    fetch("/api/auth/resend-code", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: verifyParam }),
    })
      .then((r) => r.json().then((d) => ({ ok: r.ok, d })))
      .then(({ ok, d }) => {
        if (ok) {
          setDeliveryMode(d.deliveryMode);
          setDevCode(d.devVerificationCode || null);
          setInfo(d.message);
        }
      })
      .catch(() => {});
  }, [verifyParam]);

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    setEmailTouched(true);
    setError(null);
    setInfo(null);

    if (emailDomain && !isDomainEligible) {
      setError("Only @uol.edu.pk or @*.uol.edu.pk addresses are eligible.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          email: email.trim(),
          password,
          department,
          designation,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.needsVerification && data.email) {
          setEmail(data.email);
          setDeliveryMode(data.deliveryMode || null);
          setDevCode(data.devVerificationCode || null);
          setStep("verify");
          setInfo(data.message || data.error);
          return;
        }
        setError(data.error || "Registration failed.");
        return;
      }

      setEmail(data.email);
      setDeliveryMode(data.deliveryMode);
      setDevCode(data.devVerificationCode || null);
      setInfo(data.message);
      setStep("verify");
    } catch {
      setError("Network error while registering.");
    } finally {
      setLoading(false);
    }
  }

  async function handleVerify(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), code: code.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Verification failed.");
        return;
      }
      router.push(data.onboardingCompleted ? "/dashboard" : "/onboarding");
      router.refresh();
    } catch {
      setError("Network error while verifying code.");
    } finally {
      setLoading(false);
    }
  }

  async function handleResend() {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/resend-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not resend code.");
        return;
      }
      setDeliveryMode(data.deliveryMode);
      setDevCode(data.devVerificationCode || null);
      setInfo(data.message);
    } catch {
      setError("Network error while resending code.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F4F7F9] px-4 py-8">
      <div className="mx-auto max-w-lg">
        <div className="mb-6 flex items-center justify-between">
          <SkillBridgeLogo />
          <Link
            href="/login"
            className="text-[13.5px] font-medium text-[#176B87] hover:underline"
          >
            Already have an account? Sign In
          </Link>
        </div>

        <div className="rounded-lg border border-[#DCE4E9] bg-white p-6 shadow-sm sm:p-8">
          <div className="flex items-center gap-2 text-[12px] font-semibold text-[#176B87]">
            <ShieldCheck className="h-4 w-4" />
            <span>UOL Community Verification (@uol.edu.pk / @*.uol.edu.pk)</span>
          </div>
          <h1 className="mt-2 text-[26px] font-semibold text-[#202B33]">
            {step === "register" ? "Join SkillBridge" : "Verify your UOL email"}
          </h1>
          <p className="mt-1 text-[14px] text-[#667784]">
            {step === "register"
              ? "Create your University of Lahore account to showcase skills or find collaborators."
              : `Enter the 6-digit verification code for ${email}.`}
          </p>

          <div className="mt-4 space-y-3">
            {error && <StatusBanner variant="error" message={error} />}
            {info && <StatusBanner variant="info" message={info} />}
            {step === "verify" && deliveryMode === "development" && devCode && (
              <div className="rounded-md border border-[#EED8A8] bg-[#FDF6E7] p-3.5 text-[13px] text-[#202B33]">
                <p className="font-semibold text-[#9A6A16]">
                  Development Verification Mode (SMTP Not Configured)
                </p>
                <p className="mt-1 text-[#667784]">
                  Real email delivery is disabled locally. Use this generated demo
                  verification code:
                </p>
                <p className="mt-1.5 font-mono text-[20px] font-bold tracking-widest text-[#176B87]">
                  {devCode}
                </p>
              </div>
            )}
          </div>

          {step === "register" ? (
            <form onSubmit={handleRegister} className="mt-5 space-y-4">
              <FormInput
                label="Full Name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Ali Hassan"
                required
              />
              <div>
                <FormInput
                  label="University of Lahore Email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  onBlur={() => setEmailTouched(true)}
                  placeholder="70123456@student.uol.edu.pk or name@uol.edu.pk"
                  error={liveEmailError}
                  hint="Accepted: @uol.edu.pk, @student.uol.edu.pk, @faculty.uol.edu.pk, or any department subdomain. External domains (e.g., @gmail.com) are rejected."
                  required
                />
                {isDomainEligible && !liveEmailError && (
                  <p className="mt-1 text-[12px] font-medium text-[#21865A]">
                    Eligible UOL domain detected ({emailDomain})
                  </p>
                )}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <FormInput
                    label="Department"
                    list="uol-departments-list"
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    placeholder="Computer Science"
                    required
                  />
                  <datalist id="uol-departments-list">
                    {UOL_DEPARTMENTS.map((d) => (
                      <option key={d} value={d} />
                    ))}
                  </datalist>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="reg-role"
                    className="block text-[13px] font-medium text-[#202B33]"
                  >
                    University Role
                  </label>
                  <select
                    id="reg-role"
                    value={designation}
                    onChange={(e) =>
                      setDesignation(e.target.value as "STUDENT" | "FACULTY")
                    }
                    className="w-full rounded-md border border-[#DCE4E9] bg-white px-3 py-2 text-[14px] text-[#202B33] focus:border-[#176B87] focus:outline-none"
                  >
                    <option value="STUDENT">Student</option>
                    <option value="FACULTY">Faculty</option>
                  </select>
                </div>
              </div>

              <FormInput
                label="Password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 8 characters"
                minLength={8}
                required
              />
              <FormInput
                label="Confirm Password"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter password"
                minLength={8}
                required
              />

              <PrimaryButton type="submit" loading={loading} className="w-full">
                Create UOL Account
              </PrimaryButton>
            </form>
          ) : (
            <form onSubmit={handleVerify} className="mt-5 space-y-4">
              <FormInput
                label="6-Digit Verification Code"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="123456"
                maxLength={6}
                required
              />
              <div className="flex flex-wrap gap-3">
                <PrimaryButton type="submit" loading={loading} className="flex-1">
                  Verify & Continue
                </PrimaryButton>
                <SecondaryButton
                  type="button"
                  onClick={handleResend}
                  disabled={loading}
                >
                  Resend Code
                </SecondaryButton>
              </div>
              <button
                type="button"
                onClick={() => setStep("register")}
                className="text-[12.5px] font-medium text-[#527C96] hover:text-[#176B87] hover:underline"
              >
                ← Back to registration form
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-lg p-8">
          <LoadingState message="Loading registration..." />
        </div>
      }
    >
      <RegisterContent />
    </Suspense>
  );
}

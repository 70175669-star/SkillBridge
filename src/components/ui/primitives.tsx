"use client";

import React from "react";
import { AlertCircle, CheckCircle2, Info, Loader2, X } from "lucide-react";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  loading?: boolean;
  size?: "sm" | "md";
}

export function PrimaryButton({
  children,
  className = "",
  loading = false,
  disabled,
  size = "md",
  ...props
}: ButtonProps) {
  const pad = size === "sm" ? "px-3 py-1.5 text-[13px]" : "px-4 py-2 text-[14px]";
  return (
    <button
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-2 rounded-md bg-[#176B87] font-medium text-white transition-colors hover:bg-[#11566E] active:bg-[#0E465A] disabled:cursor-not-allowed disabled:opacity-55 ${pad} ${className}`}
      {...props}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
      {children}
    </button>
  );
}

export function SecondaryButton({
  children,
  className = "",
  loading = false,
  disabled,
  size = "md",
  ...props
}: ButtonProps) {
  const pad = size === "sm" ? "px-3 py-1.5 text-[13px]" : "px-4 py-2 text-[14px]";
  return (
    <button
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-2 rounded-md border border-[#DCE4E9] bg-white font-medium text-[#202B33] transition-colors hover:border-[#527C96] hover:bg-[#F4F7F9] active:bg-[#EBF0F4] disabled:cursor-not-allowed disabled:opacity-55 ${pad} ${className}`}
      {...props}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
      {children}
    </button>
  );
}

interface FormInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
  hint?: string;
}

export function FormInput({
  label,
  error,
  hint,
  id,
  className = "",
  ...props
}: FormInputProps) {
  const inputId = id || label.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  return (
    <div className="space-y-1.5">
      <label
        htmlFor={inputId}
        className="block text-[13px] font-medium text-[#202B33]"
      >
        {label}
      </label>
      <input
        id={inputId}
        className={`w-full rounded-md border bg-white px-3 py-2 text-[14px] text-[#202B33] placeholder-[#667784] transition-colors focus:border-[#176B87] focus:outline-none ${
          error ? "border-[#C44D4D]" : "border-[#DCE4E9]"
        } ${className}`}
        {...props}
      />
      {hint && !error && <p className="text-[12px] text-[#667784]">{hint}</p>}
      {error && <p className="text-[12px] font-medium text-[#C44D4D]">{error}</p>}
    </div>
  );
}

export function SkillBadge({
  name,
  proficiency,
  score,
}: {
  name: string;
  proficiency?: string;
  score?: number;
}) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-md border border-[#DCE4E9] bg-[#F4F7F9] px-2.5 py-1 text-[12px] font-medium text-[#202B33]">
      <span>{name}</span>
      {proficiency && (
        <span className="text-[11px] font-normal text-[#667784]">
          · {proficiency.charAt(0) + proficiency.slice(1).toLowerCase()}
        </span>
      )}
      {typeof score === "number" && score > 0 && (
        <span className="rounded bg-[#D9EEF2] px-1.5 py-0.5 text-[11px] font-semibold text-[#176B87]">
          {Math.round(score)}
        </span>
      )}
    </span>
  );
}

export function SkillLevelIndicator({ level }: { level: string }) {
  const normalized = level.toUpperCase();
  const bars = normalized === "ADVANCED" ? 3 : normalized === "INTERMEDIATE" ? 2 : 1;
  const label =
    normalized === "ADVANCED"
      ? "Advanced"
      : normalized === "INTERMEDIATE"
      ? "Intermediate"
      : "Beginner";

  return (
    <div className="inline-flex items-center gap-2" title={`Proficiency: ${label}`}>
      <div className="flex items-end gap-0.5" aria-hidden="true">
        {[1, 2, 3].map((idx) => (
          <span
            key={idx}
            className={`w-1.5 rounded-sm ${
              idx === 1 ? "h-2" : idx === 2 ? "h-3" : "h-4"
            } ${idx <= bars ? "bg-[#176B87]" : "bg-[#DCE4E9]"}`}
          />
        ))}
      </div>
      <span className="text-[12px] font-medium text-[#667784]">{label}</span>
    </div>
  );
}

export function EvidenceIndicator({ status }: { status: string }) {
  const map: Record<string, { label: string; bg: string; text: string; border: string }> = {
    STRONG_EVIDENCE: {
      label: "Strong evidence",
      bg: "bg-[#E9F5EF]",
      text: "text-[#21865A]",
      border: "border-[#BBE0CD]",
    },
    SUPPORTED: {
      label: "Strong evidence",
      bg: "bg-[#E9F5EF]",
      text: "text-[#21865A]",
      border: "border-[#BBE0CD]",
    },
    PARTIALLY_SUPPORTED: {
      label: "Partially supported",
      bg: "bg-[#FDF6E7]",
      text: "text-[#9A6A16]",
      border: "border-[#EED8A8]",
    },
    INSUFFICIENT_EVIDENCE: {
      label: "Not yet verified",
      bg: "bg-[#F4F7F9]",
      text: "text-[#527C96]",
      border: "border-[#DCE4E9]",
    },
    NOT_YET_VERIFIED: {
      label: "Not yet verified",
      bg: "bg-[#F4F7F9]",
      text: "text-[#527C96]",
      border: "border-[#DCE4E9]",
    },
    INCONSISTENT: {
      label: "Needs clarification",
      bg: "bg-[#FDF6E7]",
      text: "text-[#9A6A16]",
      border: "border-[#EED8A8]",
    },
    UNABLE_TO_VERIFY: {
      label: "Unable to verify",
      bg: "bg-[#F4F7F9]",
      text: "text-[#667784]",
      border: "border-[#DCE4E9]",
    },
  };

  const style = map[status] || map.NOT_YET_VERIFIED;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[12px] font-medium ${style.bg} ${style.text} ${style.border}`}
    >
      {style.label}
    </span>
  );
}

export function AvailabilityStatus({ status }: { status?: string | null }) {
  const normalized = (status || "AVAILABLE").toUpperCase();
  if (normalized === "AVAILABLE") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded border border-[#BBE0CD] bg-[#E9F5EF] px-2 py-0.5 text-[12px] font-medium text-[#21865A]">
        <span className="h-2 w-2 rounded-full bg-[#21865A]" />
        Available
      </span>
    );
  }
  if (normalized === "BUSY") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded border border-[#EED8A8] bg-[#FDF6E7] px-2 py-0.5 text-[12px] font-medium text-[#9A6A16]">
        <span className="h-2 w-2 rounded-full bg-[#C58B25]" />
        Busy
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded border border-[#DCE4E9] bg-[#F4F7F9] px-2 py-0.5 text-[12px] font-medium text-[#667784]">
      <span className="h-2 w-2 rounded-full bg-[#667784]" />
      Unavailable
    </span>
  );
}

export function RankingBadge({
  score,
  label = "Score",
  breakdown,
}: {
  score: number;
  label?: string;
  breakdown?: {
    skillProficiencyScore?: number;
    portfolioEvidenceScore?: number;
    cvEvidenceScore?: number;
    feedbackScore?: number;
    hasFeedback?: boolean;
    availabilityScore?: number;
  } | null;
}) {
  const rounded = Math.round(score);
  return (
    <div className="inline-flex flex-col gap-1">
      <span className="inline-flex items-center gap-1.5 rounded-md border border-[#B9DCE5] bg-[#D9EEF2] px-2.5 py-1 text-[12px] font-semibold text-[#11566E]">
        <span>{label}:</span>
        <span>{rounded}/100</span>
      </span>
      {breakdown && (
        <div className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-[11px] text-[#667784]">
          {typeof breakdown.skillProficiencyScore === "number" && (
            <span>Skills: {breakdown.skillProficiencyScore}%</span>
          )}
          {typeof breakdown.portfolioEvidenceScore === "number" && (
            <span>Portfolio: {breakdown.portfolioEvidenceScore}%</span>
          )}
          {typeof breakdown.cvEvidenceScore === "number" && (
            <span>CV: {breakdown.cvEvidenceScore}%</span>
          )}
          {typeof breakdown.availabilityScore === "number" && (
            <span>Availability: {breakdown.availabilityScore}%</span>
          )}
          {typeof breakdown.feedbackScore === "number" && (
            <span className="col-span-2">
              Feedback:{" "}
              {breakdown.hasFeedback
                ? `${breakdown.feedbackScore}% (verified)`
                : "75% (neutral baseline — no feedback yet)"}
            </span>
          )}
        </div>
      )}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-[#DCE4E9] bg-white px-6 py-10 text-center">
      <Info className="mb-3 h-7 w-7 text-[#527C96]" aria-hidden="true" />
      <h3 className="text-[16px] font-semibold text-[#202B33]">{title}</h3>
      <p className="mt-1 max-w-md text-[14px] text-[#667784]">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function LoadingState({ message = "Loading..." }: { message?: string }) {
  return (
    <div
      role="status"
      className="flex items-center justify-center gap-3 rounded-lg border border-[#DCE4E9] bg-white px-6 py-10 text-[14px] text-[#667784]"
    >
      <Loader2 className="h-5 w-5 animate-spin text-[#176B87]" aria-hidden="true" />
      <span>{message}</span>
    </div>
  );
}

export function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="flex flex-col items-start justify-between gap-3 rounded-lg border border-[#E7BABA] bg-[#FDF4F4] px-4 py-3 text-[14px] text-[#C44D4D] sm:flex-row sm:items-center"
    >
      <div className="flex items-center gap-2">
        <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>{message}</span>
      </div>
      {onRetry && (
        <SecondaryButton size="sm" onClick={onRetry}>
          Try again
        </SecondaryButton>
      )}
    </div>
  );
}

export function StatusBanner({
  variant = "info",
  message,
  onDismiss,
}: {
  variant?: "success" | "error" | "warning" | "info";
  message: string;
  onDismiss?: () => void;
}) {
  const styles = {
    success: "border-[#BBE0CD] bg-[#E9F5EF] text-[#21865A]",
    error: "border-[#E7BABA] bg-[#FDF4F4] text-[#C44D4D]",
    warning: "border-[#EED8A8] bg-[#FDF6E7] text-[#9A6A16]",
    info: "border-[#B9DCE5] bg-[#D9EEF2] text-[#11566E]",
  }[variant];

  return (
    <div
      role="status"
      className={`flex items-center justify-between gap-3 rounded-md border px-4 py-2.5 text-[13px] font-medium ${styles}`}
    >
      <div className="flex items-center gap-2">
        {variant === "success" ? (
          <CheckCircle2 className="h-4 w-4 shrink-0" />
        ) : variant === "error" ? (
          <AlertCircle className="h-4 w-4 shrink-0" />
        ) : (
          <Info className="h-4 w-4 shrink-0" />
        )}
        <span>{message}</span>
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss message"
          className="rounded p-0.5 hover:bg-black/5"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}

export function ConfirmationDialog({
  open,
  title,
  message,
  confirmLabel = "Confirm",
  destructive = false,
  loading = false,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  destructive?: boolean;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  if (!open) return null;
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#202B33]/40 p-4"
    >
      <div className="w-full max-w-md rounded-lg border border-[#DCE4E9] bg-white p-6 shadow-lg">
        <h3
          id="confirm-dialog-title"
          className="text-[18px] font-semibold text-[#202B33]"
        >
          {title}
        </h3>
        <p className="mt-2 text-[14px] leading-relaxed text-[#667784]">{message}</p>
        <div className="mt-6 flex justify-end gap-3">
          <SecondaryButton type="button" onClick={onCancel} disabled={loading}>
            Cancel
          </SecondaryButton>
          <button
            type="button"
            disabled={loading}
            onClick={onConfirm}
            className={`inline-flex items-center gap-2 rounded-md px-4 py-2 text-[14px] font-medium text-white transition-colors disabled:opacity-55 ${
              destructive
                ? "bg-[#C44D4D] hover:bg-[#A63E3E]"
                : "bg-[#176B87] hover:bg-[#11566E]"
            }`}
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

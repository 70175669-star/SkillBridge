import { z } from "zod";

export interface ParsedUolEmail {
  valid: boolean;
  normalizedEmail: string;
  localPart: string;
  domain: string;
  reason?: string;
}

const BASIC_EMAIL_SCHEMA = z.string().trim().email();

/**
 * Validates and normalizes University of Lahore email addresses.
 * Accepts exactly `uol.edu.pk` or any valid subdomain ending in `.uol.edu.pk`
 * (e.g., `student.uol.edu.pk`, `faculty.uol.edu.pk`, `cs.uol.edu.pk`).
 * Rejects external domains and lookalike suffixes like `myuol.edu.pk` or `uol.edu.pk.example.com`.
 */
export function validateUolEmail(rawEmail: string): ParsedUolEmail {
  const trimmed = rawEmail.trim();
  const parsed = BASIC_EMAIL_SCHEMA.safeParse(trimmed);
  if (!parsed.success) {
    return {
      valid: false,
      normalizedEmail: trimmed.toLowerCase(),
      localPart: "",
      domain: "",
      reason: "Please enter a valid email address.",
    };
  }

  const atIndex = trimmed.lastIndexOf("@");
  if (atIndex <= 0 || atIndex === trimmed.length - 1) {
    return {
      valid: false,
      normalizedEmail: trimmed.toLowerCase(),
      localPart: "",
      domain: "",
      reason: "Invalid email structure.",
    };
  }

  const localPart = trimmed.slice(0, atIndex);
  const domain = trimmed.slice(atIndex + 1).toLowerCase();
  const normalizedEmail = `${localPart.toLowerCase()}@${domain}`;

  // Reject whitespace, quoted hacks, or multiple @ symbols
  if (localPart.includes("@") || /\s/.test(trimmed)) {
    return {
      valid: false,
      normalizedEmail,
      localPart,
      domain,
      reason: "Email contains invalid characters.",
    };
  }

  // Validate domain labels individually (RFC-safe hostname labels)
  const labels = domain.split(".");
  const labelRegex = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;
  if (labels.some((l) => !labelRegex.test(l))) {
    return {
      valid: false,
      normalizedEmail,
      localPart,
      domain,
      reason: "Email domain format is invalid.",
    };
  }

  const isExactUol = domain === "uol.edu.pk";
  const isSubdomainUol = domain.endsWith(".uol.edu.pk") && domain.length > ".uol.edu.pk".length;

  if (!isExactUol && !isSubdomainUol) {
    return {
      valid: false,
      normalizedEmail,
      localPart,
      domain,
      reason:
        "Registration is restricted to University of Lahore email addresses (@uol.edu.pk or @*.uol.edu.pk).",
    };
  }

  return {
    valid: true,
    normalizedEmail,
    localPart: localPart.toLowerCase(),
    domain,
  };
}

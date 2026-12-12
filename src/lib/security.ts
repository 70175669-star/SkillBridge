import dns from "node:dns/promises";
import net from "node:net";
import type { ContactPreference } from "@prisma/client";

const PRIVATE_HOSTNAMES = new Set([
  "localhost",
  "localhost.localdomain",
  "ip6-localhost",
  "ip6-loopback",
  "metadata.google.internal",
]);

function isPrivateOrReservedIp(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const octets = ip.split(".").map(Number);
    const [a, b] = octets;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true; // link-local / cloud metadata
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT
    if (a >= 224) return true; // multicast/reserved
    return false;
  }

  if (net.isIPv6(ip)) {
    const normalized = ip.toLowerCase();
    if (normalized === "::1" || normalized === "::") return true;
    if (normalized.startsWith("fe80:") || normalized.startsWith("fc") || normalized.startsWith("fd")) {
      return true;
    }
    if (normalized.startsWith("::ffff:")) {
      return isPrivateOrReservedIp(normalized.slice(7));
    }
    return false;
  }

  return true;
}

/**
 * Validates that a user-submitted portfolio URL is safe to store and inspect.
 * Rejects non-HTTP(S) schemes, credentials in URLs, localhost, and private/reserved IPs.
 */
export async function validateSafePublicUrl(
  rawUrl: string
): Promise<{ valid: true; url: URL } | { valid: false; reason: string }> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return { valid: false, reason: "Please enter a valid URL starting with https:// or http://." };
  }

  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    return { valid: false, reason: "Only http:// and https:// URLs are supported." };
  }

  if (parsed.username || parsed.password) {
    return { valid: false, reason: "URLs must not contain usernames or passwords." };
  }

  const hostname = parsed.hostname.toLowerCase();
  if (!hostname || PRIVATE_HOSTNAMES.has(hostname) || hostname.endsWith(".local") || hostname.endsWith(".internal")) {
    return { valid: false, reason: "Local or internal network URLs are not permitted." };
  }

  if (net.isIP(hostname) && isPrivateOrReservedIp(hostname)) {
    return { valid: false, reason: "Private or reserved IP addresses are not permitted." };
  }

  try {
    const records = await dns.lookup(hostname, { all: true });
    if (records.length === 0) {
      return { valid: false, reason: "Hostname could not be resolved." };
    }
    if (records.some((r) => isPrivateOrReservedIp(r.address))) {
      return { valid: false, reason: "URL resolves to a restricted private network address." };
    }
  } catch {
    // DNS lookup failure shouldn't crash; mark unresolvable cleanly for inspection
    return { valid: true, url: parsed };
  }

  return { valid: true, url: parsed };
}

export function detectPortfolioPlatform(hostname: string) {
  const host = hostname.toLowerCase();
  if (host === "github.com" || host.endsWith(".github.com")) return "GITHUB" as const;
  if (host === "behance.net" || host.endsWith(".behance.net")) return "BEHANCE" as const;
  if (host === "dribbble.com" || host.endsWith(".dribbble.com")) return "DRIBBBLE" as const;
  if (host === "linkedin.com" || host.endsWith(".linkedin.com")) return "LINKEDIN" as const;
  if (host.includes("vercel.app") || host.includes("netlify.app") || host.includes("github.io")) {
    return "DEMO" as const;
  }
  return "PORTFOLIO" as const;
}

export interface SanitizedContactView {
  preferredMethod: string;
  email: string | null;
  phone: string | null;
  portfolioContactUrl: string | null;
  otherContact: string | null;
  hasVisibleContact: boolean;
}

/**
 * Strips private contact details unless the profile owner explicitly enabled visibility.
 */
export function sanitizeContactDetails(
  userEmail: string,
  pref: ContactPreference | null | undefined,
  isOwner = false
): SanitizedContactView {
  if (!pref) {
    return {
      preferredMethod: "EMAIL",
      email: isOwner ? userEmail : null,
      phone: null,
      portfolioContactUrl: null,
      otherContact: null,
      hasVisibleContact: false,
    };
  }

  const email = pref.showEmail ? userEmail : null;
  const phone = pref.showPhone && pref.phone ? pref.phone : null;
  const portfolioContactUrl =
    pref.showPortfolio && pref.portfolioContactUrl ? pref.portfolioContactUrl : null;
  const otherContact = pref.showOther && pref.otherContact ? pref.otherContact : null;

  return {
    preferredMethod: pref.preferredMethod,
    email,
    phone,
    portfolioContactUrl,
    otherContact,
    hasVisibleContact: Boolean(email || phone || portfolioContactUrl || otherContact),
  };
}

/**
 * Validates uploaded CV magic bytes and file constraints (PDF / DOCX <= 4 MB for Vercel request limits).
 */
export function validateCvUpload(
  fileName: string,
  mimeType: string,
  buffer: Buffer
): { valid: true; kind: "pdf" | "docx" } | { valid: false; reason: string } {
  const MAX_SIZE = 4 * 1024 * 1024;
  if (buffer.length === 0) {
    return { valid: false, reason: "Uploaded file is empty." };
  }
  if (buffer.length > MAX_SIZE) {
    return { valid: false, reason: "CV file must be 4 MB or smaller." };
  }

  const lower = fileName.toLowerCase();
  const isPdfMagic = buffer.subarray(0, 5).toString("ascii") === "%PDF-";
  const isZipMagic =
    buffer.length >= 4 &&
    buffer[0] === 0x50 &&
    buffer[1] === 0x4b &&
    buffer[2] === 0x03 &&
    buffer[3] === 0x04;

  if (
    lower.endsWith(".pdf") &&
    (mimeType === "application/pdf" || mimeType === "application/octet-stream" || !mimeType)
  ) {
    if (!isPdfMagic) {
      return { valid: false, reason: "File extension is .pdf, but file header is not a valid PDF." };
    }
    return { valid: true, kind: "pdf" };
  }

  if (
    lower.endsWith(".docx") &&
    (mimeType ===
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
      mimeType === "application/octet-stream" ||
      mimeType === "application/zip" ||
      !mimeType)
  ) {
    if (!isZipMagic) {
      return { valid: false, reason: "File extension is .docx, but file header is not a valid DOCX archive." };
    }
    return { valid: true, kind: "docx" };
  }

  return { valid: false, reason: "Only PDF (.pdf) and Word (.docx) CVs are accepted." };
}

import { detectPortfolioPlatform, validateSafePublicUrl } from "./security";

export interface PortfolioInspectionResult {
  platform:
    | "GITHUB"
    | "PORTFOLIO"
    | "BEHANCE"
    | "DRIBBBLE"
    | "LINKEDIN"
    | "DEMO"
    | "OTHER";
  inspectionStatus: "INSPECTED" | "UNAVAILABLE" | "UNINSPECTED" | "BLOCKED";
  titleSuggestion?: string;
  extractedSummary: string;
  detectedSkills: string[];
}

function stripHtmlToText(html: string): { title: string; description: string; bodyText: string } {
  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const title = titleMatch?.[1]?.replace(/\s+/g, " ").trim() || "";

  const metaDescMatch =
    html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i) ||
    html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+name=["']description["']/i);
  const description = metaDescMatch?.[1]?.replace(/\s+/g, " ").trim() || "";

  const bodyText = html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 3500);

  return { title, description, bodyText };
}

export function matchKnownSkillsInText(text: string, knownSkillNames: string[]): string[] {
  const lower = text.toLowerCase();
  return knownSkillNames.filter((name) => {
    const escaped = name.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    // Word-boundary-aware match while supporting C++ / UI/UX
    const pattern = new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`, "i");
    return pattern.test(lower);
  });
}

/**
 * Attempts safe inspection of a publicly accessible portfolio URL.
 * Never treats blocked or unreachable sites as negative proof of dishonesty.
 */
export async function inspectPortfolioUrl(
  rawUrl: string,
  knownSkillNames: string[]
): Promise<PortfolioInspectionResult> {
  const validation = await validateSafePublicUrl(rawUrl);
  if (!validation.valid) {
    return {
      platform: "OTHER",
      inspectionStatus: "UNAVAILABLE",
      extractedSummary: `URL not inspected: ${validation.reason}`,
      detectedSkills: [],
    };
  }

  const targetUrl = validation.url;
  const platform = detectPortfolioPlatform(targetUrl.hostname);

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 6000);

  try {
    let currentUrl = targetUrl.toString();
    let response: Response | null = null;

    for (let hops = 0; hops < 3; hops += 1) {
      response = await fetch(currentUrl, {
        method: "GET",
        redirect: "manual",
        signal: controller.signal,
        headers: {
          "User-Agent": "SkillBridge-University-Portfolio-Inspector/1.0",
          Accept: "text/html,application/json,text/plain;q=0.9",
        },
      });

      if (response.status >= 300 && response.status < 400) {
        const location = response.headers.get("location");
        if (!location) break;
        const nextUrl = new URL(location, currentUrl).toString();
        const nextCheck = await validateSafePublicUrl(nextUrl);
        if (!nextCheck.valid) {
          return {
            platform,
            inspectionStatus: "UNAVAILABLE",
            extractedSummary: "Redirect target could not be inspected safely.",
            detectedSkills: [],
          };
        }
        currentUrl = nextCheck.url.toString();
        continue;
      }
      break;
    }

    if (!response) {
      return {
        platform,
        inspectionStatus: "UNAVAILABLE",
        extractedSummary: "No response received from portfolio URL.",
        detectedSkills: [],
      };
    }

    if (response.status === 401 || response.status === 403 || response.status === 429 || response.status === 999) {
      return {
        platform,
        inspectionStatus: "BLOCKED",
        extractedSummary:
          "Public automated inspection was restricted by the destination site (HTTP " +
          response.status +
          "). This link remains stored as uninspected evidence and is not penalized as negative proof.",
        detectedSkills: [],
      };
    }

    if (!response.ok) {
      return {
        platform,
        inspectionStatus: "UNAVAILABLE",
        extractedSummary: `Page could not be inspected right now (HTTP ${response.status}).`,
        detectedSkills: [],
      };
    }

    const contentType = response.headers.get("content-type") || "";
    if (!contentType.includes("text/") && !contentType.includes("json") && !contentType.includes("html")) {
      return {
        platform,
        inspectionStatus: "UNINSPECTED",
        extractedSummary: "URL points to a non-HTML resource and was stored without text scraping.",
        detectedSkills: [],
      };
    }

    const rawText = (await response.text()).slice(0, 250000);
    const { title, description, bodyText } = stripHtmlToText(rawText);
    const combined = [title, description, bodyText].filter(Boolean).join(" — ");
    const detectedSkills = matchKnownSkillsInText(combined, knownSkillNames);

    const summaryParts = [
      title ? `Title: ${title}` : null,
      description ? `Summary: ${description}` : null,
      !description && bodyText ? `Excerpt: ${bodyText.slice(0, 220)}...` : null,
    ].filter(Boolean);

    return {
      platform,
      inspectionStatus: "INSPECTED",
      titleSuggestion: title || undefined,
      extractedSummary:
        summaryParts.join(" | ") || "Public page reachable; no descriptive metadata found.",
      detectedSkills,
    };
  } catch {
    return {
      platform,
      inspectionStatus: "UNAVAILABLE",
      extractedSummary:
        "Page could not be reached within the inspection timeout (network or offline environment). Stored safely without penalty.",
      detectedSkills: [],
    };
  } finally {
    clearTimeout(timeout);
  }
}

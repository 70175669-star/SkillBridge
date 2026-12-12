import mammoth from "mammoth";

export async function extractTextFromCvBuffer(
  buffer: Buffer,
  kind: "pdf" | "docx"
): Promise<{ text: string; status: "EXTRACTED" | "FAILED"; error?: string }> {
  try {
    if (kind === "pdf") {
      // Import internal parser directly to avoid pdf-parse's index.js debug fixture check
      const pdfParseModule = await import("pdf-parse/lib/pdf-parse.js");
      const pdfParse = (pdfParseModule.default || pdfParseModule) as (
        data: Uint8Array
      ) => Promise<{ text: string }>;
      const parsed = await pdfParse(Uint8Array.from(buffer));
      const normalized = normalizeExtractedText(parsed.text || "");
      if (!normalized) {
        return {
          text: "",
          status: "FAILED",
          error: "PDF did not contain selectable text (it may be a scanned image).",
        };
      }
      return { text: normalized, status: "EXTRACTED" };
    }

    const result = await mammoth.extractRawText({ buffer });
    const normalized = normalizeExtractedText(result.value || "");
    if (!normalized) {
      return {
        text: "",
        status: "FAILED",
        error: "DOCX document did not contain readable text.",
      };
    }
    return { text: normalized, status: "EXTRACTED" };
  } catch (err) {
    return {
      text: "",
      status: "FAILED",
      error: err instanceof Error ? err.message : "Failed to extract text from document.",
    };
  }
}

function normalizeExtractedText(raw: string): string {
  return raw
    .replace(/\r\n/g, "\n")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

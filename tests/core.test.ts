import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { validateUolEmail } from "../src/lib/email-validation";
import {
  computeFeedbackComponent,
  computeWeightedScore,
  NEUTRAL_FEEDBACK_BASELINE,
} from "../src/lib/ranking";
import {
  sanitizeContactDetails,
  validateCvUpload,
  validateSafePublicUrl,
} from "../src/lib/security";
import { extractTextFromCvBuffer } from "../src/lib/cv-extractor";
import {
  removeCvFile,
  retrieveCvFile,
  storeCvFile,
} from "../src/lib/cv-storage";

test("UOL email validation accepts exact and subdomain UOL addresses", () => {
  assert.equal(validateUolEmail("ali@uol.edu.pk").valid, true);
  assert.equal(validateUolEmail("70123456@student.uol.edu.pk").valid, true);
  assert.equal(validateUolEmail("l1f21bscs0045@student.uol.edu.pk").valid, true);
  assert.equal(validateUolEmail("Ali.Khan@Student.UOL.EDU.PK").valid, true);
  assert.equal(
    validateUolEmail("ayesha.tariq@student.uol.edu.pk").normalizedEmail,
    "ayesha.tariq@student.uol.edu.pk"
  );
  assert.equal(validateUolEmail("bilal@faculty.uol.edu.pk").valid, true);
  assert.equal(validateUolEmail("saad@cs.uol.edu.pk").valid, true);
  assert.equal(validateUolEmail("lab@se.eng.uol.edu.pk").valid, true);
});

test("UOL email validation rejects external and lookalike domains", () => {
  assert.equal(validateUolEmail("user@gmail.com").valid, false);
  assert.equal(validateUolEmail("user@yahoo.com").valid, false);
  assert.equal(validateUolEmail("user@myuol.edu.pk").valid, false);
  assert.equal(validateUolEmail("user@studentuol.edu.pk").valid, false);
  assert.equal(validateUolEmail("user@uol.edu.pk.evil.com").valid, false);
  assert.equal(validateUolEmail("user@.uol.edu.pk").valid, false);
  assert.equal(validateUolEmail("not-an-email").valid, false);
});

test("Ranking model applies neutral baseline when user has no project feedback", () => {
  const noFeedback = computeFeedbackComponent([]);
  assert.equal(noFeedback.hasFeedback, false);
  assert.equal(noFeedback.score, NEUTRAL_FEEDBACK_BASELINE);

  const weighted = computeWeightedScore({
    skillProficiencyScore: 95,
    portfolioEvidenceScore: 90,
    cvEvidenceScore: 85,
    feedbackScore: noFeedback.score,
    hasFeedback: noFeedback.hasFeedback,
    availabilityScore: 100,
  });
  // 95*0.35 + 90*0.25 + 85*0.15 + 75*0.15 + 100*0.10 = 33.25 + 22.5 + 12.75 + 11.25 + 10 = 89.8
  assert.equal(weighted.overallScore, 89.8);
});

test("Contact sanitizer respects owner visibility consent", () => {
  const hidden = sanitizeContactDetails("ayesha@student.uol.edu.pk", {
    id: "1",
    userId: "u1",
    preferredMethod: "PORTFOLIO",
    showEmail: false,
    showPhone: false,
    phone: "+92-300-1111111",
    showPortfolio: true,
    portfolioContactUrl: "https://github.com/demo",
    showOther: false,
    otherContact: "",
    updatedAt: new Date(),
  });
  assert.equal(hidden.email, null);
  assert.equal(hidden.phone, null);
  assert.equal(hidden.portfolioContactUrl, "https://github.com/demo");
});

test("SSRF URL validator blocks localhost and private IP addresses", async () => {
  assert.equal((await validateSafePublicUrl("http://localhost:3000")).valid, false);
  assert.equal((await validateSafePublicUrl("http://127.0.0.1/admin")).valid, false);
  assert.equal((await validateSafePublicUrl("http://169.254.169.254/latest")).valid, false);
  assert.equal((await validateSafePublicUrl("ftp://github.com/user")).valid, false);
});

test("Seeded sample PDF and DOCX CVs pass magic-byte validation and text extraction", async () => {
  const pdfPath = path.join(process.cwd(), "demo", "sample-hamza-mismatch-cv.pdf");
  const docxPath = path.join(process.cwd(), "demo", "sample-zainab-design-cv.docx");

  const pdfBuf = fs.readFileSync(pdfPath);
  const docxBuf = fs.readFileSync(docxPath);

  assert.equal(
    validateCvUpload("sample-hamza-mismatch-cv.pdf", "application/pdf", pdfBuf).valid,
    true
  );
  assert.equal(
    validateCvUpload(
      "sample-zainab-design-cv.docx",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      docxBuf
    ).valid,
    true
  );

  const pdfExtracted = await extractTextFromCvBuffer(pdfBuf, "pdf");
  assert.equal(pdfExtracted.status, "EXTRACTED");
  assert.match(pdfExtracted.text, /HAMZA SIDDIQUI/i);
  assert.match(pdfExtracted.text, /Python/i);

  const docxExtracted = await extractTextFromCvBuffer(docxBuf, "docx");
  assert.equal(docxExtracted.status, "EXTRACTED");
  assert.match(docxExtracted.text, /ZAINAB MANSOOR/i);
  assert.match(docxExtracted.text, /Figma/i);
});

test("CV upload enforces 4 MB Vercel request limit and storage roundtrip works", async () => {
  const oversized = Buffer.alloc(4 * 1024 * 1024 + 1);
  oversized.write("%PDF-", 0, "ascii");
  const check = validateCvUpload("large.pdf", "application/pdf", oversized);
  assert.equal(check.valid, false);

  const sampleBuf = fs.readFileSync(
    path.join(process.cwd(), "demo", "sample-ayesha-frontend-cv.pdf")
  );
  const storedPath = await storeCvFile({
    userId: "test-user",
    kind: "pdf",
    mimeType: "application/pdf",
    buffer: sampleBuf,
  });
  const retrieved = await retrieveCvFile(storedPath);
  assert.ok(retrieved?.buffer && retrieved.buffer.length === sampleBuf.length);
  await removeCvFile(storedPath);
  const afterDelete = await retrieveCvFile(storedPath);
  assert.equal(afterDelete, null);
});

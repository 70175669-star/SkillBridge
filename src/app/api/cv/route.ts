import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { validateCvUpload } from "@/lib/security";
import { extractTextFromCvBuffer } from "@/lib/cv-extractor";
import { runCvAnalysisAgent } from "@/lib/ai/agents";
import { recalculateUserRankings, safeParseArray } from "@/lib/ranking";

export async function POST(req: Request) {
  const current = await getCurrentUser();
  if (!current) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const formData = await req.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Please select a PDF or DOCX CV file." }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const validation = validateCvUpload(file.name, file.type, buffer);
    if (!validation.valid) {
      return NextResponse.json({ error: validation.reason }, { status: 400 });
    }

    const storageDir = path.resolve(process.cwd(), "storage", "cvs");
    fs.mkdirSync(storageDir, { recursive: true });
    const safeFileName = `${current.id}-${crypto.randomUUID()}.${validation.kind}`;
    const relativePath = path.join("storage", "cvs", safeFileName);
    fs.writeFileSync(path.resolve(process.cwd(), relativePath), buffer);

    const extracted = await extractTextFromCvBuffer(buffer, validation.kind);

    const cvDoc = await prisma.cVDocument.create({
      data: {
        userId: current.id,
        originalName: file.name.slice(0, 140),
        storagePath: relativePath,
        mimeType:
          validation.kind === "pdf"
            ? "application/pdf"
            : "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        sizeBytes: buffer.length,
        extractedText: extracted.text,
        extractionStatus: extracted.status,
      },
    });

    if (extracted.status === "FAILED") {
      return NextResponse.json(
        {
          cvDocument: {
            id: cvDoc.id,
            originalName: cvDoc.originalName,
            sizeBytes: cvDoc.sizeBytes,
            extractionStatus: cvDoc.extractionStatus,
            uploadedAt: cvDoc.uploadedAt,
          },
          error: extracted.error || "Could not extract readable text from CV.",
        },
        { status: 422 }
      );
    }

    const [userSkills, portfolioLinks, knownSkills] = await Promise.all([
      prisma.userSkill.findMany({
        where: { userId: current.id },
        include: { skill: true },
      }),
      prisma.portfolioLink.findMany({ where: { userId: current.id } }),
      prisma.skill.findMany({ select: { name: true } }),
    ]);

    const analysis = await runCvAnalysisAgent({
      cvText: extracted.text,
      declaredSkills: userSkills.map((us) => ({
        skillName: us.skill.name,
        proficiency: us.proficiency,
        experienceDesc: us.experienceDesc,
      })),
      portfolioSummaries: portfolioLinks.map((pl) => ({
        title: pl.title,
        url: pl.url,
        summary: pl.extractedSummary,
        detectedSkills: safeParseArray(pl.detectedSkillsJson),
      })),
      knownSkillNames: knownSkills.map((s) => s.name),
    });

    // Replace previous evidence items linked to older CV assessments cleanly
    await prisma.evidenceItem.deleteMany({
      where: { userId: current.id, sourceType: { in: ["CV", "COMBINED"] } },
    });

    const assessment = await prisma.cVAssessment.create({
      data: {
        userId: current.id,
        cvDocumentId: cvDoc.id,
        providerUsed: analysis.providerUsed,
        status: analysis.status,
        overallSummary: analysis.result.overallSummary,
        extractedSkillsJson: JSON.stringify(analysis.result.extractedSkills),
        extractedProjectsJson: JSON.stringify(analysis.result.extractedProjects),
        extractedEducationJson: JSON.stringify(analysis.result.extractedEducation),
        rawJson: JSON.stringify(analysis.result),
      },
    });

    for (const claim of analysis.result.claimAssessments) {
      const matchedUs = userSkills.find(
        (us) => us.skill.name.toLowerCase() === claim.skillName.toLowerCase()
      );
      await prisma.evidenceItem.create({
        data: {
          userId: current.id,
          assessmentId: assessment.id,
          userSkillId: matchedUs?.id ?? null,
          claimText: claim.claimText,
          category: claim.category,
          rationale: claim.rationale,
          sourceType: "CV",
        },
      });
    }

    await prisma.notification.create({
      data: {
        userId: current.id,
        type: "ASSESSMENT",
        title: "CV Analysis Complete",
        message: `Analyzed ${cvDoc.originalName} (${analysis.providerUsed}) and updated your skill evidence breakdown.`,
        linkUrl: `/profile/${current.id}`,
      },
    });

    const overallScore = await recalculateUserRankings(current.id);
    const fullAssessment = await prisma.cVAssessment.findUnique({
      where: { id: assessment.id },
      include: { evidenceItems: true },
    });

    return NextResponse.json(
      {
        cvDocument: {
          id: cvDoc.id,
          originalName: cvDoc.originalName,
          sizeBytes: cvDoc.sizeBytes,
          extractionStatus: cvDoc.extractionStatus,
          uploadedAt: cvDoc.uploadedAt,
        },
        assessment: fullAssessment,
        overallScore,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("CV upload error:", err);
    return NextResponse.json(
      { error: "Failed to process CV upload." },
      { status: 500 }
    );
  }
}

export async function DELETE() {
  const current = await getCurrentUser();
  if (!current) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const docs = await prisma.cVDocument.findMany({ where: { userId: current.id } });
  for (const doc of docs) {
    const absPath = path.resolve(process.cwd(), doc.storagePath);
    if (absPath.startsWith(path.resolve(process.cwd(), "storage")) && fs.existsSync(absPath)) {
      fs.unlinkSync(absPath);
    }
  }

  await prisma.evidenceItem.deleteMany({ where: { userId: current.id } });
  await prisma.cVAssessment.deleteMany({ where: { userId: current.id } });
  await prisma.cVDocument.deleteMany({ where: { userId: current.id } });

  const overallScore = await recalculateUserRankings(current.id);
  return NextResponse.json({ message: "CV removed.", overallScore });
}

import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { validateCvUpload } from "@/lib/security";
import { extractTextFromCvBuffer } from "@/lib/cv-extractor";
import { runCvAnalysisAgent } from "@/lib/ai/agents";
import { recalculateUserRankings, safeParseArray } from "@/lib/ranking";
import { removeCvFile, retrieveCvFile, storeCvFile } from "@/lib/cv-storage";

export async function GET() {
  const current = await getCurrentUser();
  if (!current) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const latestCv = await prisma.cVDocument.findFirst({
    where: { userId: current.id },
    orderBy: { uploadedAt: "desc" },
  });

  if (!latestCv) {
    return NextResponse.json({ error: "No CV uploaded." }, { status: 404 });
  }

  const file = await retrieveCvFile(latestCv.storagePath);
  if (!file) {
    return NextResponse.json({ error: "Stored CV file not found." }, { status: 404 });
  }

  const headers = new Headers();
  headers.set("Content-Type", file.contentType || latestCv.mimeType);
  headers.set(
    "Content-Disposition",
    `attachment; filename="${latestCv.originalName.replace(/[^a-zA-Z0-9._-]/g, "_")}"`
  );
  headers.set("Cache-Control", "no-store");

  if (file.stream) {
    return new NextResponse(file.stream, { status: 200, headers });
  }

  return new NextResponse(new Uint8Array(file.buffer!), { status: 200, headers });
}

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

    const mimeType =
      validation.kind === "pdf"
        ? "application/pdf"
        : "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

    const storagePath = await storeCvFile({
      userId: current.id,
      kind: validation.kind,
      mimeType,
      buffer,
    });

    const extracted = await extractTextFromCvBuffer(buffer, validation.kind);

    const cvDoc = await prisma.cVDocument.create({
      data: {
        userId: current.id,
        originalName: file.name.slice(0, 140),
        storagePath,
        mimeType,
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
    await removeCvFile(doc.storagePath);
  }

  await prisma.evidenceItem.deleteMany({ where: { userId: current.id } });
  await prisma.cVAssessment.deleteMany({ where: { userId: current.id } });
  await prisma.cVDocument.deleteMany({ where: { userId: current.id } });

  const overallScore = await recalculateUserRankings(current.id);
  return NextResponse.json({ message: "CV removed.", overallScore });
}

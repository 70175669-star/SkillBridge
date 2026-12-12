import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { validateSafePublicUrl } from "@/lib/security";
import { inspectPortfolioUrl } from "@/lib/portfolio-inspector";
import { recalculateUserRankings } from "@/lib/ranking";

const AddPortfolioSchema = z.object({
  url: z.string().trim().url("Enter a valid public URL (https://...).").max(400),
  title: z.string().trim().min(2, "Title is required.").max(120),
});

const DeletePortfolioSchema = z.object({
  portfolioLinkId: z.string().min(1),
});

export async function POST(req: Request) {
  const current = await getCurrentUser();
  if (!current) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = AddPortfolioSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid portfolio link." },
      { status: 400 }
    );
  }

  const safeCheck = await validateSafePublicUrl(parsed.data.url);
  if (!safeCheck.valid) {
    return NextResponse.json({ error: safeCheck.reason }, { status: 400 });
  }

  const knownSkills = await prisma.skill.findMany({ select: { name: true } });
  const inspection = await inspectPortfolioUrl(
    safeCheck.url.toString(),
    knownSkills.map((s) => s.name)
  );

  const link = await prisma.portfolioLink.create({
    data: {
      userId: current.id,
      url: safeCheck.url.toString(),
      title: parsed.data.title,
      platform: inspection.platform,
      inspectionStatus: inspection.inspectionStatus,
      extractedSummary: inspection.extractedSummary,
      detectedSkillsJson: JSON.stringify(inspection.detectedSkills),
      lastInspectedAt: new Date(),
    },
  });

  const overallScore = await recalculateUserRankings(current.id);

  return NextResponse.json({ portfolioLink: link, overallScore }, { status: 201 });
}

export async function DELETE(req: Request) {
  const current = await getCurrentUser();
  if (!current) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = DeletePortfolioSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "portfolioLinkId is required." }, { status: 400 });
  }

  const existing = await prisma.portfolioLink.findUnique({
    where: { id: parsed.data.portfolioLinkId },
  });
  if (!existing || existing.userId !== current.id) {
    return NextResponse.json({ error: "Portfolio link not found." }, { status: 404 });
  }

  await prisma.portfolioLink.delete({ where: { id: existing.id } });
  const overallScore = await recalculateUserRankings(current.id);

  return NextResponse.json({ message: "Portfolio link removed.", overallScore });
}

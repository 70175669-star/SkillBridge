import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const ContactPrefSchema = z.object({
  preferredMethod: z.enum(["EMAIL", "PHONE", "PORTFOLIO", "OTHER"]),
  showEmail: z.boolean(),
  showPhone: z.boolean(),
  phone: z.string().trim().max(40).default(""),
  showPortfolio: z.boolean(),
  portfolioContactUrl: z.string().trim().max(300).default(""),
  showOther: z.boolean().default(false),
  otherContact: z.string().trim().max(150).default(""),
});

export async function PUT(req: Request) {
  const current = await getCurrentUser();
  if (!current) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = ContactPrefSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid contact preferences." },
      { status: 400 }
    );
  }

  if (parsed.data.portfolioContactUrl) {
    try {
      const u = new URL(parsed.data.portfolioContactUrl);
      if (u.protocol !== "http:" && u.protocol !== "https:") {
        return NextResponse.json(
          { error: "Portfolio contact link must use http:// or https://." },
          { status: 400 }
        );
      }
    } catch {
      return NextResponse.json(
        { error: "Portfolio contact link must be a valid URL." },
        { status: 400 }
      );
    }
  }

  const contactPreference = await prisma.contactPreference.upsert({
    where: { userId: current.id },
    update: parsed.data,
    create: {
      userId: current.id,
      ...parsed.data,
    },
  });

  return NextResponse.json({ contactPreference });
}

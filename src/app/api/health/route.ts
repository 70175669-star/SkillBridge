import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isSmtpConfigured } from "@/lib/mailer";

export async function GET() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return NextResponse.json({
      ok: true,
      database: "connected",
      emailVerificationMode: isSmtpConfigured() ? "smtp" : "development",
      aiConfigured: {
        grok: Boolean(process.env.XAI_API_KEY?.trim() || process.env.GROK_API_KEY?.trim()),
        gemini: Boolean(
          process.env.GEMINI_API_KEY?.trim() || process.env.GEMINI_API_KEY_2?.trim()
        ),
      },
    });
  } catch {
    return NextResponse.json({ ok: false, database: "error" }, { status: 500 });
  }
}

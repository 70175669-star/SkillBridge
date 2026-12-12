import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { validateUolEmail } from "@/lib/email-validation";
import { createUserSession, hashToken } from "@/lib/auth";

const VerifySchema = z.object({
  email: z.string().trim().email(),
  code: z.string().trim().regex(/^\d{6}$/, "Verification code must be 6 digits."),
});

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => null);
    const parsed = VerifySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid verification input." },
        { status: 400 }
      );
    }

    const emailCheck = validateUolEmail(parsed.data.email);
    if (!emailCheck.valid) {
      return NextResponse.json({ error: emailCheck.reason }, { status: 400 });
    }

    const user = await prisma.user.findUnique({
      where: { email: emailCheck.normalizedEmail },
    });
    if (!user) {
      return NextResponse.json({ error: "Account not found." }, { status: 404 });
    }

    if (user.emailVerifiedAt) {
      await createUserSession(user.id);
      return NextResponse.json({
        message: "Email already verified. Signed in.",
        onboardingCompleted: user.onboardingCompleted,
      });
    }

    const codeHash = hashToken(parsed.data.code);
    const matchingCode = await prisma.verificationCode.findFirst({
      where: {
        userId: user.id,
        codeHash,
        consumedAt: null,
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: "desc" },
    });

    if (!matchingCode) {
      return NextResponse.json(
        { error: "Invalid or expired verification code." },
        { status: 400 }
      );
    }

    await prisma.$transaction([
      prisma.verificationCode.update({
        where: { id: matchingCode.id },
        data: { consumedAt: new Date() },
      }),
      prisma.user.update({
        where: { id: user.id },
        data: { emailVerifiedAt: new Date() },
      }),
    ]);

    await createUserSession(user.id);

    return NextResponse.json({
      message: "University email verified successfully.",
      onboardingCompleted: user.onboardingCompleted,
    });
  } catch (err) {
    console.error("Verify error:", err);
    return NextResponse.json(
      { error: "Verification failed. Please try again." },
      { status: 500 }
    );
  }
}

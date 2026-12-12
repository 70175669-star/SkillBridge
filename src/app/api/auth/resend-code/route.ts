import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { validateUolEmail } from "@/lib/email-validation";
import { generateVerificationCode, hashToken } from "@/lib/auth";
import { sendVerificationEmail } from "@/lib/mailer";

const ResendSchema = z.object({
  email: z.string().trim().email(),
});

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => null);
    const parsed = ResendSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Valid email is required." }, { status: 400 });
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
      return NextResponse.json(
        { error: "This account is already verified." },
        { status: 400 }
      );
    }

    const code = generateVerificationCode();
    await prisma.verificationCode.create({
      data: {
        userId: user.id,
        codeHash: hashToken(code),
        expiresAt: new Date(Date.now() + 15 * 60 * 1000),
      },
    });

    const mailRes = await sendVerificationEmail(user.email, user.fullName, code);

    return NextResponse.json({
      message: mailRes.message,
      deliveryMode: mailRes.deliveryMode,
      devVerificationCode: mailRes.devCode,
    });
  } catch (err) {
    console.error("Resend code error:", err);
    return NextResponse.json(
      { error: "Unable to resend verification code." },
      { status: 500 }
    );
  }
}

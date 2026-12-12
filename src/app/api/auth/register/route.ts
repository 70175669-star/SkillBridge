import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { validateUolEmail } from "@/lib/email-validation";
import { generateVerificationCode, hashPassword, hashToken } from "@/lib/auth";
import { sendVerificationEmail } from "@/lib/mailer";

const RegisterSchema = z.object({
  fullName: z.string().trim().min(2, "Full name must be at least 2 characters.").max(100),
  email: z.string().trim().email("Enter a valid email address."),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters.")
    .max(100),
  department: z.string().trim().min(2, "Department is required.").max(100),
  designation: z.enum(["STUDENT", "FACULTY"]).default("STUDENT"),
});

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => null);
    const parsed = RegisterSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid registration details." },
        { status: 400 }
      );
    }

    const emailCheck = validateUolEmail(parsed.data.email);
    if (!emailCheck.valid) {
      return NextResponse.json(
        { error: emailCheck.reason || "Invalid University of Lahore email." },
        { status: 400 }
      );
    }

    const existing = await prisma.user.findUnique({
      where: { email: emailCheck.normalizedEmail },
    });
    if (existing) {
      if (!existing.emailVerifiedAt) {
        const freshCode = generateVerificationCode();
        await prisma.verificationCode.create({
          data: {
            userId: existing.id,
            codeHash: hashToken(freshCode),
            expiresAt: new Date(Date.now() + 15 * 60 * 1000),
          },
        });
        const mailRes = await sendVerificationEmail(
          existing.email,
          existing.fullName,
          freshCode
        );
        return NextResponse.json(
          {
            message:
              "This UOL account is pending verification. A fresh verification code has been prepared.",
            needsVerification: true,
            email: existing.email,
            deliveryMode: mailRes.deliveryMode,
            devVerificationCode: mailRes.devCode,
          },
          { status: 200 }
        );
      }
      return NextResponse.json(
        { error: "An account with this University of Lahore email already exists." },
        { status: 409 }
      );
    }

    const passwordHash = hashPassword(parsed.data.password);
    const user = await prisma.user.create({
      data: {
        email: emailCheck.normalizedEmail,
        passwordHash,
        fullName: parsed.data.fullName,
        department: parsed.data.department,
        designation: parsed.data.designation,
        availability: {
          create: {
            status: "AVAILABLE",
            availableDaysJson: JSON.stringify(["Mon", "Tue", "Wed", "Thu", "Fri"]),
            timeSlots: "Flexible campus hours",
            responseTime: "Within 24 hours",
            preferredDuration: "1-2 weeks",
          },
        },
        contactPreference: {
          create: {
            preferredMethod: "EMAIL",
            showEmail: true,
            showPhone: false,
            showPortfolio: true,
          },
        },
      },
    });

    const code = generateVerificationCode();
    await prisma.verificationCode.create({
      data: {
        userId: user.id,
        codeHash: hashToken(code),
        expiresAt: new Date(Date.now() + 15 * 60 * 1000),
      },
    });

    const mailRes = await sendVerificationEmail(user.email, user.fullName, code);

    return NextResponse.json(
      {
        message: mailRes.message,
        email: user.email,
        deliveryMode: mailRes.deliveryMode,
        devVerificationCode: mailRes.devCode,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Register error:", err);
    return NextResponse.json(
      { error: "Failed to register account. Please try again." },
      { status: 500 }
    );
  }
}

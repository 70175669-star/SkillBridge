import nodemailer from "nodemailer";

export interface VerificationEmailResult {
  deliveryMode: "smtp" | "development";
  sent: boolean;
  message: string;
  devCode?: string;
}

export function isSmtpConfigured(): boolean {
  return Boolean(
    process.env.SMTP_HOST?.trim() &&
      process.env.SMTP_USER?.trim() &&
      process.env.SMTP_PASS?.trim()
  );
}

/**
 * Sends a verification code via SMTP when configured.
 * When SMTP is unavailable locally, explicitly uses Development Verification Mode
 * and never claims a real email was delivered.
 */
export async function sendVerificationEmail(
  recipientEmail: string,
  fullName: string,
  code: string
): Promise<VerificationEmailResult> {
  if (!isSmtpConfigured()) {
    console.info(
      `[SkillBridge Dev Verification Mode] Verification code for ${recipientEmail}: ${code}`
    );
    return {
      deliveryMode: "development",
      sent: false,
      devCode: code,
      message:
        "Development Verification Mode is active because SMTP is not configured. Use the displayed development code to verify your account.",
    };
  }

  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: Number(process.env.SMTP_PORT || 587) === 465,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

  await transporter.sendMail({
    from: process.env.SMTP_FROM || "SkillBridge <no-reply@uol.edu.pk>",
    to: recipientEmail,
    subject: "SkillBridge — Verify Your University of Lahore Email",
    text: `Hello ${fullName},\n\nYour SkillBridge verification code is: ${code}\nThis code expires in 15 minutes.\n\nIf you did not request this, you can ignore this message.`,
    html: `<div style="font-family:Inter,Arial,sans-serif;color:#202B33;max-width:520px;margin:0 auto;padding:24px;border:1px solid #DCE4E9;border-radius:8px;">
      <h2 style="color:#176B87;margin:0 0 12px;">SkillBridge Email Verification</h2>
      <p>Hello ${fullName},</p>
      <p>Use the verification code below to activate your University of Lahore SkillBridge account:</p>
      <p style="font-size:28px;font-weight:700;letter-spacing:4px;color:#176B87;margin:20px 0;">${code}</p>
      <p style="color:#667784;font-size:13px;">This code expires in 15 minutes.</p>
    </div>`,
  });

  return {
    deliveryMode: "smtp",
    sent: true,
    message: `A verification code was sent to ${recipientEmail}.`,
  };
}

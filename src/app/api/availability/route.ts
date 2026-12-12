import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { recalculateUserRankings } from "@/lib/ranking";

const AvailabilitySchema = z.object({
  status: z.enum(["AVAILABLE", "BUSY", "UNAVAILABLE"]),
  availableDays: z.array(z.string().trim().max(20)).max(7).default([]),
  timeSlots: z.string().trim().max(150).default(""),
  responseTime: z.string().trim().max(80).default("Within 24 hours"),
  preferredDuration: z.string().trim().max(80).default("1-2 weeks"),
  isVisible: z.boolean().default(true),
});

export async function PUT(req: Request) {
  const current = await getCurrentUser();
  if (!current) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = AvailabilitySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid availability data." },
      { status: 400 }
    );
  }

  const availability = await prisma.availability.upsert({
    where: { userId: current.id },
    update: {
      status: parsed.data.status,
      availableDaysJson: JSON.stringify(parsed.data.availableDays),
      timeSlots: parsed.data.timeSlots,
      responseTime: parsed.data.responseTime,
      preferredDuration: parsed.data.preferredDuration,
      isVisible: parsed.data.isVisible,
    },
    create: {
      userId: current.id,
      status: parsed.data.status,
      availableDaysJson: JSON.stringify(parsed.data.availableDays),
      timeSlots: parsed.data.timeSlots,
      responseTime: parsed.data.responseTime,
      preferredDuration: parsed.data.preferredDuration,
      isVisible: parsed.data.isVisible,
    },
  });

  const overallScore = await recalculateUserRankings(current.id);
  return NextResponse.json({ availability, overallScore });
}

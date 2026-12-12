import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { recalculateUserRankings } from "@/lib/ranking";

const FeedbackSchema = z.object({
  providerId: z.string().min(1),
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().min(5).max(800),
});

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const current = await getCurrentUser();
  if (!current) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = FeedbackSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid feedback." },
      { status: 400 }
    );
  }

  if (parsed.data.providerId === current.id) {
    return NextResponse.json(
      { error: "You cannot submit feedback for your own profile." },
      { status: 400 }
    );
  }

  const task = await prisma.task.findUnique({ where: { id } });
  if (!task || task.creatorId !== current.id) {
    return NextResponse.json(
      { error: "Only the task creator can leave feedback for this task." },
      { status: 403 }
    );
  }

  const feedback = await prisma.projectFeedback.create({
    data: {
      taskId: task.id,
      providerId: parsed.data.providerId,
      authorId: current.id,
      rating: parsed.data.rating,
      comment: parsed.data.comment,
    },
  });

  await recalculateUserRankings(parsed.data.providerId);

  await prisma.notification.create({
    data: {
      userId: parsed.data.providerId,
      type: "FEEDBACK",
      title: "New Project Feedback Received",
      message: `${current.fullName} rated your work ${parsed.data.rating}/5 on "${task.title}".`,
      linkUrl: `/profile/${parsed.data.providerId}`,
    },
  });

  return NextResponse.json({ feedback }, { status: 201 });
}

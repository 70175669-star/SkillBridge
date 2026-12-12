import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AppShell } from "@/components/layout/AppShell";
import { DashboardClient } from "@/components/dashboard/DashboardClient";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const current = await getCurrentUser();
  if (!current) {
    redirect("/login");
  }

  const [fullUser, otherUsers, tasks, notifications] = await Promise.all([
    prisma.user.findUnique({
      where: { id: current.id },
      include: {
        availability: true,
        userSkills: { include: { skill: true }, orderBy: { skillScore: "desc" } },
        portfolioLinks: { select: { id: true } },
        cvDocuments: { take: 1, orderBy: { uploadedAt: "desc" } },
        cvAssessments: { take: 1, orderBy: { createdAt: "desc" } },
      },
    }),
    prisma.user.findMany({
      where: {
        id: { not: current.id },
        emailVerifiedAt: { not: null },
        onboardingCompleted: true,
      },
      orderBy: { overallScore: "desc" },
      take: 3,
      include: {
        availability: true,
        userSkills: { include: { skill: true }, orderBy: { skillScore: "desc" } },
        portfolioLinks: { select: { id: true } },
        evidenceItems: { select: { category: true } },
        feedbackReceived: { select: { rating: true } },
      },
    }),
    prisma.task.findMany({
      orderBy: { createdAt: "desc" },
      take: 4,
      include: {
        creator: {
          select: { fullName: true, department: true, designation: true },
        },
        requiredSkills: { include: { skill: true } },
        _count: { select: { matchResults: true } },
      },
    }),
    prisma.notification.findMany({
      where: { userId: current.id },
      orderBy: { createdAt: "desc" },
      take: 10,
    }),
  ]);

  if (!fullUser) redirect("/login");

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return (
    <AppShell
      user={{
        id: fullUser.id,
        fullName: fullUser.fullName,
        email: fullUser.email,
        department: fullUser.department,
        designation: fullUser.designation,
        unreadNotifications: unreadCount,
      }}
    >
      <DashboardClient
        user={{
          id: fullUser.id,
          fullName: fullUser.fullName,
          department: fullUser.department,
          designation: fullUser.designation,
          bio: fullUser.bio,
          overallScore: fullUser.overallScore,
          availabilityStatus: fullUser.availability?.status || "AVAILABLE",
          userSkills: fullUser.userSkills,
          portfolioCount: fullUser.portfolioLinks.length,
          hasCv: fullUser.cvDocuments.length > 0,
          latestAssessmentSummary: fullUser.cvAssessments[0]?.overallSummary ?? null,
          latestAssessmentProvider: fullUser.cvAssessments[0]?.providerUsed ?? null,
        }}
        collaborators={otherUsers.map((u) => {
          const fbCount = u.feedbackReceived.length;
          return {
            id: u.id,
            fullName: u.fullName,
            department: u.department,
            designation: u.designation,
            bio: u.bio,
            overallScore: u.overallScore,
            availability: u.availability,
            userSkills: u.userSkills,
            portfolioCount: u.portfolioLinks.length,
            supportedEvidenceCount: u.evidenceItems.filter(
              (e) => e.category === "SUPPORTED"
            ).length,
            feedbackCount: fbCount,
            avgRating:
              fbCount > 0
                ? Number(
                    (
                      u.feedbackReceived.reduce((a, b) => a + b.rating, 0) / fbCount
                    ).toFixed(1)
                  )
                : null,
          };
        })}
        opportunities={tasks.map((t) => ({
          ...t,
          deadline: t.deadline.toISOString(),
        }))}
        initialNotifications={notifications.map((n) => ({
          ...n,
          createdAt: n.createdAt.toISOString(),
        }))}
      />
    </AppShell>
  );
}

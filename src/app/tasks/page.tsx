import Link from "next/link";
import { Plus } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AppShell } from "@/components/layout/AppShell";
import { EmptyState } from "@/components/ui/primitives";
import { TaskCard } from "@/components/ui/domain-cards";

export const dynamic = "force-dynamic";

export default async function TasksListPage() {
  const current = await getCurrentUser();
  const tasks = await prisma.task.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      creator: {
        select: { fullName: true, department: true, designation: true },
      },
      requiredSkills: { include: { skill: true } },
      _count: { select: { matchResults: true } },
    },
  });

  return (
    <AppShell
      user={
        current
          ? {
              id: current.id,
              fullName: current.fullName,
              email: current.email,
              department: current.department,
              designation: current.designation,
            }
          : null
      }
      showSidebar={Boolean(current)}
    >
      <div className="space-y-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-[28px] font-semibold text-[#202B33]">
              Project Opportunities & Tasks
            </h1>
            <p className="mt-1 text-[14px] text-[#667784]">
              Browse active University of Lahore tasks or post your own to get AI-matched
              providers.
            </p>
          </div>
          <Link
            href={current ? "/tasks/new" : "/login"}
            className="inline-flex items-center justify-center gap-2 rounded-md bg-[#176B87] px-4 py-2 text-[14px] font-medium text-white hover:bg-[#11566E]"
          >
            <Plus className="h-4 w-4" />
            Post a Task
          </Link>
        </div>

        {tasks.length === 0 ? (
          <EmptyState
            title="No tasks posted yet"
            description="Create a project or society task to automatically match with ranked UOL providers."
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {tasks.map((task) => (
              <TaskCard key={task.id} task={task} />
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}

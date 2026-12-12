"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  Briefcase,
  Compass,
  LayoutDashboard,
  LogOut,
  Menu,
  PlusSquare,
  Settings,
  UserCircle2,
  X,
} from "lucide-react";
import { getInitials } from "../ui/domain-cards";

export interface NavUser {
  id: string;
  fullName: string;
  email: string;
  department: string;
  designation: string;
  unreadNotifications?: number;
}

export function SkillBridgeLogo() {
  return (
    <Link href="/" className="inline-flex items-center gap-2.5">
      <svg
        width="30"
        height="30"
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <rect width="32" height="32" rx="7" fill="#176B87" />
        <path
          d="M7 21C9.5 14.5 13 11.5 16 11.5C19 11.5 22.5 14.5 25 21"
          stroke="#FFFFFF"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <circle cx="8" cy="21" r="2.2" fill="#D9EEF2" />
        <circle cx="16" cy="11.5" r="2.2" fill="#FFFFFF" />
        <circle cx="24" cy="21" r="2.2" fill="#D9EEF2" />
      </svg>
      <div className="leading-tight">
        <span className="block text-[16px] font-semibold tracking-tight text-[#202B33]">
          SkillBridge
        </span>
        <span className="block text-[10.5px] font-medium text-[#667784]">
          University of Lahore
        </span>
      </div>
    </Link>
  );
}

export function AppShell({
  user,
  children,
  showSidebar = true,
}: {
  user: NavUser | null;
  children: React.ReactNode;
  showSidebar?: boolean;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);

  async function handleSignOut() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  }

  const authLinks = user
    ? [
        { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
        { href: "/discover", label: "Discover Talent", icon: Compass },
        { href: "/tasks", label: "Find Opportunities", icon: Briefcase },
        { href: "/tasks/new", label: "Post a Task", icon: PlusSquare },
        { href: `/profile/${user.id}`, label: "My Profile", icon: UserCircle2 },
        { href: "/settings", label: "Settings", icon: Settings },
      ]
    : [];

  return (
    <div className="min-h-screen bg-[#F4F7F9] text-[#202B33]">
      <header className="sticky top-0 z-30 border-b border-[#DCE4E9] bg-white">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          <SkillBridgeLogo />

          {!user ? (
            <nav
              aria-label="Public navigation"
              className="hidden items-center gap-6 md:flex"
            >
              <Link
                href="/discover"
                className="text-[14px] font-medium text-[#202B33] hover:text-[#176B87]"
              >
                Explore Skills
              </Link>
              <Link
                href="/#how-it-works"
                className="text-[14px] font-medium text-[#202B33] hover:text-[#176B87]"
              >
                How It Works
              </Link>
              <Link
                href="/login"
                className="text-[14px] font-medium text-[#176B87] hover:text-[#11566E]"
              >
                Sign In
              </Link>
              <Link
                href="/register"
                className="rounded-md bg-[#176B87] px-4 py-2 text-[14px] font-medium text-white transition-colors hover:bg-[#11566E]"
              >
                Join SkillBridge
              </Link>
            </nav>
          ) : (
            <div className="hidden items-center gap-4 md:flex">
              <Link
                href="/dashboard#notifications"
                className="relative rounded-md border border-[#DCE4E9] p-2 text-[#527C96] hover:border-[#527C96] hover:text-[#176B87]"
                aria-label="Notifications"
              >
                <Bell className="h-4 w-4" />
                {(user.unreadNotifications ?? 0) > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#176B87] px-1 text-[10px] font-semibold text-white">
                    {user.unreadNotifications}
                  </span>
                )}
              </Link>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => setAccountOpen((o) => !o)}
                  aria-expanded={accountOpen}
                  className="inline-flex items-center gap-2.5 rounded-md border border-[#DCE4E9] bg-white px-2.5 py-1.5 text-left hover:border-[#527C96]"
                >
                  <span className="flex h-7 w-7 items-center justify-center rounded bg-[#D9EEF2] text-[12px] font-semibold text-[#176B87]">
                    {getInitials(user.fullName)}
                  </span>
                  <span className="text-[13px] font-medium text-[#202B33]">
                    {user.fullName}
                  </span>
                </button>
                {accountOpen && (
                  <div className="absolute right-0 mt-2 w-56 rounded-lg border border-[#DCE4E9] bg-white py-1.5 shadow-md">
                    <div className="border-b border-[#DCE4E9] px-3.5 py-2">
                      <p className="text-[13px] font-semibold text-[#202B33]">
                        {user.fullName}
                      </p>
                      <p className="truncate text-[12px] text-[#667784]">{user.email}</p>
                    </div>
                    <Link
                      href={`/profile/${user.id}`}
                      onClick={() => setAccountOpen(false)}
                      className="block px-3.5 py-2 text-[13px] text-[#202B33] hover:bg-[#F4F7F9]"
                    >
                      My Profile
                    </Link>
                    <Link
                      href="/settings"
                      onClick={() => setAccountOpen(false)}
                      className="block px-3.5 py-2 text-[13px] text-[#202B33] hover:bg-[#F4F7F9]"
                    >
                      Profile & Settings
                    </Link>
                    <button
                      type="button"
                      onClick={handleSignOut}
                      className="flex w-full items-center gap-2 px-3.5 py-2 text-left text-[13px] text-[#C44D4D] hover:bg-[#FDF4F4]"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      Sign out
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            aria-label="Toggle navigation menu"
            className="rounded-md border border-[#DCE4E9] p-2 text-[#202B33] md:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {mobileOpen && (
          <div className="border-t border-[#DCE4E9] bg-white px-4 py-3 md:hidden">
            {!user ? (
              <div className="flex flex-col gap-2">
                <Link
                  href="/discover"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-md px-3 py-2 text-[14px] font-medium text-[#202B33] hover:bg-[#F4F7F9]"
                >
                  Explore Skills
                </Link>
                <Link
                  href="/#how-it-works"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-md px-3 py-2 text-[14px] font-medium text-[#202B33] hover:bg-[#F4F7F9]"
                >
                  How It Works
                </Link>
                <Link
                  href="/login"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-md px-3 py-2 text-[14px] font-medium text-[#176B87] hover:bg-[#F4F7F9]"
                >
                  Sign In
                </Link>
                <Link
                  href="/register"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-md bg-[#176B87] px-3 py-2 text-center text-[14px] font-medium text-white"
                >
                  Join SkillBridge
                </Link>
              </div>
            ) : (
              <div className="flex flex-col gap-1">
                {authLinks.map((item) => {
                  const Icon = item.icon;
                  const active = pathname === item.href;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className={`flex items-center gap-2.5 rounded-md px-3 py-2 text-[14px] font-medium ${
                        active
                          ? "bg-[#D9EEF2] text-[#176B87]"
                          : "text-[#202B33] hover:bg-[#F4F7F9]"
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                      {item.label}
                    </Link>
                  );
                })}
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="mt-1 flex items-center gap-2.5 rounded-md px-3 py-2 text-left text-[14px] font-medium text-[#C44D4D] hover:bg-[#FDF4F4]"
                >
                  <LogOut className="h-4 w-4" />
                  Sign out
                </button>
              </div>
            )}
          </div>
        )}
      </header>

      {user && showSidebar ? (
        <div className="mx-auto flex max-w-7xl gap-6 px-4 py-6 sm:px-6">
          <aside className="hidden w-56 shrink-0 md:block">
            <nav
              aria-label="Workspace navigation"
              className="sticky top-20 space-y-1 rounded-lg border border-[#DCE4E9] bg-white p-2.5 shadow-sm"
            >
              {authLinks.map((item) => {
                const Icon = item.icon;
                const active =
                  pathname === item.href ||
                  (item.href !== "/dashboard" &&
                    item.href !== "/tasks" &&
                    pathname.startsWith(item.href));
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center gap-2.5 rounded-md px-3 py-2 text-[13.5px] font-medium transition-colors ${
                      active
                        ? "bg-[#D9EEF2] text-[#176B87]"
                        : "text-[#202B33] hover:bg-[#F4F7F9] hover:text-[#176B87]"
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </aside>
          <main className="min-w-0 flex-1">{children}</main>
        </div>
      ) : (
        <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">{children}</main>
      )}

      <footer className="mt-12 border-t border-[#DCE4E9] bg-white">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-2 px-4 py-5 text-[12.5px] text-[#667784] sm:flex-row sm:items-center sm:px-6">
          <span>
            <strong className="font-semibold text-[#202B33]">SkillBridge</strong> — Where
            Skills Meet Opportunities (University of Lahore)
          </span>
          <span>Explainable AI Assessment · Consent-Controlled Contact</span>
        </div>
      </footer>
    </div>
  );
}

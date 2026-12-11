"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  Camera,
  CheckSquare,
  FileText,
  GitCompare,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  Stethoscope,
  UserRound,
  Users,
  X,
} from "lucide-react";
import { isReviewerRole, useAuth } from "@/lib/auth-context";
import { DEMO_BANNER_LABEL } from "@/lib/demo-fixtures";
import type { UserRole } from "@/lib/types";

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  roles?: UserRole[];
}

const NAV_GROUPS: { group: string; items: NavItem[] }[] = [
  {
    group: "Care workflow",
    items: [
      { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
      {
        href: "/patients",
        label: "Patients",
        icon: Users,
        roles: ["reviewer", "admin"],
      },
      {
        href: "/assessment",
        label: "New observation",
        icon: Camera,
        roles: ["patient"],
      },
      {
        href: "/review",
        label: "Result review",
        icon: CheckSquare,
        roles: ["reviewer", "admin"],
      },
      { href: "/follow-up", label: "Follow-up", icon: GitCompare },
    ],
  },
  {
    group: "Insights",
    items: [
      {
        href: "/analytics",
        label: "Analytics",
        icon: Activity,
        roles: ["reviewer", "admin"],
      },
      { href: "/reports", label: "Reports", icon: FileText },
    ],
  },
  {
    group: "System",
    items: [{ href: "/settings", label: "Settings", icon: Settings }],
  },
];

export function BandageMark({ size = 28 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect
        x="4"
        y="12"
        width="28"
        height="12"
        rx="6"
        transform="rotate(-38 18 18)"
        fill="#D9A796"
        stroke="#30241F"
        strokeWidth="1.2"
      />
      <rect
        x="4"
        y="12"
        width="28"
        height="12"
        rx="6"
        transform="rotate(38 18 18)"
        fill="#B85E46"
        stroke="#30241F"
        strokeWidth="1.2"
      />
      <rect
        x="13"
        y="13"
        width="10"
        height="10"
        rx="2"
        transform="rotate(38 18 18)"
        fill="#F6F2E9"
      />
      <circle cx="16.2" cy="16.2" r="0.9" fill="#B85E46" />
      <circle cx="19.8" cy="16.2" r="0.9" fill="#B85E46" />
      <circle cx="16.2" cy="19.8" r="0.9" fill="#B85E46" />
      <circle cx="19.8" cy="19.8" r="0.9" fill="#B85E46" />
    </svg>
  );
}

export function SideNav({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}: {
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, isDemoMode, signOut } = useAuth();
  const activeRole: UserRole = user?.role ?? "patient";

  const handleSignOut = async () => {
    await signOut();
    onCloseMobile();
    router.push("/login");
  };

  const renderContent = (isCompact: boolean) => (
    <div className="flex h-full flex-col border-r border-[#DFD5C5] bg-[#FFFFFF]">
      {/* Dedicated non-overlapping Brand + Toggle header */}
      <div
        className={`flex border-b border-[#DFD5C5] ${
          isCompact
            ? "flex-col items-center gap-2 py-3 px-2"
            : "h-16 items-center justify-between gap-2 px-3.5"
        }`}
      >
        <Link
          href="/"
          className="flex min-w-0 items-center gap-2.5 rounded-[10px] py-1"
          title="Return to WoundTrack Edge landing page"
        >
          <BandageMark size={28} />
          {!isCompact && (
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-[#30241F]">
                WoundTrack Edge
              </p>
              <p className="truncate text-xs text-[#6B5B53]">
                Clinical field journal
              </p>
            </div>
          )}
        </Link>

        {!mobileOpen ? (
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={isCompact ? "Expand sidebar" : "Collapse sidebar"}
            title={isCompact ? "Expand sidebar" : "Collapse sidebar"}
            className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border border-[#DFD5C5] bg-[#FAF7F2] text-[#6B5B53] hover:bg-[#EFE7DA] hover:text-[#30241F] xl:inline-flex"
          >
            {isCompact ? <PanelLeftOpen size={17} /> : <PanelLeftClose size={17} />}
          </button>
        ) : (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] text-[#6B5B53] hover:bg-[#EFE7DA] md:hidden"
          >
            <X size={20} />
          </button>
        )}
      </div>

      {/* Authenticated Session Status (no fake role switcher) */}
      {!isCompact && (
        <div className="border-b border-[#DFD5C5] bg-[#FAF7F2] px-3.5 py-3">
          {user ? (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#DFD5C5] bg-[#FFFFFF] px-2.5 py-0.5 text-[11px] font-semibold text-[#30241F]">
                  {isReviewerRole(user.role) ? (
                    <Stethoscope size={12} aria-hidden="true" />
                  ) : (
                    <UserRound size={12} aria-hidden="true" />
                  )}
                  <span className="capitalize">{user.role}</span>
                </span>
                {isDemoMode && (
                  <span className="rounded-full bg-[#FDF3E7] px-2 py-0.5 text-[10px] font-bold uppercase text-[#A66B16]">
                    Demo
                  </span>
                )}
              </div>
              <p className="truncate text-xs font-medium text-[#30241F]">
                {user.display_name || user.email}
              </p>
              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#934632] hover:underline"
              >
                <LogOut size={12} aria-hidden="true" />
                <span>{isDemoMode ? "Exit demo mode" : "Sign out"}</span>
              </button>
            </div>
          ) : (
            <Link
              href="/login"
              onClick={onCloseMobile}
              className="inline-flex min-h-[38px] w-full items-center justify-center gap-2 rounded-[10px] bg-[#B85E46] px-3 text-xs font-semibold text-white hover:bg-[#934632]"
            >
              <LogIn size={14} aria-hidden="true" />
              <span>Sign in to workspace</span>
            </Link>
          )}
        </div>
      )}

      {/* Grouped navigation */}
      <nav
        aria-label="Workspace navigation"
        className="flex-1 space-y-5 overflow-y-auto px-3 py-4"
      >
        {NAV_GROUPS.map((group) => {
          const visibleItems = group.items.filter(
            (item) => !item.roles || item.roles.includes(activeRole)
          );
          if (visibleItems.length === 0) return null;
          return (
            <div key={group.group}>
              {!isCompact && (
                <p className="mb-1.5 px-3 text-xs font-semibold uppercase tracking-wider text-[#6B5B53]">
                  {group.group}
                </p>
              )}
              <ul className="space-y-1">
                {visibleItems.map((item) => {
                  const Icon = item.icon;
                  const active =
                    pathname === item.href ||
                    (item.href !== "/" && pathname.startsWith(item.href + "/"));
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        onClick={onCloseMobile}
                        title={isCompact ? item.label : undefined}
                        aria-current={active ? "page" : undefined}
                        className={`flex min-h-[44px] items-center gap-3 rounded-[10px] px-3 text-sm font-medium transition-ui ${
                          isCompact ? "justify-center px-0" : ""
                        } ${
                          active
                            ? "border-l-[3px] border-[#B85E46] bg-[#EFE7DA] font-semibold text-[#30241F]"
                            : "text-[#6B5B53] hover:bg-[#FAF7F2] hover:text-[#30241F]"
                        }`}
                      >
                        <Icon
                          size={18}
                          className={
                            active ? "text-[#B85E46]" : "text-[#6B5B53]"
                          }
                        />
                        {!isCompact && (
                          <span className="truncate">{item.label}</span>
                        )}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </nav>

      {/* Footer link back to Landing Page */}
      <div className="border-t border-[#DFD5C5] p-3">
        <Link
          href="/"
          onClick={onCloseMobile}
          title={isCompact ? "Landing page" : undefined}
          className={`flex min-h-[40px] items-center gap-2 rounded-[10px] px-3 text-xs font-medium text-[#6B5B53] hover:bg-[#FAF7F2] hover:text-[#30241F] ${
            isCompact ? "justify-center px-0" : ""
          }`}
        >
          <ArrowLeft size={15} aria-hidden="true" />
          {!isCompact && <span>Public overview</span>}
        </Link>
      </div>
    </div>
  );

  return (
    <>
      <aside
        className={`hidden shrink-0 transition-all duration-200 md:block ${
          collapsed ? "w-[76px]" : "w-[260px]"
        }`}
      >
        <div className="sticky top-0 h-screen">
          {renderContent(collapsed)}
        </div>
      </aside>

      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 flex md:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation"
        >
          <div
            className="fixed inset-0 bg-[#30241F]/40"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full w-[260px]">
            {renderContent(false)}
          </div>
        </div>
      )}
    </>
  );
}

export function AppShell({
  title,
  context,
  action,
  children,
}: {
  title: string;
  context?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { isDemoMode } = useAuth();

  return (
    <div className="flex min-h-screen bg-[#F6F2E9] text-[#30241F]">
      <SideNav
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed((c) => !c)}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        {isDemoMode && (
          <div
            role="status"
            className="flex items-center justify-center gap-2 border-b border-[#F0D5AF] bg-[#FDF3E7] px-4 py-1.5 text-xs font-semibold text-[#A66B16]"
          >
            <AlertTriangle size={14} aria-hidden="true" />
            <span>{DEMO_BANNER_LABEL}</span>
          </div>
        )}

        <header className="sticky top-0 z-20 border-b border-[#DFD5C5] bg-[#F6F2E9]/95 backdrop-blur-sm">
          <div className="mx-auto flex min-h-16 max-w-[1320px] items-center justify-between gap-3 px-4 md:px-6">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                aria-label="Open navigation menu"
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] border border-[#DFD5C5] bg-[#FFFFFF] text-[#30241F] md:hidden"
              >
                <Menu size={20} />
              </button>
              <div className="min-w-0">
                <h1 className="font-editorial truncate text-lg font-bold text-[#30241F] md:text-xl">
                  {title}
                </h1>
                {context && (
                  <p className="truncate text-xs text-[#6B5B53]">{context}</p>
                )}
              </div>
            </div>
            {action && <div className="shrink-0">{action}</div>}
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1320px] flex-1 px-4 py-6 md:px-6">
          {children}
        </main>
      </div>
    </div>
  );
}

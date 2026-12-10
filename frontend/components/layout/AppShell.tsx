"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  ArrowLeft,
  Camera,
  CheckSquare,
  FileText,
  GitCompare,
  LayoutDashboard,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  Stethoscope,
  UserRound,
  Users,
  X,
} from "lucide-react";
import { useWorkspaceRole, type WorkspaceRole } from "@/lib/role-context";

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  roles?: WorkspaceRole[];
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
        roles: ["doctor"],
      },
      { href: "/assessment", label: "New assessment", icon: Camera },
      {
        href: "/review",
        label: "Result review",
        icon: CheckSquare,
        roles: ["doctor"],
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
        roles: ["doctor"],
      },
      { href: "/reports", label: "Reports", icon: FileText },
    ],
  },
  {
    group: "System",
    items: [{ href: "/settings", label: "Settings", icon: Settings }],
  },
];

/**
 * Cohesive Two-Crossing-Bandages brand mark.
 * Legible at 16px favicon, 28px sidebar, and monochrome print.
 */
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
  const { role, setRole } = useWorkspaceRole();

  const renderContent = (isCompact: boolean) => (
    <div className="flex h-full flex-col border-r border-[#DFD5C5] bg-[#FFFFFF]">
      {/* Brand header */}
      <div className="flex h-16 items-center justify-between border-b border-[#DFD5C5] px-3.5">
        <Link
          href="/"
          className="flex min-w-0 items-center gap-2.5 rounded-[10px] py-1 pr-1"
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

        {!mobileOpen && (
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={isCompact ? "Expand sidebar" : "Collapse sidebar"}
            title={isCompact ? "Expand sidebar" : "Collapse sidebar"}
            className="hidden min-h-[40px] min-w-[40px] items-center justify-center rounded-[10px] text-[#6B5B53] hover:bg-[#EFE7DA] hover:text-[#30241F] xl:inline-flex"
          >
            {isCompact ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
          </button>
        )}

        {mobileOpen && (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation"
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[10px] text-[#6B5B53] hover:bg-[#EFE7DA] md:hidden"
          >
            <X size={20} />
          </button>
        )}
      </div>

      {/* Demo Role Switcher */}
      {!isCompact && (
        <div className="border-b border-[#DFD5C5] bg-[#FAF7F2] px-3 py-3">
          <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#6B5B53]">
            Demo workspace role
          </p>
          <div className="grid grid-cols-2 gap-1 rounded-[10px] border border-[#DFD5C5] bg-[#EFE7DA] p-1">
            <button
              type="button"
              onClick={() => setRole("doctor")}
              aria-pressed={role === "doctor"}
              className={`inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-[8px] px-2 text-xs font-semibold transition-ui ${
                role === "doctor"
                  ? "bg-[#FFFFFF] text-[#30241F] shadow-sm"
                  : "text-[#6B5B53] hover:text-[#30241F]"
              }`}
            >
              <Stethoscope size={13} />
              <span>Reviewer</span>
            </button>
            <button
              type="button"
              onClick={() => setRole("patient")}
              aria-pressed={role === "patient"}
              className={`inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-[8px] px-2 text-xs font-semibold transition-ui ${
                role === "patient"
                  ? "bg-[#FFFFFF] text-[#30241F] shadow-sm"
                  : "text-[#6B5B53] hover:text-[#30241F]"
              }`}
            >
              <UserRound size={13} />
              <span>Patient</span>
            </button>
          </div>
        </div>
      )}

      {/* Grouped navigation */}
      <nav
        aria-label="Workspace navigation"
        className="flex-1 space-y-5 overflow-y-auto px-3 py-4"
      >
        {NAV_GROUPS.map((group) => {
          const visibleItems = group.items.filter(
            (item) => !item.roles || item.roles.includes(role)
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
                        className={`relative flex min-h-[44px] items-center gap-3 rounded-[10px] px-3 text-sm font-medium transition-ui ${
                          active
                            ? "bg-[#F5E6E1] font-semibold text-[#30241F]"
                            : "text-[#6B5B53] hover:bg-[#F6F2E9] hover:text-[#30241F]"
                        } ${isCompact ? "justify-center px-0" : ""}`}
                      >
                        {active && (
                          <span
                            aria-hidden="true"
                            className="absolute bottom-1.5 left-0 top-1.5 w-1 rounded-r bg-[#B85E46]"
                          />
                        )}
                        <Icon
                          size={20}
                          className={
                            active ? "text-[#B85E46]" : "text-[#6B5B53]"
                          }
                        />
                        {!isCompact && <span>{item.label}</span>}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </nav>

      {/* Back to landing + profile */}
      <div className="space-y-2 border-t border-[#DFD5C5] p-3">
        <Link
          href="/"
          onClick={onCloseMobile}
          title={isCompact ? "Back to public landing page" : undefined}
          className={`flex min-h-[40px] items-center gap-2 rounded-[10px] border border-[#DFD5C5] bg-[#F6F2E9] px-3 text-xs font-semibold text-[#30241F] hover:bg-[#EFE7DA] ${
            isCompact ? "justify-center px-0" : ""
          }`}
        >
          <ArrowLeft size={14} />
          {!isCompact && <span>Public landing page</span>}
        </Link>

        <div
          className={`flex items-center gap-3 rounded-[10px] bg-[#FAF7F2] p-2.5 ${
            isCompact ? "justify-center" : ""
          }`}
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#F5E6E1] text-xs font-bold text-[#934632]">
            {role === "doctor" ? "DR" : "PT"}
          </div>
          {!isCompact && (
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-[#30241F]">
                {role === "doctor" ? "Clinical Reviewer" : "Research Subject"}
              </p>
              <p className="truncate text-xs text-[#6B5B53]">
                {role === "doctor" ? "Demo reviewer mode" : "Demo patient mode"}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside
        className={`fixed inset-y-0 left-0 z-30 hidden transition-all duration-200 xl:block ${
          collapsed ? "w-[76px]" : "w-[272px]"
        }`}
      >
        {renderContent(collapsed)}
      </aside>

      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[76px] md:block xl:hidden">
        {renderContent(true)}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div
            className="fixed inset-0 bg-[#30241F]/40"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-[272px] max-w-[85vw]">
            {renderContent(false)}
          </aside>
        </div>
      )}
    </>
  );
}

export function PageHeader({
  title,
  context,
  action,
  onOpenMobileMenu,
}: {
  title: string;
  context?: string;
  action?: React.ReactNode;
  onOpenMobileMenu: () => void;
}) {
  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-[#DFD5C5] bg-[#FFFFFF]/95 px-4 md:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[10px] border border-[#DFD5C5] text-[#30241F] hover:bg-[#EFE7DA] md:hidden"
        >
          <Menu size={20} />
        </button>
        <div className="min-w-0">
          <div className="flex items-center gap-2.5">
            <h1 className="truncate text-lg font-bold text-[#30241F] md:text-xl">
              {title}
            </h1>
            <span className="hidden rounded-full border border-[#DFD5C5] bg-[#F6F2E9] px-2.5 py-0.5 text-xs font-medium text-[#6B5B53] sm:inline-flex">
              Research prototype
            </span>
          </div>
          {context && (
            <p className="truncate text-xs text-[#6B5B53]">{context}</p>
          )}
        </div>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </header>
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
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  return (
    <div className="min-h-screen bg-linen text-[#30241F]">
      <SideNav
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed((c) => !c)}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />
      <div
        className={`transition-all duration-200 md:pl-[76px] ${
          collapsed ? "xl:pl-[76px]" : "xl:pl-[272px]"
        }`}
      >
        <PageHeader
          title={title}
          context={context}
          action={action}
          onOpenMobileMenu={() => setMobileOpen(true)}
        />
        <main className="mx-auto max-w-[1360px] px-4 py-6 pb-24 md:px-6 md:pb-8">
          {children}
        </main>
      </div>

      <nav
        aria-label="Mobile quick navigation"
        className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-around border-t border-[#DFD5C5] bg-[#FFFFFF] px-2 py-1 md:hidden"
      >
        {[
          { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
          { href: "/patients", label: "Patients", icon: Users },
          { href: "/assessment", label: "Assess", icon: Camera },
          { href: "/follow-up", label: "Compare", icon: GitCompare },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className="flex min-h-[44px] min-w-[44px] flex-col items-center justify-center gap-0.5 rounded-[10px] px-2 text-xs font-medium text-[#6B5B53] hover:text-[#B85E46]"
            >
              <Icon size={18} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}

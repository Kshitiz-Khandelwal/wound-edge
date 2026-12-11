"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  BookOpen,
  Compass,
  Home,
  Layers,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Stethoscope,
  UserRound,
  X,
} from "lucide-react";

const NAV_ITEMS = [
  { id: "home", label: "Home", icon: Home },
  { id: "our-story", label: "Our Story", icon: BookOpen },
  { id: "how-it-works", label: "How It Works", icon: Layers },
  { id: "healing-journey", label: "Healing Journey", icon: Activity },
  { id: "platform", label: "Platform", icon: Compass },
];

export function CinematicSidebar() {
  const [visible, setVisible] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeId, setActiveId] = useState("our-story");

  useEffect(() => {
    const onScroll = () => {
      const storyEl = document.getElementById("our-story");
      if (storyEl) {
        const top = storyEl.getBoundingClientRect().top;
        setVisible(top <= window.innerHeight * 0.55);
      }

      const mid = window.innerHeight * 0.45;
      for (let i = NAV_ITEMS.length - 1; i >= 0; i--) {
        const sec = document.getElementById(NAV_ITEMS[i].id);
        if (sec && sec.getBoundingClientRect().top <= mid) {
          setActiveId(NAV_ITEMS[i].id);
          break;
        }
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  if (!visible) return null;

  return (
    <>
      {/* Desktop Sticky Emerging Sidebar (appears from Scene 2 onward) */}
      <aside
        aria-label="Story navigation"
        className={`fixed left-0 top-0 z-40 hidden h-screen flex-col justify-between border-r border-[#E7E7E5] bg-[#FFFFFF]/95 backdrop-blur-md transition-all duration-300 md:flex ${
          collapsed ? "w-[64px]" : "w-[210px]"
        }`}
      >
        {/* Thin vertical red thread line at left edge */}
        <div
          aria-hidden="true"
          className="absolute left-0 top-0 h-full w-[2px] bg-[#B51225]"
        />

        <div>
          <div className="flex h-16 items-center justify-between border-b border-[#E7E7E5] px-3.5">
            {!collapsed && (
              <a
                href="#home"
                className="text-xs font-bold uppercase tracking-[0.16em] text-[#080808]"
              >
                WoundTrack
              </a>
            )}
            <button
              type="button"
              onClick={() => setCollapsed((c) => !c)}
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              className="inline-flex h-8 w-8 items-center justify-center rounded text-[#222222] hover:bg-[#F5F5F3]"
            >
              {collapsed ? (
                <PanelLeftOpen size={16} />
              ) : (
                <PanelLeftClose size={16} />
              )}
            </button>
          </div>

          <nav className="space-y-1 p-2.5">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeId === item.id;
              return (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  title={collapsed ? item.label : undefined}
                  className={`flex min-h-[38px] items-center gap-2.5 rounded px-2.5 text-xs font-medium transition-colors ${
                    collapsed ? "justify-center px-0" : ""
                  } ${
                    active
                      ? "bg-[#F5F5F3] font-semibold text-[#080808]"
                      : "text-[#8A8A8A] hover:text-[#080808]"
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                      active ? "bg-[#B51225]" : "bg-transparent"
                    }`}
                  />
                  <Icon size={15} className="shrink-0" />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </a>
              );
            })}
          </nav>
        </div>

        <div className="space-y-1 border-t border-[#E7E7E5] p-2.5">
          <Link
            href="/login"
            title={collapsed ? "For Patients" : undefined}
            className={`flex min-h-[36px] items-center gap-2.5 rounded px-2.5 text-xs font-medium text-[#222222] hover:bg-[#F5F5F3] ${
              collapsed ? "justify-center px-0" : ""
            }`}
          >
            <UserRound size={14} className="shrink-0 text-[#B51225]" />
            {!collapsed && <span>For Patients</span>}
          </Link>
          <Link
            href="/dashboard"
            title={collapsed ? "For Clinicians" : undefined}
            className={`flex min-h-[36px] items-center gap-2.5 rounded px-2.5 text-xs font-medium text-[#222222] hover:bg-[#F5F5F3] ${
              collapsed ? "justify-center px-0" : ""
            }`}
          >
            <Stethoscope size={14} className="shrink-0 text-[#222222]" />
            {!collapsed && <span>For Clinicians</span>}
          </Link>
        </div>
      </aside>

      {/* Mobile Compact Top Bar (never covers content) */}
      <div className="fixed left-0 top-0 z-40 flex h-12 w-full items-center justify-between border-b border-[#E7E7E5] bg-[#FFFFFF]/95 px-4 backdrop-blur-md md:hidden">
        <a
          href="#home"
          className="text-xs font-bold uppercase tracking-[0.16em] text-[#080808]"
        >
          WoundTrack Edge
        </a>
        <button
          type="button"
          onClick={() => setMobileOpen((o) => !o)}
          aria-label="Toggle navigation menu"
          className="inline-flex h-9 w-9 items-center justify-center rounded text-[#080808]"
        >
          {mobileOpen ? <X size={18} /> : <Menu size={18} />}
        </button>
      </div>

      {mobileOpen && (
        <div className="fixed inset-x-0 top-12 z-40 border-b border-[#E7E7E5] bg-[#FFFFFF] p-4 shadow-lg md:hidden">
          <nav className="space-y-2">
            {NAV_ITEMS.map((item) => (
              <a
                key={item.id}
                href={`#${item.id}`}
                onClick={() => setMobileOpen(false)}
                className="block py-1.5 text-xs font-semibold uppercase tracking-wider text-[#222222]"
              >
                {item.label}
              </a>
            ))}
            <div className="flex gap-3 border-t border-[#E7E7E5] pt-3">
              <Link
                href="/login"
                onClick={() => setMobileOpen(false)}
                className="text-xs font-semibold text-[#B51225]"
              >
                For Patients
              </Link>
              <Link
                href="/dashboard"
                onClick={() => setMobileOpen(false)}
                className="text-xs font-semibold text-[#080808]"
              >
                For Clinicians
              </Link>
            </div>
          </nav>
        </div>
      )}
    </>
  );
}

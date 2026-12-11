"use client";

import React, { useEffect, useRef } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { ArrowDown, ArrowRight } from "lucide-react";

const GlassShatterCanvas = dynamic(
  () =>
    import("@/components/3d/GlassShatterCanvas").then(
      (m) => m.GlassShatterCanvas
    ),
  {
    ssr: false,
    loading: () => (
      <div className="h-full w-full bg-[radial-gradient(circle_at_50%_45%,rgba(184,50,69,0.22),#350D18_70%)]" />
    ),
  }
);

export function CinematicHero() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const progressRef = useRef(0);

  useEffect(() => {
    const onScroll = () => {
      const el = sectionRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const total = el.offsetHeight - window.innerHeight;
      if (total <= 0) return;
      progressRef.current = Math.max(0, Math.min(1, -rect.top / total));
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <section
      id="chapter-01"
      ref={sectionRef}
      className="relative min-h-[210vh] bg-[#350D18] text-[#F6F0E6]"
    >
      <div className="sticky top-0 flex h-screen w-full items-center overflow-hidden bg-[radial-gradient(ellipse_at_60%_40%,rgba(88,21,37,0.85),#350D18_72%)]">
        {/* 3D WebGL Glass Shatter + Ribbon Stage */}
        <div className="absolute inset-0">
          <GlassShatterCanvas progressRef={progressRef} />
        </div>

        {/* Vignette for editorial legibility */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#350D18]/85 via-[#350D18]/35 to-transparent"
        />

        {/* Editorial Hero Typography */}
        <div className="relative z-10 mx-auto w-full max-w-[1280px] px-6 md:px-10">
          <div className="max-w-2xl space-y-6">
            <p className="inline-flex items-center gap-2 rounded-full border border-[#E7C9A0]/30 bg-[#581525]/60 px-3.5 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#E7C9A0] backdrop-blur-sm">
              <span>Chapter 01 · The Moment of Impact</span>
            </p>

            <h1 className="font-editorial text-5xl font-bold leading-[1.02] tracking-tight text-[#F6F0E6] sm:text-7xl">
              EVERY WOUND
              <br />
              <span className="text-[#E7C9A0]">HAS A STORY.</span>
            </h1>

            <p className="max-w-lg text-base font-medium tracking-wide text-[#F6F0E6]/85 sm:text-lg">
              Capture. Track. Understand. Heal.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <a
                href="#chapter-02"
                className="inline-flex min-h-[48px] items-center gap-2.5 rounded-full bg-[#B83245] px-6 text-sm font-semibold text-[#F6F0E6] shadow-lg shadow-[#350D18]/50 transition-all duration-200 hover:bg-[#B85E46]"
              >
                <span>Explore the Journey</span>
                <ArrowDown size={16} aria-hidden="true" />
              </a>
              <Link
                href="/dashboard"
                className="inline-flex min-h-[48px] items-center gap-2 rounded-full border border-[#E7C9A0]/40 bg-[#350D18]/50 px-5 text-sm font-semibold text-[#E7C9A0] backdrop-blur-sm transition-all duration-200 hover:border-[#E7C9A0] hover:bg-[#581525]/60"
              >
                <span>Open Workspace</span>
                <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

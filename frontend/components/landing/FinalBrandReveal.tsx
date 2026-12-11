"use client";

import React, { useEffect, useRef } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

const GlassReassembleCanvas = dynamic(
  () =>
    import("@/components/3d/GlassReassembleCanvas").then(
      (m) => m.GlassReassembleCanvas
    ),
  { ssr: false }
);

export function FinalBrandReveal() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const progressRef = useRef(0);

  useEffect(() => {
    const onScroll = () => {
      const el = sectionRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const total = el.offsetHeight + window.innerHeight;
      progressRef.current = Math.max(
        0,
        Math.min(1, (window.innerHeight - rect.top) / Math.max(1, total))
      );
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <section
      id="chapter-05"
      ref={sectionRef}
      className="relative border-t border-[#DFD5C5] bg-[#F6F0E6] py-24 text-[#30241F] md:py-32"
    >
      <div className="mx-auto max-w-[1000px] px-6 text-center md:px-10">
        <div className="mx-auto h-44 w-56">
          <GlassReassembleCanvas progressRef={progressRef} />
        </div>

        <p className="mt-4 text-[11px] font-semibold uppercase tracking-[0.22em] text-[#B85E46]">
          Chapter 05 · The Final Reveal
        </p>

        <h2 className="font-editorial mt-3 text-4xl font-bold tracking-tight text-[#30241F] sm:text-6xl">
          WOUNDTRACK EDGE
        </h2>

        <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-[#6B5B53] sm:text-lg">
          Every observation tells a story.
          <br />
          Every story deserves clarity.
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
          <Link
            href="/dashboard"
            className="inline-flex min-h-[48px] items-center gap-2 rounded-full bg-[#B85E46] px-7 text-sm font-semibold text-white shadow-md transition-colors hover:bg-[#934632]"
          >
            <span>Explore the Platform</span>
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
          <a
            href="#chapter-02"
            className="inline-flex min-h-[48px] items-center rounded-full border border-[#DFD5C5] bg-[#FFFFFF] px-6 text-sm font-semibold text-[#30241F] transition-colors hover:bg-[#EFE7DA]"
          >
            Discover How It Works
          </a>
        </div>
      </div>

      {/* Editorial Footer */}
      <footer className="mx-auto mt-24 max-w-[1280px] border-t border-[#DFD5C5] px-6 pt-8 text-xs text-[#6B5B53] md:px-10">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <p>
            <strong className="text-[#30241F]">WoundTrack Edge</strong> ·
            Research &amp; Engineering Prototype. Not a clinically validated
            medical device.
          </p>
          <div className="flex flex-wrap gap-5 font-semibold">
            <Link href="/login" className="hover:text-[#30241F]">
              Sign in
            </Link>
            <Link href="/register" className="hover:text-[#30241F]">
              Patient registration
            </Link>
            <Link href="/dashboard" className="hover:text-[#30241F]">
              Workspace
            </Link>
          </div>
        </div>
      </footer>
    </section>
  );
}

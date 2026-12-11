"use client";

import React, { useEffect, useRef } from "react";
import dynamic from "next/dynamic";
import { Activity, Camera, ScanLine } from "lucide-react";

const MedicalHandCanvas = dynamic(
  () =>
    import("@/components/3d/MedicalHandCanvas").then(
      (m) => m.MedicalHandCanvas
    ),
  {
    ssr: false,
    loading: () => (
      <div className="h-full w-full rounded-[16px] bg-[#581525]/35" />
    ),
  }
);

const CONCEPTS = [
  {
    icon: Camera,
    step: "01. Capture",
    detail:
      "Standardized RGB smartphone or webcam photography with optional 10 mm reference marker.",
  },
  {
    icon: ScanLine,
    step: "02. Analyse",
    detail:
      "Automated boundary tracing, pixel-area estimation, and calibration-verified scaling.",
  },
  {
    icon: Activity,
    step: "03. Track",
    detail:
      "Dated, same-wound longitudinal observations preserved for clinician review.",
  },
];

export function InjuryInsightScene() {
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
      id="chapter-02"
      ref={sectionRef}
      className="relative overflow-hidden border-t border-[#E7C9A0]/15 bg-gradient-to-b from-[#350D18] via-[#481120] to-[#581525] py-20 text-[#F6F0E6] md:py-28"
    >
      <div className="mx-auto grid max-w-[1280px] items-center gap-12 px-6 lg:grid-cols-12 md:px-10">
        {/* Left: 3D Hand & Optical Scan Canvas */}
        <div className="relative h-[420px] rounded-[20px] border border-[#E7C9A0]/20 bg-[#350D18]/60 p-4 shadow-2xl sm:h-[500px] lg:col-span-6">
          <MedicalHandCanvas progressRef={progressRef} />
          <div className="pointer-events-none absolute left-5 top-5 rounded-full border border-[#E7C9A0]/30 bg-[#350D18]/80 px-3 py-1 text-[11px] font-semibold tracking-wider text-[#E7C9A0]">
            Optical Boundary &amp; Calibration Target
          </div>
          <div className="pointer-events-none absolute bottom-5 right-5 rounded-[10px] border border-[#E7C9A0]/20 bg-[#350D18]/85 px-3 py-2 text-[11px] text-[#F6F0E6]/85 tabular-nums">
            Illustrative 3D scan · Not a live diagnosis
          </div>
        </div>

        {/* Right: Editorial Copy & 3 Concepts */}
        <div className="space-y-6 lg:col-span-6">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#E7C9A0]">
            Chapter 02 · From Injury to Insight
          </p>
          <h2 className="font-editorial text-4xl font-bold leading-[1.08] tracking-tight sm:text-5xl">
            FROM INJURY
            <br />
            <span className="text-[#E7C9A0]">TO INSIGHT.</span>
          </h2>
          <p className="max-w-xl text-base leading-relaxed text-[#F6F0E6]/80">
            One image becomes a clearer view of healing over time. Standardized
            capture turns a subjective glance into a structured, reviewable
            record.
          </p>

          <div className="space-y-3 pt-2">
            {CONCEPTS.map((c) => {
              const Icon = c.icon;
              return (
                <div
                  key={c.step}
                  className="flex items-start gap-4 rounded-[14px] border border-[#E7C9A0]/15 bg-[#350D18]/45 p-4 backdrop-blur-sm"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#E7C9A0]/30 bg-[#B83245]/25 text-[#E7C9A0]">
                    <Icon size={18} aria-hidden="true" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-[#F6F0E6]">
                      {c.step}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-[#F6F0E6]/75">
                      {c.detail}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

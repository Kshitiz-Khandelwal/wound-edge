"use client";

import React, { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";

const SkinCrossSectionCanvas = dynamic(
  () =>
    import("@/components/3d/SkinCrossSectionCanvas").then(
      (m) => m.SkinCrossSectionCanvas
    ),
  {
    ssr: false,
    loading: () => (
      <div className="h-full w-full rounded-[18px] bg-[#350D18]/60" />
    ),
  }
);

const STAGES = [
  {
    id: "01",
    title: "Injury",
    summary:
      "Initial epidermal disruption exposes underlying tissue boundaries.",
  },
  {
    id: "02",
    title: "Inflammation",
    summary:
      "Vascular response and cellular activity clear debris around the margin.",
  },
  {
    id: "03",
    title: "Tissue Repair",
    summary:
      "Granulation matrix bridges the dermal bed as surface area contracts.",
  },
  {
    id: "04",
    title: "Remodeling",
    summary:
      "Epidermal continuity is restored over the maturing dermal layer.",
  },
];

export function HealingJourneyScene() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const progressRef = useRef(0);
  const [activeStage, setActiveStage] = useState(0);

  useEffect(() => {
    const onScroll = () => {
      const el = sectionRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const total = el.offsetHeight - window.innerHeight;
      if (total <= 0) return;
      const p = Math.max(0, Math.min(1, -rect.top / total));
      progressRef.current = p;
      setActiveStage(Math.min(3, Math.floor(p * 4)));
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <section
      id="chapter-03"
      ref={sectionRef}
      className="relative min-h-[240vh] border-t border-[#E7C9A0]/15 bg-[#350D18] text-[#F6F0E6]"
    >
      <div className="sticky top-0 flex min-h-screen items-center py-12">
        <div className="mx-auto w-full max-w-[1280px] px-6 md:px-10">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#E7C9A0]">
                Chapter 03 · The Science of Healing
              </p>
              <h2 className="font-editorial mt-2 text-4xl font-bold leading-[1.08] sm:text-5xl">
                HEALING <span className="text-[#E7C9A0]">IN MOTION.</span>
              </h2>
              <p className="mt-2 max-w-xl text-sm text-[#F6F0E6]/80">
                Understand the journey through meaningful observations and
                measurable changes.
              </p>
            </div>
            <p className="max-w-xs rounded-[10px] border border-[#E7C9A0]/20 bg-[#581525]/50 px-3 py-2 text-[11px] text-[#E7C9A0]">
              Educational visualization of physiological healing stages — not a
              prediction of an individual patient&apos;s timeline.
            </p>
          </div>

          <div className="grid items-center gap-8 lg:grid-cols-12">
            {/* 3D Layered Skin Cross-Section */}
            <div className="relative h-[360px] rounded-[20px] border border-[#E7C9A0]/20 bg-gradient-to-b from-[#581525]/55 to-[#350D18]/90 p-4 sm:h-[440px] lg:col-span-7">
              <SkinCrossSectionCanvas progressRef={progressRef} />
              <div className="pointer-events-none absolute left-5 top-5 space-y-1 text-[11px] font-semibold text-[#E7C9A0]">
                <p>Top: Epidermis</p>
                <p className="text-[#F6F0E6]/80">Middle: Dermis</p>
                <p className="text-[#F6F0E6]/60">Base: Subcutaneous</p>
              </div>
            </div>

            {/* 4 Connected Stages */}
            <div className="space-y-3 lg:col-span-5">
              {STAGES.map((st, idx) => {
                const active = idx === activeStage;
                return (
                  <div
                    key={st.id}
                    className={`rounded-[14px] border p-4 transition-all duration-200 ${
                      active
                        ? "border-[#E7C9A0] bg-[#581525]/70 shadow-lg"
                        : "border-[#E7C9A0]/15 bg-[#350D18]/50 opacity-65"
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono text-xs font-bold text-[#E7C9A0]">
                        {st.id}
                      </span>
                      <h3 className="text-sm font-bold text-[#F6F0E6]">
                        {st.title}
                      </h3>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-[#F6F0E6]/80">
                      {st.summary}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

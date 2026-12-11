"use client";

import React, { useEffect, useRef, useState } from "react";

const STAGES = [
  {
    id: "01",
    title: "Injury",
    summary:
      "Initial epidermal disruption exposes underlying dermal margins.",
    craterDepth: 48,
    vesselOpacity: 0.9,
    continuity: 0,
  },
  {
    id: "02",
    title: "Inflammation",
    summary:
      "Localized vascular activity clears debris around the wound boundary.",
    craterDepth: 34,
    vesselOpacity: 1,
    continuity: 0.25,
  },
  {
    id: "03",
    title: "Tissue Repair",
    summary:
      "Granulation tissue bridges the bed while inflammatory signals subside.",
    craterDepth: 16,
    vesselOpacity: 0.55,
    continuity: 0.65,
  },
  {
    id: "04",
    title: "Remodeling",
    summary:
      "Epidermal surface continuity is restored over maturing dermal tissue.",
    craterDepth: 2,
    vesselOpacity: 0.2,
    continuity: 1,
  },
];

export function HealingJourney() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const [activeIdx, setActiveIdx] = useState(0);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (mq.matches) return;

    const onScroll = () => {
      const el = sectionRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const total = Math.max(1, el.offsetHeight - window.innerHeight);
      const p = Math.max(0, Math.min(1, -rect.top / total));
      setActiveIdx(Math.min(3, Math.floor(p * 4)));
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const stage = STAGES[activeIdx];

  return (
    <section
      id="healing-journey"
      ref={sectionRef}
      className="relative min-h-[190vh] border-t border-[#E7E7E5] bg-[#F5F5F3] text-[#080808] md:pl-24"
    >
      <div className="sticky top-0 flex min-h-screen items-center py-16">
        <div className="mx-auto w-full max-w-[1240px] px-6 md:px-10">
          <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#B51225]">
                Scene IV · Scientific Visualization
              </p>
              <h2 className="font-editorial mt-2 text-4xl font-bold leading-[1.06] sm:text-5xl">
                HEALING IS A JOURNEY.
                <br />
                <span className="text-[#B51225]">TRACK EVERY CHANGE.</span>
              </h2>
            </div>
            <p className="max-w-xs border border-[#E7E7E5] bg-[#FFFFFF] px-3.5 py-2 text-[11px] text-[#8A8A8A]">
              Educational anatomical illustration — not a prediction for an
              individual patient.
            </p>
          </div>

          <div className="grid items-center gap-10 lg:grid-cols-12">
            {/* Monochrome Cross-Section with Selective Vascular Red */}
            <div className="border border-[#E7E7E5] bg-[#FFFFFF] p-6 lg:col-span-7">
              <svg
                viewBox="0 0 640 340"
                role="img"
                aria-label={`Anatomical skin cross-section: ${stage.title}`}
                className="w-full"
              >
                {/* Subcutaneous Layer */}
                <rect x="20" y="220" width="600" height="90" fill="#E7E7E5" />
                <text
                  x="32"
                  y="272"
                  fill="#8A8A8A"
                  fontSize="11"
                  fontWeight="600"
                >
                  SUBCUTANEOUS TISSUE
                </text>

                {/* Dermis Layer */}
                <rect x="20" y="130" width="600" height="90" fill="#F5F5F3" stroke="#E7E7E5" />
                <text
                  x="32"
                  y="180"
                  fill="#222222"
                  fontSize="11"
                  fontWeight="600"
                >
                  DERMIS
                </text>

                {/* Selective Red Microvascular Supply */}
                <g opacity={stage.vesselOpacity} className="transition-opacity duration-500">
                  <path
                    d="M 180 290 Q 240 210 300 155 T 340 125"
                    fill="none"
                    stroke="#B51225"
                    strokeWidth="2"
                  />
                  <path
                    d="M 460 290 Q 400 210 345 158 T 315 128"
                    fill="none"
                    stroke="#790D1B"
                    strokeWidth="1.8"
                  />
                  <circle cx="320" cy="145" r={10 + (1 - stage.continuity) * 14} fill="#B51225" opacity="0.16" />
                </g>

                {/* Epidermis Surface Morphing Across Stages */}
                <path
                  d={`M 20 130 L 220 130 Q 320 ${130 + stage.craterDepth * 1.4} 420 130 L 620 130 L 620 105 L 20 105 Z`}
                  fill="#222222"
                  className="transition-all duration-500"
                />
                <text
                  x="32"
                  y="92"
                  fill="#080808"
                  fontSize="11"
                  fontWeight="700"
                >
                  EPIDERMIS · STAGE {stage.id}: {stage.title.toUpperCase()}
                </text>
              </svg>
            </div>

            {/* Stage Selector / Scroll Indicator */}
            <div className="space-y-3 lg:col-span-5">
              {STAGES.map((st, idx) => {
                const active = idx === activeIdx;
                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setActiveIdx(idx)}
                    className={`w-full border p-4 text-left transition-colors ${
                      active
                        ? "border-[#B51225] bg-[#FFFFFF]"
                        : "border-[#E7E7E5] bg-[#F5F5F3] opacity-70 hover:opacity-100"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className={`font-mono text-xs font-bold ${
                          active ? "text-[#B51225]" : "text-[#8A8A8A]"
                        }`}
                      >
                        {st.id}
                      </span>
                      <span className="text-sm font-bold text-[#080808]">
                        {st.title}
                      </span>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-[#222222]/80">
                      {st.summary}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

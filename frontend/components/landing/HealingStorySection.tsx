"use client";

import React, { useEffect, useRef, useState } from "react";
import { Info } from "lucide-react";

const STORY_STAGES = [
  {
    id: "initial",
    range: "0–20%",
    title: "1. Initial observation",
    caption:
      "A standardized RGB photograph records the baseline wound boundary and pixel area.",
    note: "OBS-001 · Baseline documented",
  },
  {
    id: "dressing",
    range: "20–40%",
    title: "2. Care and dressing",
    caption:
      "Protective dressing and adhesive bandage are applied following clinical care.",
    note: "Care interval · Dressing applied",
  },
  {
    id: "followup",
    range: "40–65%",
    title: "3. Follow-up observation",
    caption:
      "A repeat photograph under consistent framing allows longitudinal comparison.",
    note: "OBS-003 · Repeat measurement",
  },
  {
    id: "bandaged",
    range: "65–85%",
    title: "4. Bandaged state",
    caption:
      "Ongoing protection and scheduled follow-up reminders keep records structured.",
    note: "OBS-004 · Scheduled review",
  },
  {
    id: "resolved",
    range: "85–100%",
    title: "5. Illustrative healed appearance",
    caption:
      "Visual storytelling illustration showing the complete observation arc—not an AI recovery prediction.",
    note: "Illustrative sequence complete",
  },
];

export function HealingStorySection() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [progress, setProgress] = useState(0);
  const [manualStage, setManualStage] = useState<number | null>(null);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (mq.matches) return;

    const onScroll = () => {
      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const total = rect.height - window.innerHeight;
      if (total <= 0) return;
      const raw = Math.max(0, Math.min(1, -rect.top / total));
      setProgress(raw);
      setManualStage(null);
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const activeStageIndex =
    manualStage !== null
      ? manualStage
      : progress < 0.2
      ? 0
      : progress < 0.4
      ? 1
      : progress < 0.65
      ? 2
      : progress < 0.85
      ? 3
      : 4;

  const activeStage = STORY_STAGES[activeStageIndex];
  const effectiveProgress =
    manualStage !== null ? (manualStage + 0.5) / STORY_STAGES.length : progress;

  // Derived visual states for the illustrative SVG sequence
  const woundScale = Math.max(0.18, 1 - effectiveProgress * 0.85);
  const woundOpacity = effectiveProgress > 0.86 ? 0.15 : 1;
  const bandageOpacity =
    effectiveProgress >= 0.18 && effectiveProgress <= 0.86
      ? effectiveProgress < 0.35
        ? (effectiveProgress - 0.18) / 0.17
        : effectiveProgress > 0.72
        ? (0.86 - effectiveProgress) / 0.14
        : 1
      : 0;
  const bandageTranslateY = (1 - Math.min(1, bandageOpacity)) * -28;

  return (
    <section
      id="healing-story"
      ref={containerRef}
      aria-labelledby="healing-story-heading"
      className="relative border-t border-[#DFD5C5] bg-[#EFE7DA]/55 lg:min-h-[210vh]"
    >
      <div className="mx-auto max-w-[1240px] px-4 py-12 lg:sticky lg:top-20 lg:py-14 md:px-6">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#B85E46]">
              Longitudinal Observation Story
            </p>
            <h2
              id="healing-story-heading"
              className="font-editorial mt-1 text-2xl font-bold text-[#30241F] sm:text-3xl"
            >
              From baseline capture to follow-up review
            </h2>
          </div>

          <div className="flex items-center gap-2 rounded-[10px] border border-[#DFD5C5] bg-[#FFFFFF] px-3 py-2 text-xs text-[#6B5B53]">
            <Info size={14} className="shrink-0 text-[#B85E46]" />
            <span>
              Illustrative sequence — not an AI-generated healing prediction
            </span>
          </div>
        </div>

        <div className="grid items-center gap-8 rounded-[16px] border border-[#DFD5C5] bg-[#FFFFFF] p-6 shadow-[0_8px_24px_rgba(48,36,31,0.06)] lg:grid-cols-12">
          {/* Left: Anchored Hand/Arm + Bandage SVG Storytelling Canvas (7 cols) */}
          <div className="lg:col-span-7">
            <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[12px] border border-[#DFD5C5] bg-[#F6F2E9]">
              <svg
                viewBox="0 0 640 400"
                className="h-full w-full"
                role="img"
                aria-label={`Illustrative forearm care sequence: ${activeStage.title}`}
              >
                {/* Subtle field-journal grid lines */}
                <defs>
                  <pattern
                    id="journalGrid"
                    width="32"
                    height="32"
                    patternUnits="userSpaceOnUse"
                  >
                    <path
                      d="M 32 0 L 0 0 0 32"
                      fill="none"
                      stroke="#DFD5C5"
                      strokeWidth="0.6"
                      opacity="0.55"
                    />
                  </pattern>
                </defs>
                <rect width="640" height="400" fill="url(#journalGrid)" />

                {/* Forearm & Hand silhouette (consistent framing across all 5 states) */}
                <path
                  d="M 70 250 C 140 230, 220 215, 340 205 C 405 200, 455 182, 495 152 C 512 140, 528 152, 514 170 C 492 195, 476 205, 520 198 C 546 194, 558 208, 535 218 C 502 232, 492 234, 538 232 C 562 231, 566 248, 536 254 C 495 262, 488 264, 522 268 C 542 271, 540 286, 510 286 C 460 286, 420 282, 355 292 C 250 308, 155 328, 70 342 Z"
                  fill="#E8C7B2"
                  stroke="#30241F"
                  strokeWidth="2"
                />

                {/* Illustrative wound contour transitioning across stages */}
                <g
                  transform={`translate(285, 245) scale(${woundScale}) translate(-285, -245)`}
                  style={{
                    opacity: woundOpacity,
                    transition: "opacity 220ms ease, transform 220ms ease",
                  }}
                >
                  <ellipse
                    cx="285"
                    cy="245"
                    rx="42"
                    ry="24"
                    fill="#B85E46"
                    opacity="0.85"
                  />
                  <ellipse
                    cx="285"
                    cy="245"
                    rx="48"
                    ry="30"
                    fill="none"
                    stroke="#30241F"
                    strokeDasharray="5 4"
                    strokeWidth="1.5"
                  />
                </g>

                {/* Bandage & dressing entering smoothly in stages 2-4 */}
                <g
                  transform={`translate(0, ${bandageTranslateY})`}
                  style={{
                    opacity: bandageOpacity,
                    transition: "opacity 240ms ease, transform 240ms ease",
                  }}
                >
                  <rect
                    x="220"
                    y="214"
                    width="130"
                    height="62"
                    rx="14"
                    transform="rotate(-7 285 245)"
                    fill="#FFFFFF"
                    stroke="#30241F"
                    strokeWidth="2"
                  />
                  <rect
                    x="255"
                    y="222"
                    width="60"
                    height="46"
                    rx="6"
                    transform="rotate(-7 285 245)"
                    fill="#EFE7DA"
                    stroke="#DFD5C5"
                    strokeWidth="1.5"
                  />
                  {/* Perforation dots */}
                  {[234, 244, 326, 336].map((x) => (
                    <circle key={x} cx={x} cy="245" r="2" fill="#B85E46" />
                  ))}
                </g>

                {/* Annotation callout */}
                <g transform="translate(285, 145)">
                  <line
                    x1="0"
                    y1="20"
                    x2="0"
                    y2="72"
                    stroke="#B85E46"
                    strokeWidth="1.5"
                    strokeDasharray="4 3"
                  />
                  <rect
                    x="-115"
                    y="-12"
                    width="230"
                    height="32"
                    rx="8"
                    fill="#FFFFFF"
                    stroke="#DFD5C5"
                  />
                  <text
                    x="0"
                    y="9"
                    textAnchor="middle"
                    fill="#30241F"
                    fontSize="12"
                    fontWeight="600"
                  >
                    {activeStage.note}
                  </text>
                </g>
              </svg>

              {/* Progress indicator */}
              <div className="absolute bottom-3 left-3 right-3 rounded-[8px] bg-[#FFFFFF]/90 p-2.5 backdrop-blur-sm">
                <div className="mb-1 flex items-center justify-between text-xs font-semibold text-[#30241F] tabular-nums">
                  <span>{activeStage.title}</span>
                  <span>{Math.round(effectiveProgress * 100)}%</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#EFE7DA]">
                  <div
                    className="h-full rounded-full bg-[#B85E46] transition-all duration-150"
                    style={{ width: `${Math.round(effectiveProgress * 100)}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Right: Interactive Stage List & Annotations (5 cols) */}
          <div className="space-y-2.5 lg:col-span-5">
            {STORY_STAGES.map((st, idx) => {
              const active = idx === activeStageIndex;
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setManualStage(idx)}
                  aria-current={active ? "step" : undefined}
                  className={`w-full rounded-[10px] border p-3.5 text-left transition-ui ${
                    active
                      ? "border-[#B85E46] bg-[#F5E6E1]/60"
                      : "border-[#DFD5C5] bg-[#FAF7F2] hover:bg-[#EFE7DA]/60"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-[#30241F]">
                      {st.title}
                    </span>
                    <span className="rounded-full bg-[#FFFFFF] px-2 py-0.5 text-[11px] font-semibold text-[#6B5B53] tabular-nums">
                      {st.range}
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[#6B5B53]">
                    {st.caption}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Clock } from "lucide-react";
import { StatusBadge } from "@/components/ui/primitives";
import { ImageCanvas } from "@/components/wound/ImageCanvas";
import { fetchHealth } from "@/lib/api";
import type { HealthStatus } from "@/lib/types";

const DEMO_TIMELINE = [
  {
    date: "01 Sep 2026",
    label: "Baseline capture",
    status: "Reviewed",
    state: "NORMAL" as const,
  },
  {
    date: "22 Sep 2026",
    label: "Scheduled follow-up",
    status: "Reviewed",
    state: "NORMAL" as const,
  },
  {
    date: "29 Sep 2026",
    label: "Latest observation",
    status: "Awaiting review",
    state: "WATCH" as const,
  },
];

export function HealingProgressScene() {
  const [health, setHealth] = useState<HealthStatus | null>(null);

  useEffect(() => {
    fetchHealth()
      .then(setHealth)
      .catch(() => setHealth(null));
  }, []);

  return (
    <section
      id="chapter-04"
      className="relative overflow-hidden bg-gradient-to-b from-[#350D18] via-[#7E4842] via-15% to-[#F6F0E6] to-35% py-24 text-[#30241F] md:py-32"
    >
      {/* Champagne light trail SVG accent */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1200 120"
        className="pointer-events-none mx-auto mb-10 h-16 w-full max-w-[1100px] opacity-70"
      >
        <path
          d="M 40 60 Q 320 10 600 60 T 1160 60"
          fill="none"
          stroke="#E7C9A0"
          strokeWidth="2"
          strokeDasharray="6 6"
        />
      </svg>

      <div className="mx-auto max-w-[1280px] px-6 md:px-10">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#B85E46]">
              Chapter 04 · Clarity for Better Healing
            </p>
            <h2 className="font-editorial mt-2 text-4xl font-bold leading-[1.08] tracking-tight text-[#30241F] sm:text-5xl">
              CLARITY FOR
              <br />
              <span className="text-[#849477]">BETTER HEALING.</span>
            </h2>
            <p className="mt-3 text-base leading-relaxed text-[#6B5B53]">
              A connected view of wound observations, analysis and progress.
              Designed to keep patients, reviewers, and measurement provenance
              aligned.
            </p>
          </div>

          <div className="rounded-full border border-[#DFD5C5] bg-[#FFFFFF] px-4 py-2 text-xs font-medium text-[#30241F] shadow-sm">
            {health?.status === "ok" ? (
              <span className="inline-flex items-center gap-1.5 text-[#2F7A61]">
                <CheckCircle2 size={14} />
                Backend connected ({health.latencyMs} ms)
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-[#6B5B53]">
                <Clock size={14} />
                Demonstration preview (backend offline)
              </span>
            )}
          </div>
        </div>

        {/* Product Interface Showcase */}
        <div className="grid gap-6 rounded-[20px] border border-[#DFD5C5] bg-[#FFFFFF] p-6 shadow-[0_20px_50px_rgba(48,36,31,0.08)] lg:grid-cols-12">
          <div className="lg:col-span-7">
            <ImageCanvas
              imageSrc="/assets/clinical/wound-photography/arm-abrasion-day0.jpg"
              alt="Clinical demonstration photograph"
              showCompareToggle={false}
              caption="Sample clinical photograph (Wikimedia CC BY-SA 3.0). Live segmentation overlays render when a backend model checkpoint is active."
            />
          </div>

          <div className="flex flex-col justify-between space-y-5 lg:col-span-5">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-editorial text-lg font-bold text-[#30241F]">
                  Same-wound observation timeline
                </h3>
                <StatusBadge state="DEMO" labelOverride="Illustrative" />
              </div>

              <div className="divide-y divide-[#EFE7DA] rounded-[12px] border border-[#DFD5C5] bg-[#FAF7F2] px-4">
                {DEMO_TIMELINE.map((item) => (
                  <div
                    key={item.date}
                    className="flex items-center justify-between py-3 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-[#30241F] tabular-nums">
                        {item.date}
                      </p>
                      <p className="text-[#6B5B53]">{item.label}</p>
                    </div>
                    <StatusBadge
                      state={item.state}
                      labelOverride={item.status}
                    />
                  </div>
                ))}
              </div>

              <p className="text-xs leading-relaxed text-[#6B5B53]">
                Physical area in cm² is shown only when fiducial marker
                calibration is verified. Pixel-area changes are never presented
                as automated healing diagnoses.
              </p>
            </div>

            <Link
              href="/dashboard"
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[10px] bg-[#B85E46] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#934632]"
            >
              <span>Open Live Workspace</span>
              <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

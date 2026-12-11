"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Clock } from "lucide-react";
import { StatusBadge } from "@/components/ui/primitives";
import { ImageCanvas } from "@/components/wound/ImageCanvas";
import { fetchHealth } from "@/lib/api";
import type { HealthStatus } from "@/lib/types";

const DEMO_VISITS = [
  { date: "01 Sep 2026", label: "Baseline observation", status: "Reviewed", state: "NORMAL" as const },
  { date: "22 Sep 2026", label: "Follow-up capture", status: "Reviewed", state: "NORMAL" as const },
  { date: "29 Sep 2026", label: "Latest submission", status: "Awaiting review", state: "WATCH" as const },
];

export function ProductShowcase() {
  const [health, setHealth] = useState<HealthStatus | null>(null);

  useEffect(() => {
    fetchHealth()
      .then(setHealth)
      .catch(() => setHealth(null));
  }, []);

  return (
    <section
      id="platform"
      className="border-t border-[#E7E7E5] bg-[#FFFFFF] py-24 text-[#080808] md:pl-24 md:py-32"
    >
      <div className="mx-auto max-w-[1240px] px-6 md:px-10">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#B51225]">
              Scene V · Live Product Experience
            </p>
            <h2 className="font-editorial mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
              Built for patients, reviewers, and traceable data.
            </h2>
          </div>

          <div className="border border-[#E7E7E5] bg-[#F5F5F3] px-3.5 py-2 text-xs font-medium text-[#222222]">
            {health?.status === "ok" ? (
              <span className="inline-flex items-center gap-1.5 text-[#2F7A61]">
                <CheckCircle2 size={14} />
                System B API connected ({health.latencyMs} ms)
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-[#8A8A8A]">
                <Clock size={14} />
                Backend offline — showing labelled demonstration preview
              </span>
            )}
          </div>
        </div>

        <div className="grid gap-8 border border-[#E7E7E5] bg-[#F5F5F3] p-6 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <ImageCanvas
              imageSrc="/assets/clinical/wound-photography/arm-abrasion-day0.jpg"
              alt="Clinical demonstration photograph"
              showCompareToggle={false}
              caption="Sample clinical photograph (Wikimedia CC BY-SA 3.0). Real segmentation overlays render when a System B model checkpoint is active."
            />
          </div>

          <div className="flex flex-col justify-between space-y-6 lg:col-span-5">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold uppercase tracking-wider text-[#080808]">
                  Longitudinal observation log
                </h3>
                <StatusBadge state="DEMO" labelOverride="Demo preview" />
              </div>

              <div className="divide-y divide-[#E7E7E5] border border-[#E7E7E5] bg-[#FFFFFF] px-4">
                {DEMO_VISITS.map((v) => (
                  <div
                    key={v.date}
                    className="flex items-center justify-between py-3 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-[#080808] tabular-nums">
                        {v.date}
                      </p>
                      <p className="text-[#8A8A8A]">{v.label}</p>
                    </div>
                    <StatusBadge state={v.state} labelOverride={v.status} />
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1 text-xs">
                <Link
                  href="/assessment"
                  className="border border-[#E7E7E5] bg-[#FFFFFF] px-3 py-2.5 font-semibold text-[#080808] hover:border-[#B51225]"
                >
                  Capture &amp; upload →
                </Link>
                <Link
                  href="/follow-up"
                  className="border border-[#E7E7E5] bg-[#FFFFFF] px-3 py-2.5 font-semibold text-[#080808] hover:border-[#B51225]"
                >
                  Calendar &amp; clinics →
                </Link>
                <Link
                  href="/review"
                  className="border border-[#E7E7E5] bg-[#FFFFFF] px-3 py-2.5 font-semibold text-[#080808] hover:border-[#B51225]"
                >
                  Reviewer queue →
                </Link>
                <Link
                  href="/reports"
                  className="border border-[#E7E7E5] bg-[#FFFFFF] px-3 py-2.5 font-semibold text-[#080808] hover:border-[#B51225]"
                >
                  Versioned reports →
                </Link>
              </div>
            </div>

            <Link
              href="/dashboard"
              className="inline-flex min-h-[44px] items-center justify-center gap-2 bg-[#080808] px-5 text-xs font-semibold uppercase tracking-wider text-[#FFFFFF] transition-colors hover:bg-[#B51225]"
            >
              <span>Launch Workspace</span>
              <ArrowRight size={15} />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

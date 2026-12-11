"use client";

import React, { useState } from "react";
import { Activity, Download } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import {
  EmptyState,
  MetricCard,
  PrototypeBanner,
  Toast,
} from "@/components/ui/primitives";

type DatasetScope = "lower_limb" | "co2wounds" | "surgwound" | "empty_test";

const DATASET_EVALUATIONS: Record<
  DatasetScope,
  {
    label: string;
    modelVersion: string;
    timestamp: string;
    sampleCount: number;
    meanLatencySec: number | null;
    diceMetric: string;
    confidenceBuckets: { range: string; count: number }[];
    note: string;
  }
> = {
  lower_limb: {
    label: "Lower Limb V3 (Audit baseline — not yet re-trained)",
    modelVersion: "ResNet-18 + U-Net (Unavailable in registry)",
    timestamp: "08 Dec 2026 (Audit baseline)",
    sampleCount: 363,
    meanLatencySec: null,
    diceMetric: "0.490 per-record Dice (external audit)",
    confidenceBuckets: [
      { range: "90–100%", count: 214 },
      { range: "75–89%", count: 102 },
      { range: "50–74%", count: 35 },
      { range: "<50%", count: 12 },
    ],
    note: "External audit baseline only; no Lower Limb V3 checkpoint is promoted in models/registry/ yet.",
  },
  co2wounds: {
    label: "CO2Wounds Local Subset (External audit)",
    modelVersion: "U-Net (Unavailable in registry)",
    timestamp: "08 Dec 2026 (Audit baseline)",
    sampleCount: 3,
    meanLatencySec: null,
    diceMetric: "0.426 Dice (n = 3 test records; unstable estimate)",
    confidenceBuckets: [
      { range: "90–100%", count: 1 },
      { range: "75–89%", count: 2 },
      { range: "50–74%", count: 0 },
      { range: "<50%", count: 0 },
    ],
    note: "Only 3 binary-compatible test records in local subset; no CO2Wounds checkpoint promoted.",
  },
  surgwound: {
    label: "SurgWound-Bench (Healing Status: Healed vs Not Healed)",
    modelVersion: "surgwound-healing-resnet18-v1 (Candidate)",
    timestamp: "11 Dec 2026 (Trained baseline)",
    sampleCount: 137,
    meanLatencySec: null,
    diceMetric: "62.77% test accuracy · 0.5849 macro F1",
    confidenceBuckets: [],
    note: "Trained on 480 images, validated on 69 (0.7125 F1), evaluated once on 137 test images. Classification only — no segmentation masks.",
  },
  empty_test: {
    label: "Unfiltered Live Production Cohort",
    modelVersion: "None",
    timestamp: "Not yet evaluated",
    sampleCount: 0,
    meanLatencySec: null,
    diceMetric: "Unavailable",
    confidenceBuckets: [],
    note: "No live clinical evaluation records exist in this scope.",
  },
};

export default function AnalyticsPage() {
  const [scope, setScope] = useState<DatasetScope>("lower_limb");
  const [toast, setToast] = useState<string | null>(null);
  const current = DATASET_EVALUATIONS[scope];

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(current, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `woundtrack-analytics-${scope}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setToast(`Exported ${scope} evaluation metadata`);
  };

  return (
    <AppShell
      title="Analytics"
      context="Model & system performance only · Scoped to verified evaluation runs"
      action={
        <button
          type="button"
          onClick={handleExport}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-[10px] border border-[#E6DED5] bg-[#FFFFFF] px-4 text-sm font-semibold text-[#241B18] hover:bg-[#F8F5F0]"
        >
          <Download size={16} />
          <span>Export data</span>
        </button>
      }
    >
      <div className="space-y-6">
        <PrototypeBanner compact />

        {/* Filter Scope */}
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Dataset evaluation scope">
          {(
            [
              { id: "lower_limb", label: "Lower Limb V3" },
              { id: "co2wounds", label: "CO2Wounds subset" },
              { id: "surgwound", label: "SurgWound" },
              { id: "empty_test", label: "Live cohort (empty)" },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setScope(item.id)}
              aria-pressed={scope === item.id}
              className={`min-h-[44px] rounded-[10px] border px-4 text-xs font-semibold transition-ui ${
                scope === item.id
                  ? "border-[#B85C43] bg-[#F6EAE5] text-[#8F3F2D]"
                  : "border-[#E6DED5] bg-[#FFFFFF] text-[#6E625B] hover:text-[#241B18]"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {current.sampleCount === 0 ? (
          <EmptyState
            icon={<Activity size={22} />}
            title="No evaluation records in selected scope"
            description={current.note}
          />
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <MetricCard
                label="Model version"
                value={current.modelVersion}
                source={current.label}
                lastUpdated={current.timestamp}
              />
              <MetricCard
                label="Sample scope"
                value={String(current.sampleCount)}
                unit="test records"
                source="Verified split"
                lastUpdated={current.timestamp}
              />
              <MetricCard
                label="Mean latency"
                value={
                  current.meanLatencySec !== null
                    ? current.meanLatencySec.toFixed(2)
                    : "Unavailable"
                }
                unit={current.meanLatencySec !== null ? "sec" : undefined}
                source="Single-frame CPU/Edge"
                lastUpdated={current.timestamp}
              />
              <MetricCard
                label="Segmentation metric"
                value={current.diceMetric.split(" ")[0]}
                source={current.diceMetric}
                lastUpdated={current.timestamp}
              />
            </div>

            <div className="rounded-[12px] border border-[#E6DED5] bg-[#FFFFFF] p-5">
              <h2 className="text-base font-bold text-[#241B18]">
                Segmentation confidence distribution
              </h2>
              <p className="mt-1 text-xs text-[#6E625B]">{current.note}</p>

              {current.confidenceBuckets.length === 0 ? (
                <p className="mt-4 text-sm text-[#6E625B]">
                  Confidence distribution unavailable for this dataset scope.
                </p>
              ) : (
                <div className="mt-4 space-y-3">
                  {current.confidenceBuckets.map((b) => {
                    const pct = Math.round(
                      (b.count / Math.max(1, current.sampleCount)) * 100
                    );
                    return (
                      <div key={b.range} className="space-y-1">
                        <div className="flex justify-between text-xs font-medium text-[#241B18] tabular-nums">
                          <span>{b.range}</span>
                          <span>
                            {b.count} records ({pct}%)
                          </span>
                        </div>
                        <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#F2ECE4]">
                          <div
                            className="h-full rounded-full bg-[#B85C43]"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </>
        )}
      </div>

      <Toast message={toast} onDismiss={() => setToast(null)} />
    </AppShell>
  );
}

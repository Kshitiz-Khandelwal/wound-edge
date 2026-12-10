"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Flag, MessageSquarePlus } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import {
  CalibrationStatus,
  EmptyState,
  PrototypeBanner,
  StatusBadge,
  Toast,
} from "@/components/ui/primitives";
import { CompareViewer, Timeline } from "@/components/wound/WoundWidgets";
import { DEMO_OBSERVATIONS } from "@/lib/api";
import {
  formatAreaDelta,
  formatPhysicalArea,
  formatShortDate,
} from "@/lib/format";
import type { ObservationRecord } from "@/lib/types";

export default function FollowUpPage() {
  // Filter longitudinal observations for PT-0104 / WD-03
  const subjectHistory = DEMO_OBSERVATIONS.filter(
    (o) => o.patientId === "PT-0104" && o.woundId === "WD-03"
  );
  const [selectedCurrent, setSelectedCurrent] = useState<ObservationRecord>(
    subjectHistory[0]
  );
  const baseline = subjectHistory[subjectHistory.length - 1];
  const [needsReviewer, setNeedsReviewer] = useState(
    selectedCurrent.needsReviewer
  );
  const [followUpNote, setFollowUpNote] = useState(
    selectedCurrent.note || ""
  );
  const [toast, setToast] = useState<string | null>(null);

  if (subjectHistory.length < 2) {
    return (
      <AppShell title="Follow-up" context="Longitudinal visit comparison">
        <EmptyState
          icon={<MessageSquarePlus size={22} />}
          title="No prior visit to compare"
          description="At least two observations of the same wound ID are required to compare area change over time."
          action={
            <Link
              href="/assessment"
              className="inline-flex min-h-[44px] items-center rounded-[10px] bg-[#B85C43] px-4 text-sm font-semibold text-white"
            >
              Start follow-up capture
            </Link>
          }
        />
      </AppShell>
    );
  }

  const deltaText = formatAreaDelta(selectedCurrent.parPercent);
  const currentArea = formatPhysicalArea(
    selectedCurrent.areaCm2,
    selectedCurrent.calibrationStatus
  );
  const baselineArea = formatPhysicalArea(
    baseline.areaCm2,
    baseline.calibrationStatus
  );

  return (
    <AppShell
      title="Follow-up & compare"
      context={`${selectedCurrent.patientId} · ${selectedCurrent.woundId} · ${subjectHistory.length} recorded visits`}
      action={
        <Link
          href="/assessment"
          className="inline-flex min-h-[44px] items-center rounded-[10px] bg-[#B85C43] px-4 text-sm font-semibold text-white hover:bg-[#8F3F2D]"
        >
          Start follow-up
        </Link>
      }
    >
      <div className="space-y-6">
        <PrototypeBanner compact />

        {/* Headline delta banner without automated clinical claim */}
        <div className="rounded-[12px] border border-[#E6DED5] bg-[#FFFFFF] p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#6E625B]">
                Observed longitudinal change
              </p>
              <h2 className="mt-1 text-xl font-bold text-[#241B18] tabular-nums">
                Area changed by {deltaText} since {formatShortDate(baseline.date)}
              </h2>
              <p className="mt-1 text-sm text-[#6E625B] tabular-nums">
                Baseline: {baselineArea.primary} ({formatShortDate(baseline.date)}) →
                Selected: {currentArea.primary} (
                {formatShortDate(selectedCurrent.date)}). Delta is an observed
                measurement and requires human review.
              </p>
            </div>
            <StatusBadge
              state={needsReviewer ? "WATCH" : "NORMAL"}
              labelOverride={needsReviewer ? "Needs reviewer" : "Reviewed"}
            />
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Visit Timeline */}
          <div className="space-y-4 lg:col-span-4">
            <h3 className="text-base font-bold text-[#241B18]">
              Visit timeline
            </h3>
            <Timeline
              observations={subjectHistory}
              selectedId={selectedCurrent.id}
              onSelect={(obs) => {
                setSelectedCurrent(obs);
                setNeedsReviewer(obs.needsReviewer);
                setFollowUpNote(obs.note || "");
              }}
            />
            <CalibrationStatus
              status={selectedCurrent.calibrationStatus}
              method={selectedCurrent.calibrationMethod}
            />
          </div>

          {/* Linked Compare Viewer + Reviewer Note */}
          <div className="space-y-4 lg:col-span-8">
            <CompareViewer prior={baseline} current={selectedCurrent} />

            <div className="rounded-[12px] border border-[#E6DED5] bg-[#FFFFFF] p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="text-base font-bold text-[#241B18]">
                  Follow-up review &amp; note
                </h3>
                <button
                  type="button"
                  onClick={() => setNeedsReviewer((v) => !v)}
                  aria-pressed={needsReviewer}
                  className={`inline-flex min-h-[44px] items-center gap-2 rounded-[10px] border px-3.5 text-xs font-semibold transition-ui ${
                    needsReviewer
                      ? "border-[#A66B16] bg-[#FDF3E7] text-[#A66B16]"
                      : "border-[#E6DED5] bg-[#FFFFFF] text-[#241B18]"
                  }`}
                >
                  <Flag size={14} />
                  <span>
                    {needsReviewer ? "Flagged: Needs reviewer" : "Flag for reviewer"}
                  </span>
                </button>
              </div>

              <textarea
                rows={3}
                value={followUpNote}
                onChange={(e) => setFollowUpNote(e.target.value)}
                aria-label="Follow-up observation note"
                placeholder="Document capture angle, marker visibility, or visual observations..."
                className="mt-3 w-full rounded-[10px] border border-[#E6DED5] p-3 text-sm"
              />

              <div className="mt-3 flex justify-end">
                <button
                  type="button"
                  onClick={() =>
                    setToast(`Updated follow-up review for ${selectedCurrent.id}`)
                  }
                  className="min-h-[44px] rounded-[10px] bg-[#B85C43] px-4 text-sm font-semibold text-white hover:bg-[#8F3F2D]"
                >
                  Save follow-up note
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <Toast message={toast} onDismiss={() => setToast(null)} />
    </AppShell>
  );
}

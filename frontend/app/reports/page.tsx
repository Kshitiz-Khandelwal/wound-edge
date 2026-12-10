"use client";

import React, { useState } from "react";
import { FileText, Printer } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import {
  CalibrationStatus,
  PrototypeBanner,
  StatusBadge,
  Toast,
} from "@/components/ui/primitives";
import { DEMO_OBSERVATIONS } from "@/lib/api";
import {
  formatAreaDelta,
  formatConfidencePercent,
  formatPhysicalArea,
  formatShortDate,
} from "@/lib/format";

export default function ReportsPage() {
  const [selectedSubject, setSelectedSubject] = useState("PT-0104");
  const [includeOverlay, setIncludeOverlay] = useState(true);
  const [summaryNote, setSummaryNote] = useState(
    "Longitudinal research summary prepared for reviewer audit. All physical cm² figures are marker-calibrated estimates."
  );
  const [toast, setToast] = useState<string | null>(null);

  const records = DEMO_OBSERVATIONS.filter(
    (o) => o.patientId === selectedSubject
  );

  const handleGenerate = () => {
    setToast(`Prepared research report for ${selectedSubject}`);
  };

  return (
    <AppShell
      title="Reports"
      context="Audit-friendly research summaries with provenance & prototype disclosure"
      action={
        <button
          type="button"
          onClick={handleGenerate}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-[10px] bg-[#B85C43] px-4 text-sm font-semibold text-white hover:bg-[#8F3F2D]"
        >
          <FileText size={16} />
          <span>Generate report</span>
        </button>
      }
    >
      <div className="space-y-6">
        <PrototypeBanner />

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Report Scope Controls */}
          <div className="space-y-4 rounded-[12px] border border-[#E6DED5] bg-[#FFFFFF] p-5 lg:col-span-4">
            <h2 className="text-base font-bold text-[#241B18]">Report scope</h2>

            <label className="block text-sm font-semibold text-[#241B18]">
              Pseudonymous subject
              <select
                value={selectedSubject}
                onChange={(e) => setSelectedSubject(e.target.value)}
                className="mt-1.5 min-h-[44px] w-full rounded-[10px] border border-[#E6DED5] bg-[#FFFFFF] px-3 text-sm"
              >
                <option value="PT-0104">PT-0104 (WD-03 · 3 visits)</option>
                <option value="PT-0103">PT-0103 (WD-01 · 1 visit)</option>
                <option value="PT-0102">PT-0102 (WD-02 · Uncalibrated)</option>
              </select>
            </label>

            <label className="flex min-h-[44px] cursor-pointer items-center gap-3 rounded-[10px] border border-[#E6DED5] bg-[#FAF8F5] px-3 text-sm">
              <input
                type="checkbox"
                checked={includeOverlay}
                onChange={(e) => setIncludeOverlay(e.target.checked)}
                className="h-4 w-4 accent-[#B85C43]"
              />
              <span>Include segmentation overlay provenance</span>
            </label>

            <label className="block text-sm font-semibold text-[#241B18]">
              Researcher notes
              <textarea
                rows={4}
                value={summaryNote}
                onChange={(e) => setSummaryNote(e.target.value)}
                className="mt-1.5 w-full rounded-[10px] border border-[#E6DED5] p-3 text-sm font-normal"
              />
            </label>

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-[10px] border border-[#E6DED5] bg-[#FFFFFF] text-sm font-semibold text-[#241B18] hover:bg-[#F8F5F0]"
            >
              <Printer size={16} />
              <span>Print / Save PDF</span>
            </button>
          </div>

          {/* Printable Preview */}
          <article className="rounded-[12px] border border-[#E6DED5] bg-[#FFFFFF] p-6 lg:col-span-8">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E6DED5] pb-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#6E625B]">
                  WoundTrack Edge · Research Observation Summary
                </p>
                <h2 className="mt-1 text-xl font-bold text-[#241B18] tabular-nums">
                  Subject {selectedSubject}
                </h2>
              </div>
              <StatusBadge state="DEMO" labelOverride="Research prototype" />
            </div>

            <p className="mt-4 text-sm text-[#6E625B]">{summaryNote}</p>

            <div className="mt-5 space-y-3">
              {records.map((r) => {
                const area = formatPhysicalArea(r.areaCm2, r.calibrationStatus);
                return (
                  <div
                    key={r.id}
                    className="rounded-[10px] border border-[#E6DED5] bg-[#FAF8F5] p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-bold text-[#241B18] tabular-nums">
                        {r.id} · {formatShortDate(r.date)} · {r.woundId}
                      </span>
                      <span className="text-xs font-semibold text-[#6E625B] tabular-nums">
                        {area.primary} ({formatAreaDelta(r.parPercent)})
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#6E625B] tabular-nums">
                      Model: {r.modelVersion} · Segmentation confidence:{" "}
                      {formatConfidencePercent(r.confidence)} · Overlay included:{" "}
                      {includeOverlay ? "Yes" : "No"}
                    </p>
                    <div className="mt-2.5">
                      <CalibrationStatus
                        status={r.calibrationStatus}
                        method={r.calibrationMethod}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            <p className="mt-6 border-t border-[#E6DED5] pt-4 text-xs text-[#6E625B]">
              Disclosure: Research prototype — not clinically validated. Do not
              use as a standalone diagnostic or treatment record.
            </p>
          </article>
        </div>
      </div>

      <Toast message={toast} onDismiss={() => setToast(null)} />
    </AppShell>
  );
}

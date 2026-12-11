"use client";

import React, { useEffect, useState } from "react";
import { FileText, Printer } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { PrototypeBanner, StatusBadge } from "@/components/ui/primitives";
import { fetchObservations } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { DEMO_OBSERVATIONS } from "@/lib/demo-fixtures";
import { formatShortDate } from "@/lib/format";
import type { ObservationDetail } from "@/lib/types";

export default function ReportsPage() {
  const { user, isDemoMode } = useAuth();
  const [records, setRecords] = useState<ObservationDetail[]>([]);
  const [summaryNote, setSummaryNote] = useState(
    "Template-ready observation summary. Final 1-page report layout awaits the user-supplied report template."
  );

  useEffect(() => {
    if (!user) return;
    if (isDemoMode) {
      setRecords(DEMO_OBSERVATIONS);
      return;
    }
    fetchObservations({
      patient_id: user.patient_id ?? undefined,
      limit: 20,
    })
      .then((res) => setRecords(res.items))
      .catch(() => setRecords([]));
  }, [user, isDemoMode]);

  return (
    <AppShell
      title="Reports"
      context="Template-driven research report preview (awaits user-supplied fixed template)"
      action={
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-[10px] bg-[#B85E46] px-4 text-sm font-semibold text-white hover:bg-[#934632]"
        >
          <Printer size={16} />
          <span>Print preview</span>
        </button>
      }
    >
      <div className="space-y-6">
        <PrototypeBanner />

        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-4 rounded-[12px] border border-[#DFD5C5] bg-[#FFFFFF] p-5 lg:col-span-4">
            <h2 className="font-editorial text-base font-bold text-[#30241F]">
              Report configuration
            </h2>
            <p className="text-xs text-[#6B5B53]">
              Final report layout and backend PDF generation will lock to your
              supplied template in Phase 13.
            </p>
            <label className="block text-xs font-semibold text-[#30241F]">
              Researcher / reviewer note
              <textarea
                rows={4}
                value={summaryNote}
                onChange={(e) => setSummaryNote(e.target.value)}
                className="mt-1.5 w-full rounded-[10px] border border-[#DFD5C5] p-2.5 text-xs font-normal"
              />
            </label>
          </div>

          <article className="rounded-[12px] border border-[#DFD5C5] bg-[#FFFFFF] p-6 space-y-4 lg:col-span-8">
            <div className="flex items-start justify-between gap-3 border-b border-[#DFD5C5] pb-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#6B5B53]">
                  WoundTrack Edge · Observation Summary
                </p>
                <h2 className="font-editorial mt-1 text-xl font-bold text-[#30241F]">
                  {user?.display_name || user?.email || "Unauthenticated preview"}
                </h2>
              </div>
              <StatusBadge
                state={isDemoMode ? "DEMO" : "VERIFIED"}
                labelOverride={isDemoMode ? "Demo mode" : "Live records"}
              />
            </div>

            <p className="text-xs text-[#6B5B53]">{summaryNote}</p>

            {records.length === 0 ? (
              <div className="flex items-center gap-2 rounded-[10px] border border-dashed border-[#DFD5C5] p-4 text-xs text-[#6B5B53]">
                <FileText size={16} />
                <span>No persisted observations available to include.</span>
              </div>
            ) : (
              <div className="divide-y divide-[#EFE7DA]">
                {records.map((r) => (
                  <div
                    key={r.id}
                    className="flex items-center justify-between py-2.5 text-xs"
                  >
                    <span className="font-semibold text-[#30241F] tabular-nums">
                      {formatShortDate(r.capture_timestamp)}
                    </span>
                    <span className="text-[#6B5B53]">
                      Model: {r.model_run?.execution_status ?? "unavailable"} ·
                      Review: {r.review_status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </article>
        </div>
      </div>
    </AppShell>
  );
}

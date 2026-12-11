"use client";

import React, { useEffect, useState } from "react";
import { FileText, Printer } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import {
  EmptyState,
  PrototypeBanner,
  StatusBadge,
} from "@/components/ui/primitives";
import {
  fetchAuthorizedImageBlobUrl,
  fetchAuthorizedPathBlobUrl,
  fetchObservations,
} from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { DEMO_OBSERVATIONS } from "@/lib/demo-fixtures";
import {
  formatConfidencePercent,
  formatPhysicalArea,
  formatPixelArea,
  formatShortDate,
} from "@/lib/format";
import type { ObservationDetail } from "@/lib/types";

export default function ReportsPage() {
  const { user, isDemoMode } = useAuth();
  const [records, setRecords] = useState<ObservationDetail[]>([]);
  const [imageMap, setImageMap] = useState<Record<string, { orig?: string; mask?: string; overlay?: string }>>({});
  const [loading, setLoading] = useState(true);
  const [reportId] = useState(() => `RPT-${Date.now().toString(36).toUpperCase()}`);

  useEffect(() => {
    let active = true;
    async function load() {
      if (!user) {
        setLoading(false);
        return;
      }
      if (isDemoMode) {
        setRecords(DEMO_OBSERVATIONS);
        setLoading(false);
        return;
      }
      try {
        const res = await fetchObservations({ limit: 50 });
        if (!active) return;
        setRecords(res.items);

        const entries: Record<string, { orig?: string; mask?: string; overlay?: string }> = {};
        for (const obs of res.items.slice(0, 12)) {
          entries[obs.id] = {};
          try {
            entries[obs.id].orig = await fetchAuthorizedImageBlobUrl(obs.id);
          } catch {
            // ignore
          }
          if (obs.model_run?.mask_url) {
            try {
              entries[obs.id].mask = await fetchAuthorizedPathBlobUrl(obs.model_run.mask_url);
            } catch {
              // ignore
            }
          }
          if (obs.model_run?.overlay_url) {
            try {
              entries[obs.id].overlay = await fetchAuthorizedPathBlobUrl(obs.model_run.overlay_url);
            } catch {
              // ignore
            }
          }
        }
        if (active) setImageMap(entries);
      } catch {
        if (active) setRecords([]);
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [user, isDemoMode]);

  const sorted = [...records].sort(
    (a, b) => new Date(a.capture_timestamp).getTime() - new Date(b.capture_timestamp).getTime()
  );
  const completedRuns = sorted.filter((r) => r.model_run?.execution_status === "completed");
  const reviewedCount = sorted.filter((r) => r.review_status === "reviewed").length;
  const segmentedRuns = sorted.filter((r) => r.model_run?.pixel_area != null);
  const latest = sorted[sorted.length - 1] ?? null;
  const first = sorted[0] ?? null;

  return (
    <AppShell
      title="Clinical Report Generator"
      context="Dynamic multi-page A4 report populated from persisted observations & ModelRuns"
      action={
        <button
          type="button"
          disabled={sorted.length === 0}
          onClick={() => window.print()}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-[10px] bg-[#350D18] px-4 text-sm font-semibold text-white hover:bg-[#581525] disabled:opacity-50 print:hidden"
        >
          <Printer size={16} />
          <span>Download / Print A4 PDF</span>
        </button>
      }
    >
      <div className="space-y-6">
        <div className="print:hidden">
          <PrototypeBanner compact />
        </div>

        {loading ? (
          <div className="rounded-[12px] border border-[#DFD5C5] bg-white p-8 text-sm text-[#6B5B53]">
            Loading persisted observations and artifacts…
          </div>
        ) : sorted.length === 0 ? (
          <EmptyState
            icon={<FileText size={22} />}
            title="No observations available for report"
            description="Upload at least one wound photograph in New Assessment to generate a dynamic Wound Progress & Observation Report."
          />
        ) : (
          <div className="mx-auto max-w-[900px] space-y-8 bg-white p-6 shadow-[0_8px_24px_rgba(48,36,31,0.08)] sm:p-10 print:max-w-none print:p-0 print:shadow-none">
            {/* PAGE 1: EXECUTIVE SUMMARY */}
            <section className="space-y-6">
              <div className="rounded-[6px] bg-[#350D18] p-7 text-white">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#E7C9A0]">
                  WOUNDTRACK EDGE
                </p>
                <h2 className="font-editorial mt-2 text-3xl font-bold leading-tight">
                  Wound Progress &amp; Observation Report
                </h2>
                <p className="mt-2 text-sm text-[#F6F2E9]/90">
                  A structured, wound-specific record of observations, image analysis, and reviewer assessment.
                </p>
                <p className="mt-5 text-xs text-[#E7C9A0] tabular-nums">
                  REPORT ID: {reportId} • GENERATED: {new Date().toLocaleString()}
                </p>
              </div>

              <div>
                <h3 className="text-sm font-bold uppercase tracking-wider text-[#350D18]">
                  Patient &amp; Wound Details
                </h3>
                <div className="mt-2 grid grid-cols-1 border border-[#DFD5C5] text-xs sm:grid-cols-3">
                  <div className="border-b border-[#DFD5C5] bg-[#F6F2E9] p-3 sm:border-r">
                    <p className="font-semibold text-[#6B5B53]">PATIENT DISPLAY NAME</p>
                    <p className="mt-1 font-bold text-[#30241F]">{user?.display_name || "Research Subject"}</p>
                  </div>
                  <div className="border-b border-[#DFD5C5] bg-[#F6F2E9] p-3 sm:border-r">
                    <p className="font-semibold text-[#6B5B53]">PATIENT REFERENCE</p>
                    <p className="mt-1 font-bold text-[#30241F] tabular-nums">{first?.patient_id}</p>
                  </div>
                  <div className="border-b border-[#DFD5C5] bg-[#F6F2E9] p-3">
                    <p className="font-semibold text-[#6B5B53]">WOUND REFERENCE</p>
                    <p className="mt-1 font-bold text-[#30241F] tabular-nums">{first?.wound_id}</p>
                  </div>
                </div>
              </div>

              <div>
                <h3 className="text-sm font-bold uppercase tracking-wider text-[#350D18]">
                  Report at a Glance
                </h3>
                <div className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {[
                    { label: "OBSERVATIONS", val: String(sorted.length) },
                    { label: "IMAGES", val: String(sorted.filter((r) => r.image_asset).length) },
                    { label: "FIRST OBSERVATION", val: first ? formatShortDate(first.capture_timestamp) : "—" },
                    { label: "LATEST OBSERVATION", val: latest ? formatShortDate(latest.capture_timestamp) : "—" },
                  ].map((c) => (
                    <div key={c.label} className="border border-[#DFD5C5] bg-[#F6F2E9] p-3.5">
                      <p className="text-xl font-bold text-[#350D18] tabular-nums">{c.val}</p>
                      <p className="mt-1 text-[10px] font-semibold tracking-wider text-[#6B5B53]">{c.label}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="border border-[#DFD5C5] bg-[#EFE7DA]/50 p-4 text-xs text-[#30241F]">
                <p className="font-bold uppercase tracking-wider text-[#350D18]">Executive Summary</p>
                <p className="mt-1.5 leading-relaxed">
                  {sorted.length} observation(s) recorded ({completedRuns.length} completed model run(s),{" "}
                  {reviewedCount} reviewer-signed). Latest classification:{" "}
                  <strong>{latest?.model_run?.classification_label || "Not classified"}</strong>{" "}
                  {latest?.model_run?.classification_score != null
                    ? `(${formatConfidencePercent(latest.model_run.classification_score)} SurgWound ResNet-18)`
                    : ""}
                  . Research prototype — not a medical diagnosis.
                </p>
              </div>
            </section>

            {/* PAGE 2: 01 | OBSERVATION IMAGE GALLERY */}
            <section className="break-before-page space-y-4 border-t border-[#DFD5C5] pt-6">
              <h3 className="text-lg font-bold text-[#350D18]">01 | Observation Image Gallery</h3>
              <div className="space-y-4">
                {sorted.map((obs, idx) => (
                  <div
                    key={obs.id}
                    className="break-inside-avoid grid gap-4 border border-[#DFD5C5] bg-[#FAF7F2] p-4 sm:grid-cols-12"
                  >
                    <div className="sm:col-span-5">
                      {imageMap[obs.id]?.orig ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={imageMap[obs.id].orig}
                          alt={`Observation ${idx + 1}`}
                          className="max-h-48 w-full rounded object-contain bg-[#211A16]"
                        />
                      ) : (
                        <div className="flex h-36 items-center justify-center border border-dashed border-[#DFD5C5] text-xs text-[#6B5B53]">
                          Authorized image preview unavailable
                        </div>
                      )}
                    </div>
                    <div className="space-y-1 text-xs text-[#30241F] sm:col-span-7">
                      <p className="font-bold text-[#350D18]">OBSERVATION {idx + 1} · {obs.id}</p>
                      <p>Capture: {formatShortDate(obs.capture_timestamp)} ({obs.capture_timezone})</p>
                      <p>Dimensions: {obs.image_asset ? `${obs.image_asset.width_px} × ${obs.image_asset.height_px} px` : "Unknown"}</p>
                      <p>Retrospective: {obs.is_retrospective ? "Yes" : "No"}</p>
                      <p>Review status: {obs.review_status}</p>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* PAGE 3: 02 | AI SEGMENTATION & MODEL RUN */}
            <section className="break-before-page space-y-4 border-t border-[#DFD5C5] pt-6">
              <h3 className="text-lg font-bold text-[#350D18]">02 | AI Segmentation &amp; Model Run</h3>
              {sorted.map((obs, idx) => {
                const mr = obs.model_run;
                const area = formatPhysicalArea(
                  mr?.physical_area_cm2 ?? null,
                  obs.calibration?.calibration_status ?? "uncalibrated"
                );
                return (
                  <div key={obs.id} className="break-inside-avoid space-y-3 border border-[#DFD5C5] p-4">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#350D18]">
                        Observation {idx + 1} ({obs.id}) · Run {mr?.id || "N/A"}
                      </span>
                      <StatusBadge state={mr?.execution_status === "completed" ? "VERIFIED" : "WATCH"} labelOverride={mr?.execution_status || "unavailable"} />
                    </div>
                    <div className="grid gap-3 sm:grid-cols-3">
                      {["orig", "mask", "overlay"].map((k) => {
                        const src = imageMap[obs.id]?.[k as "orig" | "mask" | "overlay"];
                        return (
                          <div key={k} className="border border-[#DFD5C5] bg-[#F6F2E9] p-2 text-center">
                            <p className="mb-1 text-[10px] font-semibold uppercase text-[#6B5B53]">{k}</p>
                            {src ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src={src} alt={`${k} artifact`} className="mx-auto max-h-32 object-contain bg-[#211A16]" />
                            ) : (
                              <div className="flex h-24 items-center justify-center text-[11px] text-[#6B5B53]">Unavailable</div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                    <div className="grid grid-cols-3 gap-2 text-xs">
                      <div className="bg-[#F6F2E9] p-2.5">
                        <p className="font-bold text-[#350D18] tabular-nums">
                          {mr?.pixel_area != null ? formatPixelArea(mr.pixel_area) : "Unavailable"}
                        </p>
                        <p className="text-[10px] text-[#6B5B53]">PIXEL AREA</p>
                      </div>
                      <div className="bg-[#F6F2E9] p-2.5">
                        <p className="font-bold text-[#350D18] tabular-nums">{area.primary}</p>
                        <p className="text-[10px] text-[#6B5B53]">CALIBRATED AREA</p>
                      </div>
                      <div className="bg-[#F6F2E9] p-2.5">
                        <p className="font-bold text-[#350D18]">{mr?.model_version || "N/A"}</p>
                        <p className="text-[10px] text-[#6B5B53]">MODEL VERSION</p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </section>

            {/* PAGE 4: 03 | LONGITUDINAL OBSERVATION */}
            <section className="break-before-page space-y-4 border-t border-[#DFD5C5] pt-6">
              <h3 className="text-lg font-bold text-[#350D18]">03 | Longitudinal Observation</h3>
              {segmentedRuns.length < 2 ? (
                <div className="border border-dashed border-[#DFD5C5] bg-[#F6F2E9] p-5 text-xs text-[#6B5B53]">
                  {segmentedRuns.length === 1
                    ? "Only 1 segmented observation is available; at least 2 comparable observations are required to plot a longitudinal trajectory."
                    : "No segmented pixel-area measurements are available yet for this wound."}
                </div>
              ) : (
                <div className="border border-[#DFD5C5] bg-[#F6F2E9] p-4 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-bold text-[#350D18]">
                      Observed Wound Pixel Area vs. Illustrative Reference Trajectory
                    </p>
                    <div className="flex items-center gap-4 text-[10px] text-[#6B5B53]">
                      <span className="inline-flex items-center gap-1.5">
                        <span className="inline-block h-0.5 w-4 bg-[#B85E46]" />
                        Observed Area (px²)
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="inline-block h-0.5 w-4 border-t-2 border-dashed border-[#78836B]" />
                        Illustrative Reference (Not Patient Data)
                      </span>
                    </div>
                  </div>
                  <svg viewBox="0 0 600 190" className="h-48 w-full bg-white border border-[#DFD5C5]">
                    {(() => {
                      const baselinePx = segmentedRuns[0]?.model_run?.pixel_area || 1;
                      const maxPx = Math.max(...segmentedRuns.map((r) => r.model_run?.pixel_area || 0), baselinePx, 1);
                      const pts = segmentedRuns.map((r, i) => {
                        const x = 65 + (i / Math.max(1, segmentedRuns.length - 1)) * 495;
                        const y = 145 - ((r.model_run?.pixel_area || 0) / maxPx) * 110;
                        return { x, y, r };
                      });
                      const refPts = segmentedRuns.map((_, i) => {
                        const t = i / Math.max(1, segmentedRuns.length - 1);
                        const refVal = baselinePx * Math.max(0.25, 1 - 0.65 * t);
                        const x = 65 + t * 495;
                        const y = 145 - (refVal / maxPx) * 110;
                        return `${x},${y}`;
                      });
                      return (
                        <>
                          {/* Y-axis & grid */}
                          <line x1="65" y1="25" x2="65" y2="145" stroke="#DFD5C5" strokeWidth="1" />
                          <line x1="65" y1="145" x2="570" y2="145" stroke="#DFD5C5" strokeWidth="1" />
                          <text x="12" y="88" fontSize="9" fill="#6B5B53" transform="rotate(-90 12 88)" textAnchor="middle">
                            Area (px²)
                          </text>
                          <text x="58" y="34" fontSize="8" fill="#6B5B53" textAnchor="end">{Math.round(maxPx).toLocaleString()}</text>
                          <text x="58" y="147" fontSize="8" fill="#6B5B53" textAnchor="end">0</text>
                          {/* Illustrative reference line */}
                          <polyline
                            fill="none"
                            stroke="#78836B"
                            strokeWidth="2"
                            strokeDasharray="5 4"
                            points={refPts.join(" ")}
                          />
                          {/* Observed trajectory */}
                          <polyline
                            fill="none"
                            stroke="#B85E46"
                            strokeWidth="2.5"
                            points={pts.map((p) => `${p.x},${p.y}`).join(" ")}
                          />
                          {pts.map((p, idx) => (
                            <g key={p.r.id}>
                              <circle cx={p.x} cy={p.y} r="4" fill="#350D18" />
                              <text x={p.x} y="162" fontSize="8" fill="#6B5B53" textAnchor="middle">
                                V{idx + 1} ({formatShortDate(p.r.capture_timestamp)})
                              </text>
                            </g>
                          ))}
                          <text x="315" y="180" fontSize="9" fill="#6B5B53" textAnchor="middle">
                            Observation Visit &amp; Date (X-Axis)
                          </text>
                        </>
                      );
                    })()}
                  </svg>
                  <p className="text-[10px] text-[#6B5B53]">
                    Note: The dashed green curve is an illustrative reference trajectory anchored to Visit 1 for visual comparison only. It does not represent a clinical prognosis or real patient cohort.
                  </p>
                </div>
              )}
            </section>

            {/* PAGE 5 & 6: SUMMARY & LIMITATIONS */}
            <section className="break-inside-avoid space-y-3 border-t border-[#DFD5C5] pt-6 text-xs text-[#6B5B53]">
              <h3 className="text-lg font-bold text-[#350D18]">04 | Summary, Limitations &amp; Notice</h3>
              <p>
                <strong>Important Notice:</strong> This report summarizes records available in WoundTrack Edge at generation
                time ({new Date().toISOString()}). AI outputs are research-support information, not a diagnosis.
              </p>
              <p className="text-center font-semibold text-[#350D18]">
                WOUNDTRACK EDGE | Observe. Analyze. Track. Review.
              </p>
            </section>
          </div>
        )}
      </div>
    </AppShell>
  );
}

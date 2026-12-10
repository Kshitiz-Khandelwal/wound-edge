"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CalendarClock,
  Camera,
  ClipboardCheck,
  RefreshCw,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import {
  Alert,
  DataTable,
  EmptyState,
  MetricCard,
  PrototypeBanner,
  Skeleton,
  StatusBadge,
} from "@/components/ui/primitives";
import { ImageCanvas } from "@/components/wound/ImageCanvas";
import { AreaChart, AssessmentSummary } from "@/components/wound/WoundWidgets";
import { DEMO_PATIENTS, fetchObservations } from "@/lib/api";
import {
  formatAreaDelta,
  formatConfidencePercent,
  formatPhysicalArea,
  formatShortDate,
} from "@/lib/format";
import { useWorkspaceRole } from "@/lib/role-context";
import type { DataSourceMeta, ObservationRecord } from "@/lib/types";

export default function DashboardPage() {
  const { role } = useWorkspaceRole();
  const [observations, setObservations] = useState<ObservationRecord[]>([]);
  const [meta, setMeta] = useState<DataSourceMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchObservations();
      setObservations(res.items);
      setMeta(res.meta);
    } catch {
      setError("Unable to load observations from the API.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    fetchObservations()
      .then((res) => {
        if (!active) return;
        setObservations(res.items);
        setMeta(res.meta);
      })
      .catch(() => {
        if (!active) return;
        setError("Unable to load observations from the API.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const attentionQueue = observations.filter(
    (o) => o.needsReviewer || o.state === "WATCH" || o.state === "REVIEW"
  );
  const latest = observations[0] || null;

  // Patient View: scoped to own pseudonymous record (PT-0104) with plain language
  const patientObservations = observations.filter(
    (o) => o.patientId === "PT-0104"
  );
  const patientLatest = patientObservations[0] || null;

  return (
    <AppShell
      title={role === "doctor" ? "Reviewer Dashboard" : "My Wound Journal"}
      context={
        meta
          ? `${meta.label} · Last updated ${meta.lastUpdated}`
          : "Loading workspace..."
      }
      action={
        <Link
          href="/assessment"
          className="inline-flex min-h-[44px] items-center gap-2 rounded-[10px] bg-[#B85E46] px-4 text-sm font-semibold text-[#FFFFFF] transition-ui hover:bg-[#934632]"
        >
          <Camera size={16} aria-hidden="true" />
          <span>{role === "doctor" ? "New assessment" : "Add photo"}</span>
        </Link>
      }
    >
      <div className="space-y-6">
        <PrototypeBanner compact />

        {meta?.mode === "demo_fallback" && (
          <Alert
            variant="warning"
            title="DEMO DATA — NOT CONNECTED TO LIVE BACKEND"
            action={
              <button
                type="button"
                onClick={load}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[10px] border border-[#DFD5C5] bg-[#FFFFFF] px-3 text-xs font-semibold text-[#30241F] hover:bg-[#EFE7DA]"
              >
                <RefreshCw size={14} />
                <span>Retry API</span>
              </button>
            }
          >
            Backend API is currently offline; displaying internally consistent
            sample records.
          </Alert>
        )}

        {error && (
          <Alert
            variant="error"
            title="Dashboard load error"
            action={
              <button
                type="button"
                onClick={load}
                className="min-h-[44px] rounded-[10px] bg-[#B42318] px-3 text-xs font-semibold text-white"
              >
                Retry
              </button>
            }
          >
            {error}
          </Alert>
        )}

        {/* PATIENT / USER VIEW */}
        {role === "patient" ? (
          <div className="space-y-6">
            <section className="rounded-[12px] border border-[#DFD5C5] bg-[#FFFFFF] p-6">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#B85E46]">
                Welcome · Subject PT-0104
              </p>
              <h2 className="font-editorial mt-1 text-2xl font-bold text-[#30241F]">
                Your wound observation log
              </h2>
              <p className="mt-2 max-w-2xl text-sm text-[#6B5B53]">
                This journal helps you and your care team keep consistent
                photographs across visits. It does not replace medical advice or
                diagnosis.
              </p>

              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <div className="rounded-[10px] border border-[#DFD5C5] bg-[#F6F2E9] p-4">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#6B5B53]">
                    <CalendarClock size={15} className="text-[#B85E46]" />
                    <span>Next suggested check-in</span>
                  </div>
                  <p className="mt-1.5 text-lg font-bold text-[#30241F]">
                    06 Oct 2026
                  </p>
                  <p className="mt-1 text-xs text-[#6B5B53]">
                    Take a photo in bright, even lighting from a similar angle.
                  </p>
                </div>

                <div className="rounded-[10px] border border-[#DFD5C5] bg-[#F6F2E9] p-4">
                  <p className="text-xs font-semibold text-[#6B5B53]">
                    Latest recorded visit
                  </p>
                  <p className="mt-1.5 text-lg font-bold text-[#30241F]">
                    {patientLatest
                      ? formatShortDate(patientLatest.date)
                      : "No visits yet"}
                  </p>
                  <p className="mt-1 text-xs text-[#6B5B53]">
                    {patientLatest
                      ? "Saved in your observation history for reviewer check."
                      : "Upload your first photograph to begin."}
                  </p>
                </div>
              </div>
            </section>

            <div className="grid gap-6 lg:grid-cols-12">
              <div className="rounded-[12px] border border-[#DFD5C5] bg-[#FFFFFF] p-5 lg:col-span-7">
                <h3 className="text-base font-bold text-[#30241F]">
                  Your recent check-ins
                </h3>
                {patientObservations.length === 0 ? (
                  <div className="mt-4">
                    <EmptyState
                      icon={<Camera size={22} />}
                      title="No observations yet"
                      description="Create your first wound observation to begin tracking changes."
                      action={
                        <Link
                          href="/assessment"
                          className="inline-flex min-h-[44px] items-center rounded-[10px] bg-[#B85E46] px-4 text-sm font-semibold text-white"
                        >
                          Add first photo
                        </Link>
                      }
                    />
                  </div>
                ) : (
                  <ul className="mt-4 space-y-2.5">
                    {patientObservations.map((obs) => (
                      <li
                        key={obs.id}
                        className="flex items-center justify-between gap-3 rounded-[10px] border border-[#DFD5C5] bg-[#FAF7F2] p-3.5"
                      >
                        <div>
                          <p className="text-sm font-semibold text-[#30241F]">
                            {formatShortDate(obs.date)}
                          </p>
                          <p className="text-xs text-[#6B5B53]">
                            {obs.imageLabel}
                          </p>
                        </div>
                        <StatusBadge
                          state={obs.state}
                          labelOverride={
                            obs.needsReviewer ? "Awaiting review" : "Recorded"
                          }
                        />
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="rounded-[12px] border border-[#DFD5C5] bg-[#FFFFFF] p-5 lg:col-span-5">
                <h3 className="text-base font-bold text-[#30241F]">
                  Observed area trend
                </h3>
                <p className="mt-1 text-xs text-[#6B5B53]">
                  Shared with your reviewer for longitudinal follow-up.
                </p>
                <div className="mt-4">
                  <AreaChart observations={patientObservations} />
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* DOCTOR / REVIEWER VIEW */
          <>
            {/* 1. Summary Row: Max 4 meaningful cards */}
            <section aria-labelledby="metrics-heading">
              <h2 id="metrics-heading" className="sr-only">
                Clinical reviewer summary
              </h2>
              {loading ? (
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  {[1, 2, 3, 4].map((i) => (
                    <Skeleton key={i} className="h-32 w-full" />
                  ))}
                </div>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  <MetricCard
                    label="Total patients"
                    value={String(DEMO_PATIENTS.length)}
                    unit="subjects"
                    source={meta?.label}
                    lastUpdated={meta?.lastUpdated}
                  />
                  <MetricCard
                    label="Active wounds"
                    value={String(
                      DEMO_PATIENTS.reduce((acc, p) => acc + p.activeWounds, 0)
                    )}
                    unit="tracked"
                    source={meta?.label}
                    lastUpdated={meta?.lastUpdated}
                  />
                  <MetricCard
                    label="Assessments"
                    value={String(observations.length)}
                    unit="recorded"
                    source={meta?.label}
                    lastUpdated={meta?.lastUpdated}
                  />
                  <MetricCard
                    label="Follow-ups due"
                    value={String(attentionQueue.length)}
                    unit="needs review"
                    source={meta?.label}
                    lastUpdated={meta?.lastUpdated}
                  />
                </div>
              )}
            </section>

            {/* 2. Primary Content: Recent Assessments + Follow-ups Requiring Attention */}
            <div className="grid gap-6 xl:grid-cols-12">
              <section className="space-y-3 xl:col-span-7">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold text-[#30241F]">
                    Recent assessments
                  </h2>
                  <Link
                    href="/patients"
                    className="text-xs font-semibold text-[#934632] hover:underline"
                  >
                    View all subjects
                  </Link>
                </div>
                {loading ? (
                  <Skeleton className="h-56 w-full" />
                ) : (
                  <DataTable
                    rows={observations}
                    keyExtractor={(r) => r.id}
                    emptyState={
                      <EmptyState
                        icon={<ClipboardCheck size={22} />}
                        title="No observations yet"
                        description="Create your first wound observation to begin tracking changes."
                      />
                    }
                    columns={[
                      {
                        key: "id",
                        header: "Observation",
                        render: (r) => (
                          <span className="font-semibold tabular-nums">
                            {r.id}
                          </span>
                        ),
                      },
                      {
                        key: "subject",
                        header: "Subject / Wound",
                        render: (r) => (
                          <span className="tabular-nums">
                            {r.patientId} · {r.woundId}
                          </span>
                        ),
                      },
                      {
                        key: "date",
                        header: "Date",
                        render: (r) => (
                          <span className="tabular-nums">
                            {formatShortDate(r.date)}
                          </span>
                        ),
                      },
                      {
                        key: "area",
                        header: "Area",
                        align: "right",
                        render: (r) =>
                          formatPhysicalArea(r.areaCm2, r.calibrationStatus)
                            .primary,
                      },
                      {
                        key: "state",
                        header: "Status",
                        render: (r) => <StatusBadge state={r.state} />,
                      },
                    ]}
                  />
                )}
              </section>

              <section className="space-y-3 xl:col-span-5">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold text-[#30241F]">
                    Follow-ups requiring attention
                  </h2>
                  <Link
                    href="/review"
                    className="text-xs font-semibold text-[#934632] hover:underline"
                  >
                    Open review queue
                  </Link>
                </div>

                {loading ? (
                  <Skeleton className="h-48 w-full" />
                ) : attentionQueue.length === 0 ? (
                  <EmptyState
                    icon={<ClipboardCheck size={22} />}
                    title="Queue is clear"
                    description="No observations are currently flagged for reviewer attention."
                  />
                ) : (
                  <div className="space-y-3">
                    {attentionQueue.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-3 rounded-[12px] border border-[#DFD5C5] bg-[#FFFFFF] p-4"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-bold text-[#30241F]">
                              {item.patientId} · {item.woundId}
                            </span>
                            <StatusBadge state={item.state} />
                          </div>
                          <p className="mt-1 text-xs text-[#6B5B53] tabular-nums">
                            {item.id} · {formatShortDate(item.date)} ·{" "}
                            {
                              formatPhysicalArea(
                                item.areaCm2,
                                item.calibrationStatus
                              ).primary
                            }
                          </p>
                        </div>
                        <Link
                          href="/review"
                          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[10px] border border-[#DFD5C5] bg-[#FAF7F2] px-3 text-xs font-semibold text-[#30241F] hover:bg-[#EFE7DA]"
                        >
                          <span>Review</span>
                          <ArrowRight size={14} />
                        </Link>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>

            {/* 3. Secondary Content: Trend + Latest Image Analysis */}
            <div className="grid gap-6 xl:grid-cols-12">
              <section className="rounded-[12px] border border-[#DFD5C5] bg-[#FFFFFF] p-5 xl:col-span-7">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-base font-bold text-[#30241F]">
                      Observed area over time
                    </h2>
                    <p className="text-xs text-[#6B5B53]">
                      Calibrated cm² measurements across visits (delta{" "}
                      {latest ? formatAreaDelta(latest.parPercent) : "—"})
                    </p>
                  </div>
                  <Link
                    href="/follow-up"
                    className="text-xs font-semibold text-[#934632] hover:underline"
                  >
                    Compare visits
                  </Link>
                </div>
                <AreaChart observations={observations} />
              </section>

              <section className="space-y-4 xl:col-span-5">
                {latest && (
                  <>
                    <ImageCanvas
                      caption={`Latest capture (${latest.id}) · Segmentation confidence: ${formatConfidencePercent(
                        latest.confidence
                      )} (model confidence, not a diagnosis)`}
                    />
                    <AssessmentSummary observation={latest} />
                  </>
                )}
              </section>
            </div>
          </>
        )}
      </div>
    </AppShell>
  );
}

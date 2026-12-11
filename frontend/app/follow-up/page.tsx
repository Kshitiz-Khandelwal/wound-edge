"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Calendar, MapPin } from "lucide-react";
import {
  BackendErrorPanel,
  BandageLoader,
} from "@/components/feedback/BandageLoader";
import { AppShell } from "@/components/layout/AppShell";
import {
  EmptyState,
  PrototypeBanner,
  StatusBadge,
} from "@/components/ui/primitives";
import {
  ApiError,
  fetchNearbyProviders,
  fetchObservations,
  fetchPatientWounds,
  fetchWoundSchedule,
} from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import {
  DEMO_OBSERVATIONS,
  DEMO_SCHEDULE,
  DEMO_WOUNDS,
} from "@/lib/demo-fixtures";
import { formatShortDate } from "@/lib/format";
import type {
  ObservationDetail,
  ProviderEntry,
  WoundScheduleResponse,
  WoundSummary,
} from "@/lib/types";

export default function FollowUpPage() {
  const { user, isDemoMode } = useAuth();
  const [wounds, setWounds] = useState<WoundSummary[]>([]);
  const [selectedWoundId, setSelectedWoundId] = useState("");
  const [schedule, setSchedule] = useState<WoundScheduleResponse | null>(null);
  const [observations, setObservations] = useState<ObservationDetail[]>([]);
  const [providers, setProviders] = useState<ProviderEntry[]>([]);
  const [radiusKm, setRadiusKm] = useState(10);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    if (!user) return;
    if (isDemoMode) {
      setWounds(DEMO_WOUNDS);
      const wid = selectedWoundId || DEMO_WOUNDS[0]?.id || "";
      setSelectedWoundId(wid);
      setSchedule(DEMO_SCHEDULE);
      setObservations(DEMO_OBSERVATIONS.filter((o) => o.wound_id === wid));
      return;
    }
    setLoading(true);
    setError(null);
    try {
      if (user.patient_id) {
        const wRes = await fetchPatientWounds(user.patient_id);
        setWounds(wRes.items);
        const wid = selectedWoundId || wRes.items[0]?.id || "";
        setSelectedWoundId(wid);
        if (wid) {
          const [sched, obs] = await Promise.all([
            fetchWoundSchedule(wid),
            fetchObservations({ wound_id: wid, limit: 20 }),
          ]);
          setSchedule(sched);
          setObservations(obs.items);
        }
      } else {
        const obs = await fetchObservations({ limit: 20 });
        setObservations(obs.items);
      }
      try {
        const prov = await fetchNearbyProviders({
          lat: 13.1339,
          lon: 77.5681,
          radius_km: radiusKm,
        });
        setProviders(prov.items);
      } catch {
        setProviders([]);
      }
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Unable to load follow-up schedule."
      );
    } finally {
      setLoading(false);
    }
  }, [user, isDemoMode, selectedWoundId, radiusKm]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  if (!user) {
    return (
      <AppShell title="Follow-up & Schedule" context="Sign in required">
        <div className="rounded-[12px] border border-[#DFD5C5] bg-[#FFFFFF] p-6 text-sm text-[#6B5B53]">
          Please{" "}
          <Link href="/login" className="font-semibold text-[#934632] underline">
            sign in
          </Link>{" "}
          to view observation schedules and same-wound history.
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell
      title="Follow-up & Calendar"
      context="Same-wound observation schedule, longitudinal timeline, and nearby directory"
    >
      <div className="space-y-6">
        <PrototypeBanner compact />
        {error && (
          <BackendErrorPanel message={error} onRetry={() => void loadData()} />
        )}
        {loading && <BandageLoader label="Loading schedule & history…" />}

        {wounds.length > 0 && (
          <div className="max-w-sm">
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#6B5B53]">
              Active wound
              <select
                value={selectedWoundId}
                onChange={(e) => setSelectedWoundId(e.target.value)}
                className="mt-1.5 min-h-[42px] w-full rounded-[10px] border border-[#DFD5C5] bg-[#FFFFFF] px-3 text-sm font-medium text-[#30241F]"
              >
                {wounds.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Observation Calendar & Schedule */}
          <section className="rounded-[12px] border border-[#DFD5C5] bg-[#FFFFFF] p-5 space-y-4 lg:col-span-6">
            <div className="flex items-center justify-between">
              <h2 className="font-editorial text-base font-bold text-[#30241F]">
                Observation schedule
              </h2>
              <Calendar size={18} className="text-[#B85E46]" />
            </div>

            {!schedule || !schedule.configured ? (
              <p className="text-sm text-[#6B5B53]">
                {schedule?.message || "Observation schedule not configured."}
              </p>
            ) : (
              <div className="space-y-3">
                <p className="text-xs text-[#6B5B53]">
                  Protocol:{" "}
                  <strong className="text-[#30241F]">
                    Every {schedule.schedule?.interval_days} days
                  </strong>{" "}
                  · Next due:{" "}
                  <strong className="text-[#30241F] tabular-nums">
                    {schedule.next_due_date
                      ? formatShortDate(schedule.next_due_date)
                      : "—"}
                  </strong>
                </p>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {(schedule.slots ?? []).map((slot) => (
                    <div
                      key={slot.date}
                      className="rounded-[10px] border border-[#DFD5C5] bg-[#FAF7F2] p-2.5 text-xs"
                    >
                      <p className="font-semibold text-[#30241F] tabular-nums">
                        {formatShortDate(slot.date)}
                      </p>
                      <div className="mt-1.5">
                        <StatusBadge
                          state={
                            slot.status === "completed"
                              ? "VERIFIED"
                              : slot.status === "overdue"
                              ? "REVIEW"
                              : "WATCH"
                          }
                          labelOverride={slot.status}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* Same-Wound History */}
          <section className="rounded-[12px] border border-[#DFD5C5] bg-[#FFFFFF] p-5 space-y-3 lg:col-span-6">
            <h2 className="font-editorial text-base font-bold text-[#30241F]">
              Same-wound observation history
            </h2>
            {observations.length === 0 ? (
              <EmptyState
                icon={<Calendar size={20} />}
                title="No observations for this wound"
                description="Submit an observation to start longitudinal tracking."
              />
            ) : (
              <div className="divide-y divide-[#EFE7DA]">
                {observations.map((obs) => (
                  <div
                    key={obs.id}
                    className="flex items-center justify-between gap-2 py-2.5 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-[#30241F] tabular-nums">
                        {formatShortDate(obs.capture_timestamp)}
                      </p>
                      <p className="text-[#6B5B53]">
                        Model: {obs.model_run?.execution_status ?? "unavailable"}
                      </p>
                    </div>
                    <Link
                      href={`/analysis/${obs.id}`}
                      className="font-semibold text-[#934632] hover:underline"
                    >
                      Open
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Nearby Medical Provider Directory */}
        <section className="rounded-[12px] border border-[#DFD5C5] bg-[#FFFFFF] p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-editorial text-base font-bold text-[#30241F]">
                Nearby medical provider directory (Informational only)
              </h2>
              <p className="text-xs text-[#6B5B53]">
                Default center: BMS Institute of Technology and Management,
                Avalahalli, Yelahanka, Bengaluru 560119
              </p>
            </div>
            <label className="flex items-center gap-2 text-xs font-semibold text-[#30241F]">
              <span>Radius</span>
              <select
                value={radiusKm}
                onChange={(e) => setRadiusKm(Number(e.target.value))}
                className="min-h-[36px] rounded-[8px] border border-[#DFD5C5] bg-[#FFFFFF] px-2"
              >
                <option value={5}>5 km</option>
                <option value={10}>10 km</option>
                <option value={20}>20 km</option>
              </select>
            </label>
          </div>

          {providers.length === 0 ? (
            <div className="flex items-center gap-2 rounded-[10px] border border-[#DFD5C5] bg-[#FAF7F2] p-4 text-xs text-[#6B5B53]">
              <MapPin size={15} className="shrink-0 text-[#B85E46]" />
              <span>
                No verified provider listings returned from backend directory
                endpoint for this radius.
              </span>
            </div>
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              {providers.map((prov) => (
                <div
                  key={prov.id}
                  className="rounded-[10px] border border-[#DFD5C5] bg-[#FAF7F2] p-3 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-bold text-[#30241F]">{prov.name}</p>
                    <span className="tabular-nums text-[#6B5B53]">
                      ~{prov.distance_km.toFixed(1)} km (straight-line)
                    </span>
                  </div>
                  <p className="text-[#6B5B53]">
                    {prov.category} · {prov.address}
                  </p>
                  <p className="text-[11px] text-[#6B5B53]">
                    Source: {prov.source} · Status: {prov.listing_status}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
}

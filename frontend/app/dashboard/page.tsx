"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Camera,
  CheckSquare,
  LogIn,
  Plus,
  UserPlus,
  Users,
} from "lucide-react";
import {
  BackendErrorPanel,
  BandageLoader,
} from "@/components/feedback/BandageLoader";
import { AppShell } from "@/components/layout/AppShell";
import {
  Dialog,
  EmptyState,
  MetricCard,
  PrototypeBanner,
  StatusBadge,
} from "@/components/ui/primitives";
import {
  ApiError,
  createWound,
  fetchObservations,
  fetchPatients,
  fetchPatientWounds,
} from "@/lib/api";
import { isReviewerRole, useAuth } from "@/lib/auth-context";
import {
  DEMO_OBSERVATIONS,
  DEMO_PATIENTS,
  DEMO_WOUNDS,
} from "@/lib/demo-fixtures";
import { formatShortDate } from "@/lib/format";
import type {
  ObservationDetail,
  PatientSummary,
  WoundSummary,
} from "@/lib/types";

export default function DashboardPage() {
  const router = useRouter();
  const { user, loading: authLoading, isDemoMode, enterDemoMode } = useAuth();

  const [wounds, setWounds] = useState<WoundSummary[]>([]);
  const [observations, setObservations] = useState<ObservationDetail[]>([]);
  const [patients, setPatients] = useState<PatientSummary[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [newWoundOpen, setNewWoundOpen] = useState(false);
  const [woundLabel, setWoundLabel] = useState("");
  const [woundSite, setWoundSite] = useState("");
  const [creatingWound, setCreatingWound] = useState(false);

  const loadWorkspace = useCallback(async () => {
    if (!user) return;
    if (isDemoMode) {
      setWounds(DEMO_WOUNDS);
      setObservations(DEMO_OBSERVATIONS);
      setPatients(DEMO_PATIENTS);
      setError(null);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      if (isReviewerRole(user.role)) {
        const [pts, obs] = await Promise.all([
          fetchPatients({ limit: 50 }),
          fetchObservations({ limit: 25 }),
        ]);
        setPatients(pts.items);
        setObservations(obs.items);
      } else if (user.patient_id) {
        const [wRes, obsRes] = await Promise.all([
          fetchPatientWounds(user.patient_id),
          fetchObservations({ patient_id: user.patient_id, limit: 25 }),
        ]);
        setWounds(wRes.items);
        setObservations(obsRes.items);
      }
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Unable to load workspace data from backend."
      );
    } finally {
      setLoading(false);
    }
  }, [user, isDemoMode]);

  useEffect(() => {
    void loadWorkspace();
  }, [loadWorkspace]);

  const handleCreateWound = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!woundLabel.trim() || !woundSite.trim()) return;
    setCreatingWound(true);
    try {
      if (isDemoMode) {
        const created: WoundSummary = {
          id: `demo-wd-${Date.now()}`,
          patient_id: user?.patient_id ?? "demo-pt-0104",
          label: woundLabel.trim(),
          anatomical_site: woundSite.trim(),
          onset_date: null,
          onset_source: "unknown",
          onset_precision: "unknown",
          baseline_observation_id: null,
          status: "active",
          created_at: new Date().toISOString(),
          observation_count: 0,
        };
        setWounds((prev) => [created, ...prev]);
      } else {
        const created = await createWound({
          label: woundLabel.trim(),
          anatomical_site: woundSite.trim(),
          onset_source: "unknown",
          onset_precision: "unknown",
        });
        setWounds((prev) => [created, ...prev]);
      }
      setWoundLabel("");
      setWoundSite("");
      setNewWoundOpen(false);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Unable to create wound record."
      );
    } finally {
      setCreatingWound(false);
    }
  };

  if (authLoading) {
    return (
      <AppShell title="Workspace" context="Verifying session…">
        <BandageLoader label="Checking authenticated session…" />
      </AppShell>
    );
  }

  if (!user) {
    return (
      <AppShell
        title="Workspace sign-in required"
        context="Sign in or create a patient account to access protected records"
      >
        <div className="mx-auto max-w-xl space-y-5 rounded-[12px] border border-[#DFD5C5] bg-[#FFFFFF] p-6">
          <PrototypeBanner compact />
          <h2 className="font-editorial text-xl font-bold text-[#30241F]">
            Welcome to WoundTrack Edge
          </h2>
          <p className="text-sm text-[#6B5B53]">
            Patient and reviewer records are protected by backend
            authentication. Sign in to connect to the live System B API, or
            explicitly enter Demo Mode to preview the UI offline.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/login"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-[10px] bg-[#B85E46] px-4 text-sm font-semibold text-white hover:bg-[#934632]"
            >
              <LogIn size={16} />
              <span>Sign in</span>
            </Link>
            <Link
              href="/register"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-[10px] border border-[#DFD5C5] bg-[#FFFFFF] px-4 text-sm font-semibold text-[#30241F] hover:bg-[#EFE7DA]"
            >
              <UserPlus size={16} />
              <span>Patient registration</span>
            </Link>
          </div>
          <div className="border-t border-[#DFD5C5] pt-4">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#6B5B53]">
              Offline UI Preview (Demo Mode)
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => enterDemoMode("patient")}
                className="min-h-[38px] rounded-[10px] border border-[#DFD5C5] bg-[#FAF7F2] px-3 text-xs font-semibold text-[#30241F] hover:bg-[#EFE7DA]"
              >
                Preview as Patient
              </button>
              <button
                type="button"
                onClick={() => enterDemoMode("reviewer")}
                className="min-h-[38px] rounded-[10px] border border-[#DFD5C5] bg-[#FAF7F2] px-3 text-xs font-semibold text-[#30241F] hover:bg-[#EFE7DA]"
              >
                Preview as Reviewer
              </button>
            </div>
          </div>
        </div>
      </AppShell>
    );
  }

  const isReviewer = isReviewerRole(user.role);
  const pendingReviews = observations.filter(
    (o) => o.review_status === "pending" || o.review_status === "flagged"
  );

  return (
    <AppShell
      title={isReviewer ? "Reviewer Dashboard" : "My Wound Journal"}
      context={
        isDemoMode
          ? "Explicit Demo Mode (offline fixtures)"
          : `Signed in as ${user.display_name || user.email}`
      }
      action={
        isReviewer ? (
          <Link
            href="/patients"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-[10px] bg-[#B85E46] px-4 text-sm font-semibold text-white hover:bg-[#934632]"
          >
            <Users size={16} />
            <span>Patient directory</span>
          </Link>
        ) : (
          <Link
            href="/assessment"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-[10px] bg-[#B85E46] px-4 text-sm font-semibold text-white hover:bg-[#934632]"
          >
            <Camera size={16} />
            <span>New observation</span>
          </Link>
        )
      }
    >
      <div className="space-y-6">
        <PrototypeBanner compact />

        {error && (
          <BackendErrorPanel
            message={error}
            onRetry={() => void loadWorkspace()}
            onEnterDemo={
              !isDemoMode
                ? () => enterDemoMode(isReviewer ? "reviewer" : "patient")
                : undefined
            }
          />
        )}

        {loading && <BandageLoader label="Loading records from backend…" />}

        {!loading && !isReviewer && (
          <>
            <section className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-editorial text-lg font-bold text-[#30241F]">
                  Tracked wounds
                </h2>
                <button
                  type="button"
                  onClick={() => setNewWoundOpen(true)}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[10px] border border-[#DFD5C5] bg-[#FFFFFF] px-3 text-xs font-semibold text-[#30241F] hover:bg-[#EFE7DA]"
                >
                  <Plus size={14} />
                  <span>Add wound</span>
                </button>
              </div>

              {wounds.length === 0 ? (
                <EmptyState
                  icon={<Camera size={20} />}
                  title="No wounds registered yet"
                  description="Add a wound site (your study IDs are managed automatically by the backend) to begin submitting observations."
                  action={
                    <button
                      type="button"
                      onClick={() => setNewWoundOpen(true)}
                      className="min-h-[44px] rounded-[10px] bg-[#B85E46] px-4 text-sm font-semibold text-white"
                    >
                      Register first wound
                    </button>
                  }
                />
              ) : (
                <div className="grid gap-4 md:grid-cols-2">
                  {wounds.map((w) => (
                    <div
                      key={w.id}
                      className="rounded-[12px] border border-[#DFD5C5] bg-[#FFFFFF] p-4 space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="text-base font-bold text-[#30241F]">
                            {w.label}
                          </h3>
                          <p className="text-xs text-[#6B5B53]">
                            Site: {w.anatomical_site}
                          </p>
                        </div>
                        <StatusBadge
                          state={w.status === "active" ? "VERIFIED" : "OFFLINE"}
                          labelOverride={w.status}
                        />
                      </div>
                      <p className="text-xs text-[#6B5B53] tabular-nums">
                        Onset:{" "}
                        {w.onset_date
                          ? `${formatShortDate(w.onset_date)} (${w.onset_source})`
                          : "Unknown (first documented observation used as baseline)"}
                      </p>
                      <div className="flex items-center justify-between pt-2 border-t border-[#EFE7DA]">
                        <span className="text-xs text-[#6B5B53] tabular-nums">
                          {w.observation_count ?? 0} observation(s)
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            router.push(`/assessment?woundId=${w.id}`)
                          }
                          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-[8px] bg-[#B85E46] px-3 text-xs font-semibold text-white hover:bg-[#934632]"
                        >
                          <Camera size={13} />
                          <span>Submit photo</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="space-y-3">
              <h2 className="font-editorial text-lg font-bold text-[#30241F]">
                Recent observations
              </h2>
              {observations.length === 0 ? (
                <EmptyState
                  icon={<Camera size={20} />}
                  title="No observations submitted yet"
                  description="Capture or upload an RGB photograph for one of your wounds."
                />
              ) : (
                <div className="grid gap-3 md:grid-cols-3">
                  {observations.slice(0, 6).map((obs) => (
                    <Link
                      key={obs.id}
                      href={`/analysis/${obs.id}`}
                      className="rounded-[12px] border border-[#DFD5C5] bg-[#FFFFFF] p-4 transition-ui hover:border-[#B85E46]"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[#30241F] tabular-nums">
                          {formatShortDate(obs.capture_timestamp)}
                        </span>
                        <StatusBadge
                          state={
                            obs.review_status === "reviewed"
                              ? "NORMAL"
                              : "WATCH"
                          }
                          labelOverride={obs.review_status}
                        />
                      </div>
                      <p className="mt-2 text-xs text-[#6B5B53]">
                        Model status:{" "}
                        <strong className="text-[#30241F]">
                          {obs.model_run?.execution_status ?? "unavailable"}
                        </strong>
                      </p>
                      {obs.is_retrospective && (
                        <p className="mt-1 text-[11px] font-medium text-[#A66B16]">
                          Retrospective upload
                        </p>
                      )}
                    </Link>
                  ))}
                </div>
              )}
            </section>
          </>
        )}

        {!loading && isReviewer && (
          <>
            <div className="grid gap-4 sm:grid-cols-3">
              <MetricCard
                label="Assigned patients"
                value={String(patients.length)}
                source="Live patient directory"
              />
              <MetricCard
                label="Awaiting review"
                value={String(pendingReviews.length)}
                source="Observation queue"
              />
              <MetricCard
                label="Total observations"
                value={String(observations.length)}
                source="Recent window"
              />
            </div>

            <section className="rounded-[12px] border border-[#DFD5C5] bg-[#FFFFFF] p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-editorial text-lg font-bold text-[#30241F]">
                  Observations awaiting review
                </h2>
                <Link
                  href="/review"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#934632] hover:underline"
                >
                  <CheckSquare size={14} />
                  <span>Open review workspace</span>
                </Link>
              </div>
              {pendingReviews.length === 0 ? (
                <p className="text-sm text-[#6B5B53]">
                  No observations currently awaiting review.
                </p>
              ) : (
                <div className="divide-y divide-[#EFE7DA]">
                  {pendingReviews.map((obs) => (
                    <div
                      key={obs.id}
                      className="flex flex-wrap items-center justify-between gap-3 py-3"
                    >
                      <div>
                        <p className="text-sm font-semibold text-[#30241F] tabular-nums">
                          Captured {formatShortDate(obs.capture_timestamp)} (
                          {obs.capture_timezone})
                        </p>
                        <p className="text-xs text-[#6B5B53]">
                          Source: {obs.source_type} · Model:{" "}
                          {obs.model_run?.execution_status ?? "unavailable"}
                        </p>
                      </div>
                      <Link
                        href={`/analysis/${obs.id}`}
                        className="min-h-[38px] inline-flex items-center rounded-[10px] border border-[#DFD5C5] px-3 text-xs font-semibold text-[#30241F] hover:bg-[#EFE7DA]"
                      >
                        Inspect observation
                      </Link>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </div>

      <Dialog
        open={newWoundOpen}
        onClose={() => setNewWoundOpen(false)}
        title="Register new wound"
      >
        <form onSubmit={handleCreateWound} className="space-y-4">
          <p className="text-xs text-[#6B5B53]">
            Your wound identifier is generated securely by the backend.
          </p>
          <label className="block text-sm font-semibold text-[#30241F]">
            Wound description / label
            <input
              type="text"
              required
              value={woundLabel}
              onChange={(e) => setWoundLabel(e.target.value)}
              placeholder="e.g. Right heel dressing site"
              className="mt-1.5 min-h-[44px] w-full rounded-[10px] border border-[#DFD5C5] px-3 text-sm font-normal"
            />
          </label>
          <label className="block text-sm font-semibold text-[#30241F]">
            Anatomical site
            <input
              type="text"
              required
              value={woundSite}
              onChange={(e) => setWoundSite(e.target.value)}
              placeholder="e.g. Right posterior calcaneus"
              className="mt-1.5 min-h-[44px] w-full rounded-[10px] border border-[#DFD5C5] px-3 text-sm font-normal"
            />
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setNewWoundOpen(false)}
              className="min-h-[40px] rounded-[10px] border border-[#DFD5C5] px-4 text-xs font-semibold text-[#30241F]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={creatingWound}
              className="min-h-[40px] rounded-[10px] bg-[#B85E46] px-4 text-xs font-semibold text-white hover:bg-[#934632] disabled:opacity-60"
            >
              {creatingWound ? "Saving…" : "Save wound"}
            </button>
          </div>
        </form>
      </Dialog>

      <section className="mt-6 rounded-[12px] border border-[#DFD5C5] bg-[#FFFFFF] p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-editorial text-lg font-bold text-[#30241F]">
            General Wound Care &amp; Documentation Tips
          </h2>
          <span className="rounded-full bg-[#F6F2E9] px-2.5 py-1 text-[11px] font-medium text-[#6B5B53]">
            Informational only
          </span>
        </div>
        <div className="grid gap-3 sm:grid-cols-3 text-xs text-[#6B5B53]">
          <div className="rounded-[10px] border border-[#EFE7DA] bg-[#F6F2E9]/60 p-3 space-y-1">
            <p className="font-semibold text-[#30241F]">1. Consistent Photo Capture</p>
            <p>Take photos in bright, even lighting from roughly the same distance and angle at each visit so longitudinal pixel-area comparisons stay meaningful.</p>
          </div>
          <div className="rounded-[10px] border border-[#EFE7DA] bg-[#F6F2E9]/60 p-3 space-y-1">
            <p className="font-semibold text-[#30241F]">2. Keep Dressing Clean &amp; Dry</p>
            <p>Follow your clinician&apos;s dressing-change schedule, wash hands before touching the area, and avoid unprescribed ointments.</p>
          </div>
          <div className="rounded-[10px] border border-[#EFE7DA] bg-[#F6F2E9]/60 p-3 space-y-1">
            <p className="font-semibold text-[#30241F]">3. When to Seek Care</p>
            <p>Contact a healthcare professional promptly if you notice spreading redness, warmth, swelling, foul odor, increased pain, or fever.</p>
          </div>
        </div>
      </section>
    </AppShell>
  );
}

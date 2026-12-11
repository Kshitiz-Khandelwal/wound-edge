"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import {
  BackendErrorPanel,
  BandageLoader,
} from "@/components/feedback/BandageLoader";
import { AppShell } from "@/components/layout/AppShell";
import {
  EmptyState,
  PrototypeBanner,
  StatusBadge,
  Toast,
} from "@/components/ui/primitives";
import { ImageCanvas } from "@/components/wound/ImageCanvas";
import {
  ApiError,
  fetchAuthorizedImageBlobUrl,
  fetchAuthorizedPathBlobUrl,
  fetchObservations,
  submitReview,
} from "@/lib/api";
import { isReviewerRole, useAuth } from "@/lib/auth-context";
import { DEMO_OBSERVATIONS } from "@/lib/demo-fixtures";
import { formatShortDate } from "@/lib/format";
import type { ObservationDetail, ReviewDecisionStatus } from "@/lib/types";

export default function ResultReviewPage() {
  const { user, isDemoMode } = useAuth();
  const [observations, setObservations] = useState<ObservationDetail[]>([]);
  const [selected, setSelected] = useState<ObservationDetail | null>(null);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [maskUrl, setMaskUrl] = useState<string | null>(null);
  const [overlayUrl, setOverlayUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [decision, setDecision] = useState<ReviewDecisionStatus>("approved");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const loadQueue = useCallback(async () => {
    if (!user || !isReviewerRole(user.role)) return;
    if (isDemoMode) {
      setObservations(DEMO_OBSERVATIONS);
      setSelected(DEMO_OBSERVATIONS[0] ?? null);
      setImageUrl("/assets/clinical/wound-photography/finger-abrasion.jpg");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetchObservations({ limit: 30 });
      setObservations(res.items);
      const first = res.items[0] ?? null;
      setSelected(first);
      if (first) {
        try {
          setImageUrl(await fetchAuthorizedImageBlobUrl(first.id));
        } catch {
          setImageUrl(null);
        }
        if (first.model_run?.mask_url) {
          try {
            setMaskUrl(await fetchAuthorizedPathBlobUrl(first.model_run.mask_url));
          } catch {
            setMaskUrl(null);
          }
        } else {
          setMaskUrl(null);
        }
        if (first.model_run?.overlay_url) {
          try {
            setOverlayUrl(await fetchAuthorizedPathBlobUrl(first.model_run.overlay_url));
          } catch {
            setOverlayUrl(null);
          }
        } else {
          setOverlayUrl(null);
        }
      }
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Unable to load observations for review."
      );
    } finally {
      setLoading(false);
    }
  }, [user, isDemoMode]);

  useEffect(() => {
    void loadQueue();
  }, [loadQueue]);

  const handleSelect = async (obs: ObservationDetail) => {
    setSelected(obs);
    if (isDemoMode) {
      setImageUrl("/assets/clinical/wound-photography/finger-abrasion.jpg");
      return;
    }
    try {
      setImageUrl(await fetchAuthorizedImageBlobUrl(obs.id));
    } catch {
      setImageUrl(null);
    }
    if (obs.model_run?.mask_url) {
      try {
        setMaskUrl(await fetchAuthorizedPathBlobUrl(obs.model_run.mask_url));
      } catch {
        setMaskUrl(null);
      }
    } else {
      setMaskUrl(null);
    }
    if (obs.model_run?.overlay_url) {
      try {
        setOverlayUrl(await fetchAuthorizedPathBlobUrl(obs.model_run.overlay_url));
      } catch {
        setOverlayUrl(null);
      }
    } else {
      setOverlayUrl(null);
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    setSaving(true);
    try {
      if (!isDemoMode) {
        await submitReview(selected.id, { status: decision, notes });
      }
      setToast(`Review recorded (${decision}).`);
      setNotes("");
      await loadQueue();
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Failed to submit review."
      );
    } finally {
      setSaving(false);
    }
  };

  if (!user || !isReviewerRole(user.role)) {
    return (
      <AppShell title="Result review" context="Reviewer access required">
        <div className="rounded-[12px] border border-[#DFD5C5] bg-[#FFFFFF] p-6 text-sm text-[#6B5B53]">
          Reviewer authentication is required to inspect and sign off
          observations.{" "}
          <Link href="/login" className="font-semibold text-[#934632] underline">
            Sign in
          </Link>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell
      title="Result review"
      context="Inspect original captures, model artifacts, and append reviewer decisions"
    >
      <div className="space-y-6">
        <PrototypeBanner compact />
        {error && (
          <BackendErrorPanel
            message={error}
            onRetry={() => void loadQueue()}
          />
        )}
        {loading && <BandageLoader label="Loading observation queue…" />}

        {!loading && observations.length === 0 ? (
          <EmptyState
            icon={<CheckCircle2 size={20} />}
            title="No observations in queue"
            description="Observations submitted by patients will appear here for review."
          />
        ) : (
          selected && (
            <div className="grid gap-6 lg:grid-cols-12">
              <div className="space-y-2 lg:col-span-3">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-[#6B5B53]">
                  Observations ({observations.length})
                </h2>
                {observations.map((obs) => (
                  <button
                    key={obs.id}
                    type="button"
                    onClick={() => void handleSelect(obs)}
                    className={`w-full rounded-[10px] border p-3 text-left text-xs transition-ui ${
                      selected.id === obs.id
                        ? "border-[#B85E46] bg-[#FAF7F2]"
                        : "border-[#DFD5C5] bg-[#FFFFFF]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#30241F] tabular-nums">
                        {formatShortDate(obs.capture_timestamp)}
                      </span>
                      <StatusBadge
                        state={
                          obs.review_status === "reviewed" ? "NORMAL" : "WATCH"
                        }
                        labelOverride={obs.review_status}
                      />
                    </div>
                    <p className="mt-1 text-[#6B5B53]">
                      Model: {obs.model_run?.execution_status ?? "unavailable"}
                    </p>
                  </button>
                ))}
              </div>

              <div className="lg:col-span-6">
                <ImageCanvas
                  imageSrc={imageUrl}
                  maskSrc={maskUrl}
                  overlaySrc={overlayUrl}
                  contourPoints={selected.model_run?.contour_points ?? null}
                  imageWidth={selected.image_asset?.width_px ?? 640}
                  imageHeight={selected.image_asset?.height_px ?? 400}
                  modelVersion={selected.model_run?.model_version ?? null}
                />
              </div>

              <form
                onSubmit={handleSubmitReview}
                className="rounded-[12px] border border-[#DFD5C5] bg-[#FFFFFF] p-5 space-y-4 lg:col-span-3"
              >
                <h2 className="font-editorial text-base font-bold text-[#30241F]">
                  Reviewer decision
                </h2>
                <label className="block text-xs font-semibold text-[#30241F]">
                  Status
                  <select
                    value={decision}
                    onChange={(e) =>
                      setDecision(e.target.value as ReviewDecisionStatus)
                    }
                    className="mt-1.5 min-h-[42px] w-full rounded-[10px] border border-[#DFD5C5] bg-[#FFFFFF] px-3 text-sm font-normal"
                  >
                    <option value="approved">Approved</option>
                    <option value="needs_retake">Needs retake</option>
                    <option value="flagged">Flagged for follow-up</option>
                  </select>
                </label>

                <label className="block text-xs font-semibold text-[#30241F]">
                  Reviewer notes
                  <textarea
                    rows={4}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Record image quality or boundary observations…"
                    className="mt-1.5 w-full rounded-[10px] border border-[#DFD5C5] p-2.5 text-xs font-normal"
                  />
                </label>

                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-[10px] bg-[#B85E46] px-4 text-xs font-semibold text-white hover:bg-[#934632] disabled:opacity-60"
                >
                  <CheckCircle2 size={15} />
                  <span>{saving ? "Saving…" : "Submit review"}</span>
                </button>
              </form>
            </div>
          )
        )}
      </div>
      {toast && <Toast message={toast} onDismiss={() => setToast(null)} />}
    </AppShell>
  );
}

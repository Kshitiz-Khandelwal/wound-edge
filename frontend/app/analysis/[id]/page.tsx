"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  RefreshCw,
} from "lucide-react";
import {
  BackendErrorPanel,
  BandageLoader,
} from "@/components/feedback/BandageLoader";
import { AppShell } from "@/components/layout/AppShell";
import {
  CalibrationStatus,
  PrototypeBanner,
  StatusBadge,
} from "@/components/ui/primitives";
import { ImageCanvas } from "@/components/wound/ImageCanvas";
import {
  ApiError,
  fetchAuthorizedImageBlobUrl,
  fetchAuthorizedPathBlobUrl,
  fetchObservationDetail,
  subscribeAnalysisEvents,
} from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { DEMO_OBSERVATIONS } from "@/lib/demo-fixtures";
import { formatPhysicalArea, formatPixelArea, formatShortDate } from "@/lib/format";
import type { AnalysisStreamEvent, ObservationDetail } from "@/lib/types";

export default function LiveAnalysisPage() {
  const params = useParams<{ id: string }>();
  const obsId = params?.id;
  const { isDemoMode } = useAuth();

  const [observation, setObservation] = useState<ObservationDetail | null>(null);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [maskUrl, setMaskUrl] = useState<string | null>(null);
  const [overlayUrl, setOverlayUrl] = useState<string | null>(null);
  const [events, setEvents] = useState<AnalysisStreamEvent[]>([]);
  const [streamError, setStreamError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDetail = useCallback(async () => {
    if (!obsId) return;
    if (isDemoMode || obsId.startsWith("demo-")) {
      const found =
        DEMO_OBSERVATIONS.find((o) => o.id === obsId) ?? DEMO_OBSERVATIONS[0];
      setObservation(found);
      setImageUrl("/assets/clinical/wound-photography/arm-abrasion-day0.jpg");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const detail = await fetchObservationDetail(obsId);
      setObservation(detail);
      try {
        const blobUrl = await fetchAuthorizedImageBlobUrl(obsId);
        setImageUrl(blobUrl);
      } catch {
        setImageUrl(null);
      }
      if (detail.model_run?.mask_url) {
        try {
          setMaskUrl(await fetchAuthorizedPathBlobUrl(detail.model_run.mask_url));
        } catch {
          setMaskUrl(null);
        }
      } else {
        setMaskUrl(null);
      }
      if (detail.model_run?.overlay_url) {
        try {
          setOverlayUrl(await fetchAuthorizedPathBlobUrl(detail.model_run.overlay_url));
        } catch {
          setOverlayUrl(null);
        }
      } else {
        setOverlayUrl(null);
      }
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Unable to load observation details."
      );
    } finally {
      setLoading(false);
    }
  }, [obsId, isDemoMode]);

  useEffect(() => {
    void loadDetail();
  }, [loadDetail]);

  useEffect(() => {
    const run = observation?.model_run;
    if (!run || run.execution_status !== "pending" || isDemoMode) return;

    const timer = setInterval(() => {
      void loadDetail();
    }, 1000);

    const unsubscribe = subscribeAnalysisEvents(
      run.id,
      (ev) => {
        setEvents((prev) => {
          if (ev.event_id && prev.some((p) => p.event_id === ev.event_id)) {
            return prev;
          }
          return [...prev, ev];
        });
        if (
          ev.status === "completed" ||
          ev.status === "unavailable" ||
          ev.status === "failed"
        ) {
          void loadDetail();
        }
      },
      (err) => {
        setStreamError(err.message);
      }
    );

    return () => {
      clearInterval(timer);
      unsubscribe();
    };
  }, [observation?.model_run, isDemoMode, loadDetail]);

  const run = observation?.model_run ?? null;
  const calStatus = observation?.calibration?.calibration_status ?? "uncalibrated";
  const area = formatPhysicalArea(run?.physical_area_cm2 ?? null, calStatus);
  const woundRegionIdentified = Boolean(
    run?.execution_status === "completed" &&
      run.mask_url &&
      run.pixel_area != null
  );

  return (
    <AppShell
      title="Observation & Live Analysis"
      context={
        observation
          ? `Captured ${formatShortDate(observation.capture_timestamp)} (${
              observation.capture_timezone
            })`
          : "Inspecting observation record"
      }
      action={
        <Link
          href="/dashboard"
          className="inline-flex min-h-[40px] items-center rounded-[10px] border border-[#DFD5C5] bg-[#FFFFFF] px-3.5 text-xs font-semibold text-[#30241F] hover:bg-[#EFE7DA]"
        >
          Back to dashboard
        </Link>
      }
    >
      <div className="space-y-6">
        <PrototypeBanner compact />

        {loading && <BandageLoader label="Loading observation & analysis state…" />}
        {error && (
          <BackendErrorPanel message={error} onRetry={() => void loadDetail()} />
        )}

        {!loading && observation && (
          <div className="grid gap-6 lg:grid-cols-12">
            {/* Main Left Column: Original Image & Real Segmentation Artifacts */}
            <div className="space-y-4 lg:col-span-7">
              <ImageCanvas
                imageSrc={imageUrl}
                maskSrc={maskUrl}
                overlaySrc={overlayUrl}
                contourPoints={run?.contour_points ?? null}
                imageWidth={observation.image_asset?.width_px ?? 640}
                imageHeight={observation.image_asset?.height_px ?? 400}
                modelVersion={run?.model_version ?? null}
              />
            </div>

            {/* Right Information Column: Real Pipeline Stages & Telemetry */}
            <div className="space-y-4 lg:col-span-5">
              <section className="rounded-[12px] border border-[#DFD5C5] bg-[#FFFFFF] p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-editorial text-base font-bold text-[#30241F]">
                    Wound identification
                  </h2>
                  <StatusBadge
                    state={
                      woundRegionIdentified
                        ? "VERIFIED"
                        : run?.execution_status === "pending"
                        ? "WATCH"
                        : "REVIEW"
                    }
                    labelOverride={
                      woundRegionIdentified
                        ? "Wound region identified"
                        : run?.execution_status === "pending"
                        ? "Checking photograph"
                        : "Wound region not identified"
                    }
                  />
                </div>

                {!woundRegionIdentified && run?.execution_status !== "pending" && (
                  <div className="flex items-start gap-2 rounded-[10px] border border-[#F0D5AF] bg-[#FDF3E7] p-3 text-xs text-[#A66B16]">
                    <AlertCircle size={15} className="mt-0.5 shrink-0" />
                    <span>
                      No reliable wound boundary was found in this photograph. Your original image has been saved, but no wound area, measurement, or overlay was created.
                    </span>
                  </div>
                )}

                {run?.execution_status === "pending" && (
                  <BandageLoader
                    compact
                    label="Subscribed to live backend analysis events…"
                  />
                )}

                {streamError && (
                  <div className="flex items-center justify-between gap-2 rounded-[10px] border border-[#F6C8C4] bg-[#FEECEB] p-3 text-xs text-[#B42318]">
                    <span>{streamError}</span>
                    <button
                      type="button"
                      onClick={() => void loadDetail()}
                      className="inline-flex items-center gap-1 font-semibold underline"
                    >
                      <RefreshCw size={12} />
                      <span>Refresh</span>
                    </button>
                  </div>
                )}

                {events.length > 0 && (
                  <ol className="space-y-2 border-t border-[#EFE7DA] pt-3">
                    {events.map((ev, i) => (
                      <li
                        key={ev.event_id ?? `${ev.stage}-${i}`}
                        className="flex items-start gap-2 text-xs"
                      >
                        {ev.status === "completed" ? (
                          <CheckCircle2
                            size={14}
                            className="mt-0.5 shrink-0 text-[#2F7A61]"
                          />
                        ) : (
                          <Clock
                            size={14}
                            className="mt-0.5 shrink-0 text-[#6B5B53]"
                          />
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="font-semibold text-[#30241F]">
                            {ev.stage} ({ev.status})
                          </p>
                          {ev.message && (
                            <p className="text-[#6B5B53]">{ev.message}</p>
                          )}
                        </div>
                      </li>
                    ))}
                  </ol>
                )}
              </section>

              <section className="rounded-[12px] border border-[#DFD5C5] bg-[#FFFFFF] p-5 space-y-3">
                <h2 className="font-editorial text-base font-bold text-[#30241F]">
                  Measurement availability
                </h2>
                <CalibrationStatus
                  status={calStatus}
                  method={observation.calibration?.calibration_method}
                />
                <dl className="grid grid-cols-2 gap-3 text-xs pt-1">
                  <div>
                    <dt className="text-[#6B5B53]">Wound area</dt>
                    <dd className="font-semibold text-[#30241F] tabular-nums">
                      {run?.pixel_area != null
                        ? formatPixelArea(run.pixel_area)
                        : "Unavailable"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#6B5B53]">Physical area</dt>
                    <dd className="font-semibold text-[#30241F] tabular-nums">
                      {area.primary}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#6B5B53]">Image record</dt>
                    <dd className="font-semibold text-[#30241F]">
                      {imageUrl ? "Original photograph saved" : "Image unavailable"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#6B5B53]">Boundary overlay</dt>
                    <dd className="font-semibold text-[#30241F]">
                      {woundRegionIdentified ? "Available" : "Not available"}
                    </dd>
                  </div>
                </dl>
              </section>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}

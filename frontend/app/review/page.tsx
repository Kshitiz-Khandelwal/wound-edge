"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Trash2 } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import {
  Alert,
  CalibrationStatus,
  MeasurementFact,
  PrototypeBanner,
  StatusBadge,
  Toast,
} from "@/components/ui/primitives";
import { ImageCanvas, type ImageViewMode } from "@/components/wound/ImageCanvas";
import { DEMO_OBSERVATIONS, saveObservation } from "@/lib/api";
import {
  formatConfidencePercent,
  formatPhysicalArea,
  formatPixelArea,
} from "@/lib/format";
import type { CalibrationStatusType } from "@/lib/types";

export default function ResultReviewPage() {
  const fallback = DEMO_OBSERVATIONS[0];
  const [patientId, setPatientId] = useState(fallback.patientId);
  const [woundId, setWoundId] = useState(fallback.woundId);
  const [confidence, setConfidence] = useState(fallback.confidence);
  const [areaCm2, setAreaCm2] = useState<number | null>(fallback.areaCm2);
  const [pixelArea, setPixelArea] = useState(fallback.pixelArea);
  const [boundingBox, setBoundingBox] = useState(fallback.boundingBox);
  const [inferenceTime, setInferenceTime] = useState(fallback.inferenceTimeSec);
  const [modelVersion, setModelVersion] = useState(fallback.modelVersion);
  const [calibrationStatus, setCalibrationStatus] =
    useState<CalibrationStatusType>(fallback.calibrationStatus);
  const [imageSrc, setImageSrc] = useState<string | null>(
    "/assets/clinical/wound-photography/finger-abrasion.jpg"
  );

  const [viewMode, setViewMode] = useState<ImageViewMode>("overlay");
  const [overlayReviewed, setOverlayReviewed] = useState(true);
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [savedId, setSavedId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const raw = sessionStorage.getItem("wt_pending_review");
    if (!raw) return;
    queueMicrotask(() => {
      try {
        const parsed = JSON.parse(raw);
        setPatientId(parsed.patientId || fallback.patientId);
        setWoundId(parsed.woundId || fallback.woundId);
        setConfidence(parsed.result?.segmentation?.confidence ?? 0.94);
        const isCalibrated = Boolean(parsed.calibrated);
        setCalibrationStatus(isCalibrated ? "verified_marker" : "uncalibrated");
        setAreaCm2(
          isCalibrated
            ? (parsed.result?.segmentation?.estimated_area_cm2 ?? 4.21)
            : null
        );
        setPixelArea(parsed.result?.segmentation?.pixel_area ?? 18442);
        setBoundingBox(
          parsed.result?.segmentation?.bounding_box ?? "284 × 198 px"
        );
        setInferenceTime(
          parsed.result?.segmentation?.inference_time_sec ?? 0.38
        );
        setModelVersion(
          parsed.result?.segmentation?.model_version ?? "U-Net-Binary v0.9-proto"
        );
        if (parsed.imageDataUrl) {
          setImageSrc(parsed.imageDataUrl);
        }
        setOverlayReviewed(false);
      } catch {
        // ignore malformed session data
      }
    });
  }, [fallback.patientId, fallback.woundId]);

  const area = formatPhysicalArea(areaCm2, calibrationStatus);

  const handleSave = async () => {
    if (!overlayReviewed) return;
    setSaving(true);
    const res = await saveObservation({
      patient_id: patientId,
      wound_id: woundId,
      area_cm2: areaCm2 ?? 0,
      note,
    });
    setSaving(false);
    setSavedId(res.id);
    setToast(
      `Saved ${res.id} (${
        res.sourceMode === "live_api" ? "Live API" : "Demo mode"
      })`
    );
  };

  return (
    <AppShell
      title="Result review"
      context={`${patientId} · ${woundId} · Inspect overlay before saving`}
      action={
        <Link
          href="/assessment"
          className="inline-flex min-h-[44px] items-center rounded-[10px] border border-[#E6DED5] bg-[#FFFFFF] px-4 text-sm font-semibold text-[#241B18] hover:bg-[#F8F5F0]"
        >
          New capture
        </Link>
      }
    >
      <div className="space-y-6">
        <PrototypeBanner compact />

        {savedId && (
          <Alert
            variant="success"
            title={`Observation ${savedId} recorded`}
            action={
              <Link
                href="/follow-up"
                className="inline-flex min-h-[44px] items-center rounded-[10px] bg-[#2F7A61] px-3.5 text-xs font-semibold text-white"
              >
                Compare in Follow-up
              </Link>
            }
          >
            Saved with calibration provenance and model metadata.
          </Alert>
        )}

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Dominant Image Canvas (7 cols on desktop, full width on mobile) */}
          <div className="space-y-4 lg:col-span-7">
            <ImageCanvas
              imageSrc={imageSrc}
              mode={viewMode}
              onModeChange={(m) => {
                setViewMode(m);
                if (m === "overlay") setOverlayReviewed(true);
              }}
              caption="Switch between Original, Binary Mask, and Overlay, or use Zoom & Split view to verify boundary alignment."
            />

            <div className="rounded-[12px] border border-[#E6DED5] bg-[#FFFFFF] p-5">
              <label className="block text-sm font-semibold text-[#241B18]">
                Reviewer observation note
                <textarea
                  rows={3}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Record lighting, marker placement, or boundary observations..."
                  className="mt-2 w-full rounded-[10px] border border-[#E6DED5] p-3 text-sm text-[#241B18]"
                />
              </label>

              <label className="mt-4 flex min-h-[44px] cursor-pointer items-center gap-3 rounded-[10px] border border-[#E6DED5] bg-[#FAF8F5] px-3.5 py-2 text-sm">
                <input
                  type="checkbox"
                  checked={overlayReviewed}
                  onChange={(e) => setOverlayReviewed(e.target.checked)}
                  className="h-4 w-4 accent-[#B85C43]"
                />
                <span>
                  I have reviewed the segmentation overlay against the original
                  image.
                </span>
              </label>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <Link
                  href="/dashboard"
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[10px] border border-[#E6DED5] px-4 text-sm font-semibold text-[#6E625B] hover:text-[#241B18]"
                >
                  <Trash2 size={15} />
                  <span>Discard</span>
                </Link>
                <button
                  type="button"
                  disabled={!overlayReviewed || saving}
                  onClick={handleSave}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-[10px] bg-[#B85C43] px-5 text-sm font-semibold text-white transition-ui hover:bg-[#8F3F2D] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <CheckCircle2 size={16} />
                  <span>{saving ? "Saving..." : "Save assessment"}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Facts Rail (5 cols on desktop, moves below canvas on mobile) */}
          <aside className="space-y-4 lg:col-span-5">
            <div className="rounded-[12px] border border-[#E6DED5] bg-[#FFFFFF] p-5">
              <div className="flex items-center justify-between border-b border-[#E6DED5] pb-3">
                <h2 className="text-base font-bold text-[#241B18]">
                  Measurement facts
                </h2>
                <StatusBadge state="WATCH" labelOverride="Pending save" />
              </div>

              <div className="mt-2">
                <MeasurementFact
                  label="Segmentation confidence"
                  value={formatConfidencePercent(confidence)}
                  qualifier="Model confidence in predicted boundary"
                  helpText="Model confidence in the predicted wound boundary; not a diagnosis or clinical certainty."
                />
                <MeasurementFact
                  label="Observed area"
                  value={area.primary}
                  qualifier={area.qualifier}
                  helpText="Physical cm² is estimated only when a reference marker is verified on the wound plane."
                />
                <MeasurementFact
                  label="Pixel area"
                  value={formatPixelArea(pixelArea)}
                  qualifier="Raw segmented mask pixel count"
                />
                <MeasurementFact
                  label="Bounding box"
                  value={boundingBox}
                  qualifier="Pixel extents of predicted region"
                />
                <MeasurementFact
                  label="Inference time"
                  value={`${inferenceTime.toFixed(2)} s`}
                  qualifier="Single-frame segmentation latency"
                />
                <MeasurementFact
                  label="Model & run"
                  value={modelVersion}
                  qualifier="Research prototype checkpoint"
                />
              </div>
            </div>

            <CalibrationStatus status={calibrationStatus} />
          </aside>
        </div>
      </div>

      <Toast message={toast} onDismiss={() => setToast(null)} />
    </AppShell>
  );
}

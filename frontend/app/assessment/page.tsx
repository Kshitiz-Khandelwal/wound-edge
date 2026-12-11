"use client";

import React, { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  RotateCcw,
  Upload,
} from "lucide-react";
import {
  BackendErrorPanel,
  BandageLoader,
} from "@/components/feedback/BandageLoader";
import { AppShell } from "@/components/layout/AppShell";
import { PrototypeBanner } from "@/components/ui/primitives";
import {
  ApiError,
  createWound,
  fetchPatientWounds,
  submitObservation,
} from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { DEMO_WOUNDS } from "@/lib/demo-fixtures";
import type { WoundSummary } from "@/lib/types";

const MAX_FILE_BYTES = 10 * 1024 * 1024;
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];

function localIsoNow(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

function AssessmentContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, isDemoMode } = useAuth();

  const [wounds, setWounds] = useState<WoundSummary[]>([]);
  const [selectedWoundId, setSelectedWoundId] = useState("");
  const [loadingWounds, setLoadingWounds] = useState(false);

  const [scheduledDate, setScheduledDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [isRetrospective, setIsRetrospective] = useState(false);
  const [captureTimestamp, setCaptureTimestamp] = useState(localIsoNow);
  const [captureTimezone] = useState(
    () => Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC"
  );

  const [captureMode, setCaptureMode] = useState<"upload" | "camera">("upload");
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [imageDims, setImageDims] = useState<string | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const [calibrationStatus, setCalibrationStatus] = useState<
    "uncalibrated" | "verified_marker"
  >("uncalibrated");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    if (isDemoMode) {
      setWounds(DEMO_WOUNDS);
      setSelectedWoundId(
        searchParams.get("woundId") || DEMO_WOUNDS[0]?.id || ""
      );
      return;
    }
    if (!user.patient_id) return;
    setLoadingWounds(true);
    fetchPatientWounds(user.patient_id)
      .then((res) => {
        setWounds(res.items);
        const paramWound = searchParams.get("woundId");
        setSelectedWoundId(
          (paramWound && res.items.some((w) => w.id === paramWound)
            ? paramWound
            : res.items[0]?.id) || ""
        );
      })
      .catch((err) => {
        setError(
          err instanceof ApiError
            ? err.message
            : "Unable to load your registered wounds."
        );
      })
      .finally(() => setLoadingWounds(false));
  }, [user, isDemoMode, searchParams]);

  const handleFileSelect = (selected: File | null) => {
    setError(null);
    if (!selected) return;
    if (!ALLOWED_TYPES.includes(selected.type)) {
      setError("Unsupported file type. Please upload a JPEG, PNG, or WebP image.");
      return;
    }
    if (selected.size > MAX_FILE_BYTES) {
      setError("Image exceeds the 10 MB maximum file size.");
      return;
    }
    setFile(selected);
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === "string" ? reader.result : null;
      setPreviewUrl(dataUrl);
      if (dataUrl) {
        const img = new window.Image();
        img.onload = () =>
          setImageDims(`${img.naturalWidth} × ${img.naturalHeight} px`);
        img.src = dataUrl;
      }
    };
    reader.readAsDataURL(selected);
  };

  const startCamera = async () => {
    setCameraError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError(
        "Camera capture is unavailable in this browser. Use file upload instead."
      );
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setCameraActive(true);
    } catch {
      setCameraError(
        "Camera permission denied or no camera detected. Upload an RGB image instead."
      );
      setCameraActive(false);
    }
  };

  const captureFrame = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(video, 0, 0);
    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const captured = new File([blob], `capture-${Date.now()}.jpg`, {
          type: "image/jpeg",
        });
        handleFileSelect(captured);
        const stream = video.srcObject as MediaStream | null;
        stream?.getTracks().forEach((t) => t.stop());
        setCameraActive(false);
      },
      "image/jpeg",
      0.95
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!file) {
      setError("Please capture or upload an RGB wound photograph.");
      return;
    }

    setSubmitting(true);
    try {
      if (isDemoMode) {
        router.push("/analysis/demo-obs-003");
        return;
      }
      let targetWoundId = selectedWoundId;
      if (!targetWoundId) {
        const autoWound = await createWound({
          label: "Primary Wound Site",
          anatomical_site: "Standard RGB capture",
        });
        targetWoundId = autoWound.id;
        setWounds((prev) => [autoWound, ...prev]);
        setSelectedWoundId(autoWound.id);
      }
      const created = await submitObservation({
        wound_id: targetWoundId,
        file,
        capture_timestamp: new Date(captureTimestamp).toISOString(),
        capture_timezone: captureTimezone,
        scheduled_date: scheduledDate || null,
        is_retrospective: isRetrospective,
        calibration_status: calibrationStatus,
        reference_marker_mm: calibrationStatus === "verified_marker" ? 10 : null,
      });
      router.push(`/analysis/${created.id}`);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Failed to submit observation to backend."
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (!user) {
    return (
      <AppShell title="New observation" context="Authentication required">
        <div className="rounded-[12px] border border-[#DFD5C5] bg-[#FFFFFF] p-6">
          <p className="text-sm text-[#6B5B53]">
            Please{" "}
            <Link href="/login" className="font-semibold text-[#934632] underline">
              sign in
            </Link>{" "}
            to submit an observation.
          </p>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell
      title="New wound observation"
      context="Canonical submission to POST /api/observations · Preserves capture time & original image"
    >
      <form onSubmit={handleSubmit} className="max-w-3xl space-y-6">
        <PrototypeBanner compact />

        {error && <BackendErrorPanel message={error} />}
        {loadingWounds && <BandageLoader compact label="Loading your wounds…" />}

        {/* Step 1: Select Wound (no manual IDs) */}
        <section className="rounded-[12px] border border-[#DFD5C5] bg-[#FFFFFF] p-5 space-y-4">
          <h2 className="font-editorial text-base font-bold text-[#30241F]">
            1. Select wound &amp; observation timing
          </h2>

          <label className="block text-sm font-semibold text-[#30241F]">
            Registered wound
            <select
              value={selectedWoundId}
              onChange={(e) => setSelectedWoundId(e.target.value)}
              required
              className="mt-1.5 min-h-[44px] w-full rounded-[10px] border border-[#DFD5C5] bg-[#FFFFFF] px-3 text-sm font-normal"
            >
              {wounds.length === 0 && (
                <option value="">No wounds registered — add one on Dashboard</option>
              )}
              {wounds.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.label} ({w.anatomical_site})
                </option>
              ))}
            </select>
          </label>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-semibold text-[#30241F]">
              Scheduled calendar date
              <input
                type="date"
                value={scheduledDate}
                onChange={(e) => setScheduledDate(e.target.value)}
                className="mt-1.5 min-h-[44px] w-full rounded-[10px] border border-[#DFD5C5] px-3 text-sm font-normal"
              />
            </label>

            <label className="block text-sm font-semibold text-[#30241F]">
              Actual capture date &amp; time ({captureTimezone})
              <input
                type="datetime-local"
                required
                value={captureTimestamp}
                onChange={(e) => setCaptureTimestamp(e.target.value)}
                className="mt-1.5 min-h-[44px] w-full rounded-[10px] border border-[#DFD5C5] px-3 text-sm font-normal"
              />
            </label>
          </div>

          <label className="flex cursor-pointer items-center gap-2.5 text-xs text-[#30241F]">
            <input
              type="checkbox"
              checked={isRetrospective}
              onChange={(e) => setIsRetrospective(e.target.checked)}
              className="h-4 w-4 accent-[#B85E46]"
            />
            <span>
              This is a retrospective upload of an earlier photograph (preserves
              actual capture time separately from server receipt time).
            </span>
          </label>
        </section>

        {/* Step 2: Capture or Upload */}
        <section className="rounded-[12px] border border-[#DFD5C5] bg-[#FFFFFF] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-editorial text-base font-bold text-[#30241F]">
              2. Capture or upload RGB photograph
            </h2>
            <div className="inline-flex rounded-[10px] border border-[#DFD5C5] bg-[#F6F2E9] p-1">
              <button
                type="button"
                onClick={() => setCaptureMode("upload")}
                className={`inline-flex items-center gap-1.5 rounded-[8px] px-3 py-1.5 text-xs font-semibold ${
                  captureMode === "upload"
                    ? "bg-[#FFFFFF] text-[#30241F] shadow-sm"
                    : "text-[#6B5B53]"
                }`}
              >
                <Upload size={14} />
                <span>Upload file</span>
              </button>
              <button
                type="button"
                onClick={() => setCaptureMode("camera")}
                className={`inline-flex items-center gap-1.5 rounded-[8px] px-3 py-1.5 text-xs font-semibold ${
                  captureMode === "camera"
                    ? "bg-[#FFFFFF] text-[#30241F] shadow-sm"
                    : "text-[#6B5B53]"
                }`}
              >
                <Camera size={14} />
                <span>Camera</span>
              </button>
            </div>
          </div>

          {captureMode === "upload" && !previewUrl && (
            <label className="flex cursor-pointer flex-col items-center justify-center rounded-[12px] border-2 border-dashed border-[#DFD5C5] bg-[#FAF7F2] px-6 py-10 text-center hover:border-[#B85E46]">
              <Upload size={24} className="text-[#B85E46]" />
              <span className="mt-2 text-sm font-semibold text-[#30241F]">
                Select JPEG, PNG, or WebP photograph (max 10 MB)
              </span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => handleFileSelect(e.target.files?.[0] ?? null)}
                className="sr-only"
              />
            </label>
          )}

          {captureMode === "camera" && !previewUrl && (
            <div className="space-y-3">
              {cameraError && (
                <div className="flex items-center gap-2 rounded-[10px] border border-[#F0D5AF] bg-[#FDF3E7] p-3 text-xs text-[#A66B16]">
                  <AlertCircle size={15} />
                  <span>{cameraError}</span>
                </div>
              )}
              <video
                ref={videoRef}
                autoPlay
                playsInline
                className="aspect-video w-full rounded-[10px] bg-[#211A16] object-cover"
              />
              <div className="flex gap-2">
                {!cameraActive ? (
                  <button
                    type="button"
                    onClick={() => void startCamera()}
                    className="min-h-[44px] rounded-[10px] bg-[#B85E46] px-4 text-xs font-semibold text-white"
                  >
                    Enable camera
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={captureFrame}
                    className="min-h-[44px] rounded-[10px] bg-[#2F7A61] px-4 text-xs font-semibold text-white"
                  >
                    Capture still frame
                  </button>
                )}
              </div>
            </div>
          )}

          {previewUrl && (
            <div className="space-y-3">
              <div className="overflow-hidden rounded-[10px] border border-[#DFD5C5] bg-[#211A16]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={previewUrl}
                  alt="Selected wound photograph preview"
                  className="max-h-80 w-full object-contain"
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#6B5B53]">
                <span className="tabular-nums">
                  {file?.name} · {imageDims ?? "Reading dimensions…"}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setFile(null);
                    setPreviewUrl(null);
                    setImageDims(null);
                  }}
                  className="inline-flex items-center gap-1 font-semibold text-[#934632] hover:underline"
                >
                  <RotateCcw size={13} />
                  <span>Remove / replace</span>
                </button>
              </div>
            </div>
          )}

          <div className="border-t border-[#EFE7DA] pt-4 space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#6B5B53]">
              Calibration provenance
            </p>
            <div className="flex flex-wrap gap-3">
              <label className="flex cursor-pointer items-center gap-2 text-xs">
                <input
                  type="radio"
                  name="calibration"
                  checked={calibrationStatus === "uncalibrated"}
                  onChange={() => setCalibrationStatus("uncalibrated")}
                  className="accent-[#B85E46]"
                />
                <span>Uncalibrated (pixel measurements only)</span>
              </label>
              <label className="flex cursor-pointer items-center gap-2 text-xs">
                <input
                  type="radio"
                  name="calibration"
                  checked={calibrationStatus === "verified_marker"}
                  onChange={() => setCalibrationStatus("verified_marker")}
                  className="accent-[#B85E46]"
                />
                <span>10 mm fiducial marker visible in same plane</span>
              </label>
            </div>
          </div>
        </section>

        <div className="flex items-center justify-end gap-3">
          <button
            type="submit"
            disabled={submitting || !file}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-[10px] bg-[#B85E46] px-5 text-sm font-semibold text-white hover:bg-[#934632] disabled:opacity-50"
          >
            <CheckCircle2 size={16} />
            <span>{submitting ? "Submitting observation…" : "Submit observation"}</span>
          </button>
        </div>
      </form>
    </AppShell>
  );
}

export default function AssessmentPage() {
  return (
    <Suspense
      fallback={
        <AppShell title="New wound observation" context="Loading…">
          <BandageLoader label="Preparing observation capture…" />
        </AppShell>
      }
    >
      <AssessmentContent />
    </Suspense>
  );
}

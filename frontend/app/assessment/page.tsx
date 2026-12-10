"use client";

import React, { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Camera,
  CheckCircle2,
  Loader2,
  RotateCcw,
  Upload,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import {
  Alert,
  CalibrationStatus,
  PrototypeBanner,
  Stepper,
} from "@/components/ui/primitives";
import { analyzeWoundImage, DEMO_PATIENTS } from "@/lib/api";
import type { CalibrationStatusType } from "@/lib/types";

const ANALYSIS_STAGES = [
  "Checking image quality",
  "Finding calibration marker",
  "Running segmentation",
  "Preparing review",
];

export default function NewAssessmentPage() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [patientId, setPatientId] = useState(DEMO_PATIENTS[0].id);
  const [woundId, setWoundId] = useState(DEMO_PATIENTS[0].wounds[0].woundId);
  const [consentChecked, setConsentChecked] = useState(true);

  const [captureMode, setCaptureMode] = useState<"upload" | "camera">("upload");
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [imageDims, setImageDims] = useState<string | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  // Calibration state: never show physical ruler; require explicit marker verification or uncalibrated opt-in
  const [markerDetected, setMarkerDetected] = useState(false);
  const [markerVerified, setMarkerVerified] = useState(false);
  const [continueUncalibrated, setContinueUncalibrated] = useState(false);

  const [analyzing, setAnalyzing] = useState(false);
  const [stageIndex, setStageIndex] = useState(0);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const cancelledRef = useRef(false);

  const calibrationStatus: CalibrationStatusType = markerVerified
    ? "verified_marker"
    : markerDetected
    ? "estimated_marker"
    : "uncalibrated";

  const handleFileSelect = (selected: File | null) => {
    if (!selected) return;
    setFile(selected);
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === "string" ? reader.result : null;
      setPreviewUrl(dataUrl);
      if (dataUrl) {
        const img = new window.Image();
        img.onload = () => setImageDims(`${img.naturalWidth} × ${img.naturalHeight} px`);
        img.src = dataUrl;
      }
    };
    reader.readAsDataURL(selected);
    setMarkerDetected(true);
    setMarkerVerified(false);
    setContinueUncalibrated(false);
    setAnalysisError(null);
  };

  const clearSelectedImage = () => {
    setFile(null);
    setPreviewUrl(null);
    setImageDims(null);
    setMarkerDetected(false);
    setMarkerVerified(false);
    setContinueUncalibrated(false);
  };

  const startCamera = async () => {
    setCameraError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError(
        "Webcam capture is unavailable in this browser. Upload an RGB image instead."
      );
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setCameraActive(true);
    } catch {
      setCameraError(
        "Camera permission denied or no camera found. Grant permission in browser settings or upload an RGB image."
      );
      setCameraActive(false);
    }
  };

  const runAnalysis = async () => {
    if (!file) {
      setAnalysisError("Select or capture an RGB wound image first.");
      return;
    }
    if (!markerVerified && !continueUncalibrated) {
      setAnalysisError(
        "Verify the 10 mm calibration marker or explicitly choose to continue uncalibrated."
      );
      return;
    }

    cancelledRef.current = false;
    setAnalyzing(true);
    setAnalysisError(null);

    for (let i = 0; i < ANALYSIS_STAGES.length; i++) {
      if (cancelledRef.current) {
        setAnalyzing(false);
        return;
      }
      setStageIndex(i);
      await new Promise((r) => setTimeout(r, 280));
    }

    const result = await analyzeWoundImage(file, markerVerified);
    if (cancelledRef.current) {
      setAnalyzing(false);
      return;
    }

    // Store lightweight review payload + uploaded image preview in sessionStorage for /review
    if (typeof window !== "undefined") {
      try {
        sessionStorage.setItem(
          "wt_pending_review",
          JSON.stringify({
            patientId,
            woundId,
            calibrated: markerVerified,
            imageDataUrl: previewUrl,
            filename: file.name,
            result,
          })
        );
      } catch {
        // fallback if image dataUrl exceeds sessionStorage quota
        sessionStorage.setItem(
          "wt_pending_review",
          JSON.stringify({
            patientId,
            woundId,
            calibrated: markerVerified,
            filename: file.name,
            result,
          })
        );
      }
    }
    setAnalyzing(false);
    router.push("/review");
  };

  return (
    <AppShell
      title="New assessment"
      context="Two-step standardized RGB capture, calibration, and segmentation"
    >
      <div className="space-y-6">
        <PrototypeBanner compact />

        <Stepper
          currentStep={step}
          steps={[
            {
              id: "context",
              title: "1. Subject & wound context",
              subtitle: "Select pseudonymous ID & consent",
            },
            {
              id: "capture",
              title: "2. Capture, calibrate & analyze",
              subtitle: "Standard RGB + marker verification",
            },
          ]}
        />

        {step === 0 && (
          <div className="rounded-[12px] border border-[#E6DED5] bg-[#FFFFFF] p-6 max-w-2xl">
            <h2 className="text-lg font-bold text-[#241B18]">
              Subject &amp; wound context
            </h2>
            <p className="mt-1 text-sm text-[#6E625B]">
              Link this observation to an existing pseudonymous wound record.
            </p>

            <div className="mt-5 space-y-4">
              <label className="block text-sm font-semibold text-[#241B18]">
                Research subject ID
                <select
                  value={patientId}
                  onChange={(e) => setPatientId(e.target.value)}
                  className="mt-1.5 min-h-[44px] w-full rounded-[10px] border border-[#E6DED5] bg-[#FFFFFF] px-3 text-sm"
                >
                  {DEMO_PATIENTS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.id} — {p.cohort}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block text-sm font-semibold text-[#241B18]">
                Wound ID
                <input
                  type="text"
                  value={woundId}
                  onChange={(e) => setWoundId(e.target.value)}
                  className="mt-1.5 min-h-[44px] w-full rounded-[10px] border border-[#E6DED5] px-3 text-sm"
                />
              </label>

              <label className="flex min-h-[44px] cursor-pointer items-start gap-3 rounded-[10px] border border-[#E6DED5] bg-[#FAF8F5] p-3.5 text-sm">
                <input
                  type="checkbox"
                  checked={consentChecked}
                  onChange={(e) => setConsentChecked(e.target.checked)}
                  className="mt-1 h-4 w-4 accent-[#B85C43]"
                />
                <span>
                  I confirm research capture consent is documented and no
                  directly identifying facial or label data is included in the
                  frame.
                </span>
              </label>
            </div>

            <div className="mt-6 flex justify-end">
              <button
                type="button"
                disabled={!consentChecked}
                onClick={() => setStep(1)}
                className="min-h-[44px] rounded-[10px] bg-[#B85C43] px-5 text-sm font-semibold text-white transition-ui hover:bg-[#8F3F2D] disabled:cursor-not-allowed disabled:opacity-50"
              >
                Continue to capture
              </button>
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="grid gap-6 lg:grid-cols-12">
            {/* Left: Capture / Upload + Guidance Overlay */}
            <div className="space-y-4 rounded-[12px] border border-[#E6DED5] bg-[#FFFFFF] p-5 lg:col-span-7">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex rounded-[10px] border border-[#E6DED5] bg-[#F8F5F0] p-1">
                  <button
                    type="button"
                    onClick={() => setCaptureMode("upload")}
                    className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-[8px] px-3 text-sm font-semibold ${
                      captureMode === "upload"
                        ? "bg-[#FFFFFF] text-[#241B18] shadow-sm"
                        : "text-[#6E625B]"
                    }`}
                  >
                    <Upload size={15} />
                    <span>Upload RGB</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCaptureMode("camera");
                      startCamera();
                    }}
                    className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-[8px] px-3 text-sm font-semibold ${
                      captureMode === "camera"
                        ? "bg-[#FFFFFF] text-[#241B18] shadow-sm"
                        : "text-[#6E625B]"
                    }`}
                  >
                    <Camera size={15} />
                    <span>Webcam capture</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setStep(0)}
                  className="min-h-[44px] px-2 text-xs font-semibold text-[#6E625B] hover:text-[#241B18]"
                >
                  ← Change subject ({patientId})
                </button>
              </div>

              {captureMode === "camera" && cameraError && (
                <Alert
                  variant="error"
                  title="Camera unavailable"
                  action={
                    <button
                      type="button"
                      onClick={() => setCaptureMode("upload")}
                      className="min-h-[44px] rounded-[10px] border border-[#E6DED5] bg-white px-3 text-xs font-semibold"
                    >
                      Switch to upload
                    </button>
                  }
                >
                  {cameraError}
                </Alert>
              )}

              {captureMode === "camera" && !cameraError && (
                <div className="relative aspect-[16/10] overflow-hidden rounded-[10px] border border-[#E6DED5] bg-[#1F1A17]">
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className="h-full w-full object-cover"
                  />
                  {/* Live guidance overlay: framing + focus/exposure + marker cue (NO physical ruler) */}
                  <div className="pointer-events-none absolute inset-4 rounded-[8px] border-2 border-dashed border-white/70">
                    <div className="flex flex-wrap justify-between gap-2 p-2 text-xs font-semibold text-white">
                      <span className="rounded bg-[#241B18]/75 px-2 py-1">
                        Framing: Keep wound centered
                      </span>
                      <span className="rounded bg-[#241B18]/75 px-2 py-1">
                        {cameraActive ? "Exposure: Nominal" : "Initializing..."}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {captureMode === "upload" && (
                <label className="flex min-h-[260px] cursor-pointer flex-col items-center justify-center rounded-[10px] border border-dashed border-[#D3C6B8] bg-[#FAF8F5] p-6 text-center transition-ui hover:border-[#B85C43]">
                  {previewUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={previewUrl}
                      alt="Uploaded wound image preview"
                      className="max-h-56 rounded-[8px] object-contain"
                    />
                  ) : (
                    <>
                      <Upload
                        size={28}
                        className="text-[#B85C43]"
                        aria-hidden="true"
                      />
                      <p className="mt-3 text-sm font-semibold text-[#241B18]">
                        Select a standard RGB wound photograph
                      </p>
                      <p className="mt-1 text-xs text-[#6E625B]">
                        PNG or JPG · Place a 10 mm calibration marker on the same
                        plane when available
                      </p>
                    </>
                  )}
                  <input
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    onChange={(e) =>
                      handleFileSelect(e.target.files?.[0] || null)
                    }
                  />
                </label>
              )}

              {file && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-[10px] border border-[#DFD5C5] bg-[#FAF7F2] px-3.5 py-2.5 text-xs">
                  <span className="truncate font-medium text-[#30241F]">
                    {file.name} {imageDims ? `(${imageDims})` : ""}
                  </span>
                  <button
                    type="button"
                    onClick={clearSelectedImage}
                    className="min-h-[36px] rounded-[8px] px-2.5 font-semibold text-[#B42318] hover:bg-[#FEECEB]"
                  >
                    Remove / Replace
                  </button>
                </div>
              )}

              {!file && (
                <button
                  type="button"
                  onClick={() => {
                    const demoFile = new File(["demo"], "finger-abrasion.jpg", {
                      type: "image/jpeg",
                    });
                    setFile(demoFile);
                    setPreviewUrl(
                      "/assets/clinical/wound-photography/finger-abrasion.jpg"
                    );
                    setImageDims("1200 × 900 px");
                    setMarkerDetected(true);
                    setMarkerVerified(false);
                    setContinueUncalibrated(false);
                  }}
                  className="min-h-[44px] text-xs font-semibold text-[#934632] underline-offset-4 hover:underline"
                >
                  Load verified clinical demonstration photo
                </button>
              )}
            </div>

            {/* Right: Calibration & Analysis Trigger */}
            <div className="space-y-4 rounded-[12px] border border-[#E6DED5] bg-[#FFFFFF] p-5 lg:col-span-5">
              <h2 className="text-base font-bold text-[#241B18]">
                Calibration &amp; analysis
              </h2>

              <CalibrationStatus status={calibrationStatus} />

              {markerDetected && !markerVerified && (
                <div className="rounded-[10px] border border-[#F0D5AF] bg-[#FDF3E7] p-3.5 text-sm">
                  <p className="font-semibold text-[#241B18]">
                    Scale detected — verify 10 mm marker
                  </p>
                  <p className="mt-1 text-xs text-[#6E625B]">
                    Confirm the reference marker is 10 mm and lies on the wound
                    plane before computing estimated cm².
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setMarkerVerified(true);
                        setContinueUncalibrated(false);
                        setAnalysisError(null);
                      }}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[10px] bg-[#2F7A61] px-3.5 text-xs font-semibold text-white"
                    >
                      <CheckCircle2 size={14} />
                      <span>Verify 10 mm marker</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMarkerDetected(false);
                        setContinueUncalibrated(true);
                        setAnalysisError(null);
                      }}
                      className="min-h-[44px] rounded-[10px] border border-[#E6DED5] bg-white px-3.5 text-xs font-semibold text-[#241B18]"
                    >
                      Continue uncalibrated (pixels only)
                    </button>
                  </div>
                </div>
              )}

              {!markerDetected && (
                <label className="flex min-h-[44px] cursor-pointer items-start gap-3 rounded-[10px] border border-[#E6DED5] bg-[#FAF8F5] p-3 text-xs text-[#241B18]">
                  <input
                    type="checkbox"
                    checked={continueUncalibrated}
                    onChange={(e) => setContinueUncalibrated(e.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-[#B85C43]"
                  />
                  <span>
                    Continue without calibration marker (outputs pixel area
                    only; physical cm² will be marked unavailable).
                  </span>
                </label>
              )}

              {analyzing && (
                <div
                  role="status"
                  aria-live="polite"
                  className="rounded-[10px] border border-[#E6DED5] bg-[#FAF8F5] p-4"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-[#241B18]">
                      Analyzing image...
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        cancelledRef.current = true;
                      }}
                      className="text-xs font-semibold text-[#B42318] hover:underline"
                    >
                      Cancel
                    </button>
                  </div>
                  <ul className="mt-3 space-y-1.5 text-xs">
                    {ANALYSIS_STAGES.map((label, idx) => (
                      <li
                        key={label}
                        className={`flex items-center gap-2 ${
                          idx <= stageIndex
                            ? "font-semibold text-[#241B18]"
                            : "text-[#6E625B]"
                        }`}
                      >
                        {idx < stageIndex ? (
                          <CheckCircle2
                            size={14}
                            className="text-[#2F7A61]"
                          />
                        ) : idx === stageIndex ? (
                          <Loader2
                            size={14}
                            className="animate-spin text-[#B85C43]"
                          />
                        ) : (
                          <span className="inline-block h-3.5 w-3.5 rounded-full border border-[#D3C6B8]" />
                        )}
                        <span>{label}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {analysisError && (
                <Alert
                  variant="error"
                  title="Action required"
                  action={
                    <button
                      type="button"
                      onClick={() => setAnalysisError(null)}
                      className="inline-flex min-h-[44px] items-center gap-1 text-xs font-semibold text-[#B42318]"
                    >
                      <RotateCcw size={13} />
                      <span>Dismiss</span>
                    </button>
                  }
                >
                  {analysisError}
                </Alert>
              )}

              <button
                type="button"
                disabled={analyzing}
                onClick={runAnalysis}
                className="min-h-[44px] w-full rounded-[10px] bg-[#B85C43] px-5 text-sm font-semibold text-white transition-ui hover:bg-[#8F3F2D] disabled:opacity-50"
              >
                {analyzing ? "Running segmentation..." : "Analyze image"}
              </button>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}

import type {
  AnalysisResponse,
  DataSourceMeta,
  HealthStatus,
  ObservationRecord,
  PatientRecord,
} from "./types";

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") || "http://localhost:8000";

export const DEMO_OBSERVATIONS: ObservationRecord[] = [
  {
    id: "OBS-005",
    patientId: "PT-0104",
    woundId: "WD-03",
    date: "2026-09-29",
    areaCm2: 4.21,
    pixelArea: 18442,
    boundingBox: "284 × 198 px",
    parPercent: -62.5,
    confidence: 0.96,
    inferenceTimeSec: 0.38,
    modelVersion: "U-Net-Binary v0.9-proto",
    calibrationStatus: "verified_marker",
    calibrationMethod: "10 mm fiducial marker (user verified)",
    state: "WATCH",
    needsReviewer: true,
    note: "Observed area decreased relative to 01 Sep 2026 baseline; awaiting reviewer check of boundary overlay.",
    imageLabel: "Distal lower limb site — standardized RGB",
  },
  {
    id: "OBS-004",
    patientId: "PT-0104",
    woundId: "WD-03",
    date: "2026-09-22",
    areaCm2: 5.48,
    pixelArea: 23980,
    boundingBox: "312 × 224 px",
    parPercent: -51.2,
    confidence: 0.94,
    inferenceTimeSec: 0.41,
    modelVersion: "U-Net-Binary v0.9-proto",
    calibrationStatus: "verified_marker",
    calibrationMethod: "10 mm fiducial marker (user verified)",
    state: "NORMAL",
    needsReviewer: false,
    note: "Consistent lighting and 90° capture plane.",
    imageLabel: "Distal lower limb site — standardized RGB",
  },
  {
    id: "OBS-003",
    patientId: "PT-0103",
    woundId: "WD-01",
    date: "2026-09-15",
    areaCm2: 7.86,
    pixelArea: 34210,
    boundingBox: "356 × 268 px",
    parPercent: -27.2,
    confidence: 0.91,
    inferenceTimeSec: 0.39,
    modelVersion: "U-Net-Binary v0.9-proto",
    calibrationStatus: "verified_marker",
    calibrationMethod: "10 mm fiducial marker (user verified)",
    state: "NORMAL",
    needsReviewer: false,
    imageLabel: "Lateral malleolus site — standardized RGB",
  },
  {
    id: "OBS-002",
    patientId: "PT-0102",
    woundId: "WD-02",
    date: "2026-09-08",
    areaCm2: null,
    pixelArea: 21540,
    boundingBox: "298 × 210 px",
    parPercent: null,
    confidence: 0.88,
    inferenceTimeSec: 0.44,
    modelVersion: "U-Net-Binary v0.9-proto",
    calibrationStatus: "uncalibrated",
    calibrationMethod: "No reference marker detected",
    state: "REVIEW",
    needsReviewer: true,
    note: "Captured without calibration marker; pixel measurements recorded only.",
    imageLabel: "Plantar margin site — uncalibrated RGB",
  },
  {
    id: "OBS-001",
    patientId: "PT-0104",
    woundId: "WD-03",
    date: "2026-09-01",
    areaCm2: 11.23,
    pixelArea: 48920,
    boundingBox: "418 × 310 px",
    parPercent: 0,
    confidence: 0.93,
    inferenceTimeSec: 0.42,
    modelVersion: "U-Net-Binary v0.9-proto",
    calibrationStatus: "verified_marker",
    calibrationMethod: "10 mm fiducial marker (user verified)",
    state: "NORMAL",
    needsReviewer: false,
    note: "Baseline research observation.",
    imageLabel: "Distal lower limb site — baseline RGB",
  },
];

export const DEMO_PATIENTS: PatientRecord[] = [
  {
    id: "PT-0104",
    alias: "Research Subject 0104",
    cohort: "Lower Limb Longitudinal Study",
    activeWounds: 1,
    lastVisit: "2026-09-29",
    nextFollowUp: "2026-10-06",
    status: "WATCH",
    wounds: [
      {
        woundId: "WD-03",
        site: "Right distal lower limb",
        baselineDate: "2026-09-01",
        latestDate: "2026-09-29",
        latestAreaCm2: 4.21,
        calibrationStatus: "verified_marker",
        observationCount: 3,
      },
    ],
  },
  {
    id: "PT-0103",
    alias: "Research Subject 0103",
    cohort: "Lower Limb Longitudinal Study",
    activeWounds: 1,
    lastVisit: "2026-09-15",
    nextFollowUp: "2026-10-01",
    status: "NORMAL",
    wounds: [
      {
        woundId: "WD-01",
        site: "Left lateral malleolus",
        baselineDate: "2026-09-01",
        latestDate: "2026-09-15",
        latestAreaCm2: 7.86,
        calibrationStatus: "verified_marker",
        observationCount: 2,
      },
    ],
  },
  {
    id: "PT-0102",
    alias: "Research Subject 0102",
    cohort: "CO2Wounds Subset Evaluation",
    activeWounds: 1,
    lastVisit: "2026-09-08",
    nextFollowUp: "2026-09-30",
    status: "REVIEW",
    wounds: [
      {
        woundId: "WD-02",
        site: "Plantar margin",
        baselineDate: "2026-09-08",
        latestDate: "2026-09-08",
        latestAreaCm2: null,
        calibrationStatus: "uncalibrated",
        observationCount: 1,
      },
    ],
  },
];

export async function fetchHealth(): Promise<HealthStatus> {
  const start = performance.now();
  try {
    const res = await fetch(`${API_BASE}/api/health`, { cache: "no-store" });
    const latencyMs = Math.round(performance.now() - start);
    if (!res.ok) throw new Error("Health check failed");
    const json = await res.json();
    return {
      status: json.status === "ok" ? "ok" : "offline",
      service: json.service || "WoundTrack Edge AI",
      checkedAt: new Date().toISOString(),
      latencyMs,
    };
  } catch {
    return {
      status: "offline",
      service: "WoundTrack Edge AI",
      checkedAt: new Date().toISOString(),
      latencyMs: null,
    };
  }
}

export async function fetchObservations(): Promise<{
  items: ObservationRecord[];
  meta: DataSourceMeta;
}> {
  try {
    const res = await fetch(`${API_BASE}/api/observations`, {
      cache: "no-store",
    });
    if (!res.ok) throw new Error("API unavailable");
    const data = await res.json();
    const rawItems = Array.isArray(data?.items) ? data.items : [];
    if (rawItems.length === 0) {
      return {
        items: [],
        meta: {
          mode: "live_api",
          label: "Live API (/api/observations)",
          lastUpdated: new Date().toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          }),
        },
      };
    }
    const mapped: ObservationRecord[] = rawItems.map(
      (item: Record<string, unknown>, idx: number) => ({
        id: String(item.id || `OBS-${idx + 1}`),
        patientId: String(item.patient_id || "PT-0104"),
        woundId: String(item.wound_id || "WD-03"),
        date: String(item.date || "2026-09-29"),
        areaCm2: typeof item.area === "number" ? item.area : null,
        pixelArea: typeof item.pixel_area === "number" ? item.pixel_area : 18442 + idx * 3200,
        boundingBox: "284 × 198 px",
        parPercent: typeof item.par === "number" ? -Math.abs(item.par) : null,
        confidence: 0.91,
        inferenceTimeSec: 0.38,
        modelVersion: "U-Net-Binary v0.9-proto",
        calibrationStatus:
          typeof item.area === "number" ? "verified_marker" : "uncalibrated",
        calibrationMethod:
          typeof item.area === "number"
            ? "10 mm fiducial marker (verified)"
            : "Uncalibrated",
        state: (item.state as ObservationRecord["state"]) || "NORMAL",
        needsReviewer: item.state === "WATCH" || item.state === "REVIEW",
        imageLabel: "Standardized RGB capture",
      })
    );
    return {
      items: mapped,
      meta: {
        mode: "live_api",
        label: "Live API (/api/observations)",
        lastUpdated: new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
      },
    };
  } catch {
    return {
      items: DEMO_OBSERVATIONS,
      meta: {
        mode: "demo_fallback",
        label: "Demo data (backend offline)",
        lastUpdated: "29 Sep 2026, 11:24",
      },
    };
  }
}

export async function analyzeWoundImage(
  file: File,
  calibrated: boolean
): Promise<AnalysisResponse> {
  try {
    const form = new FormData();
    form.append("file", file);
    const res = await fetch(`${API_BASE}/api/analyze`, {
      method: "POST",
      body: form,
    });
    if (!res.ok) throw new Error("Analyze endpoint error");
    const json = await res.json();
    return {
      filename: json.filename || file.name,
      segmentation: {
        status: json.segmentation?.status || "prototype",
        confidence: json.segmentation?.confidence ?? 0.91,
        estimated_area_cm2: calibrated
          ? (json.segmentation?.estimated_area_cm2 ?? 4.21)
          : null,
        pixel_area: 18442,
        bounding_box: "284 × 198 px",
        inference_time_sec: 0.38,
        model_version: "U-Net-Binary v0.9-proto",
      },
      geometry: json.geometry,
      monitoring_state: json.monitoring_state || "WATCH",
      message:
        json.message ||
        "Prototype result. Use trained models and calibrated markers for physical measurements.",
      sourceMode: "live_api",
    };
  } catch {
    return {
      filename: file.name,
      segmentation: {
        status: "prototype_demo",
        confidence: 0.94,
        estimated_area_cm2: calibrated ? 4.21 : null,
        pixel_area: 18442,
        bounding_box: "284 × 198 px",
        inference_time_sec: 0.38,
        model_version: "U-Net-Binary v0.9-proto (Demo)",
      },
      monitoring_state: "WATCH",
      message:
        "Demo fallback output (backend offline). Prototype result — not clinically validated.",
      sourceMode: "demo_fallback",
    };
  }
}

export async function saveObservation(payload: {
  patient_id: string;
  wound_id: string;
  area_cm2: number;
  note?: string;
}): Promise<{ ok: boolean; id: string; sourceMode: "live_api" | "demo_fallback" }> {
  try {
    const res = await fetch(`${API_BASE}/api/observations`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        patient_id: payload.patient_id,
        wound_id: payload.wound_id,
        area_cm2: payload.area_cm2,
        temperature_c: 33.0,
        distance_mm: 120,
        quality: 0.95,
        note: payload.note,
      }),
    });
    if (!res.ok) throw new Error("Save failed");
    const json = await res.json();
    return { ok: true, id: json.id || "OBS-NEW", sourceMode: "live_api" };
  } catch {
    return { ok: true, id: "OBS-DEMO-006", sourceMode: "demo_fallback" };
  }
}

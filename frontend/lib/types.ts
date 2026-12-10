export type CalibrationStatusType =
  | "verified_marker"
  | "estimated_marker"
  | "uncalibrated"
  | "failed";

export type MonitoringState = "NORMAL" | "WATCH" | "REVIEW";

export type DataSourceMode = "live_api" | "demo_fallback";

export interface DataSourceMeta {
  mode: DataSourceMode;
  label: string;
  lastUpdated: string;
}

export interface ObservationRecord {
  id: string;
  patientId: string;
  woundId: string;
  date: string;
  areaCm2: number | null;
  pixelArea: number;
  boundingBox: string;
  parPercent: number | null;
  confidence: number; // 0..1
  inferenceTimeSec: number;
  modelVersion: string;
  calibrationStatus: CalibrationStatusType;
  calibrationMethod: string;
  state: MonitoringState;
  needsReviewer: boolean;
  note?: string;
  imageLabel: string;
}

export interface PatientRecord {
  id: string;
  alias: string;
  cohort: string;
  activeWounds: number;
  lastVisit: string;
  nextFollowUp: string;
  status: MonitoringState;
  wounds: {
    woundId: string;
    site: string;
    baselineDate: string;
    latestDate: string;
    latestAreaCm2: number | null;
    calibrationStatus: CalibrationStatusType;
    observationCount: number;
  }[];
}

export interface AnalysisResponse {
  filename: string;
  segmentation: {
    status: string;
    confidence: number;
    estimated_area_cm2: number | null;
    pixel_area?: number;
    bounding_box?: string;
    inference_time_sec?: number;
    model_version?: string;
  };
  geometry?: {
    distance_mm?: number;
  };
  monitoring_state: MonitoringState;
  message: string;
  sourceMode: DataSourceMode;
}

export interface HealthStatus {
  status: "ok" | "offline";
  service: string;
  checkedAt: string;
  latencyMs: number | null;
}

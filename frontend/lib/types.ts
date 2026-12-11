export type UserRole = "patient" | "reviewer" | "admin";

export type UserStatus = "active" | "suspended" | "pending_reset";

export type CalibrationStatusType =
  | "verified_marker"
  | "estimated_marker"
  | "uncalibrated"
  | "failed";

export type MonitoringState = "NORMAL" | "WATCH" | "REVIEW";

export type ModelExecutionStatus =
  | "pending"
  | "completed"
  | "unavailable"
  | "failed";

export type ReviewDecisionStatus = "approved" | "needs_retake" | "flagged";

export interface AuthUser {
  id: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  patient_id: string | null;
  display_name?: string;
}

export interface AuthTokenResponse {
  user_id?: string;
  role?: UserRole;
  patient_id?: string | null;
  access_token: string;
  expires_in: number;
  user?: AuthUser;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  limit: number;
  offset: number;
}

export interface WoundSummary {
  id: string;
  patient_id: string;
  label: string;
  anatomical_site: string;
  onset_date: string | null;
  onset_source: string;
  onset_precision: string;
  baseline_observation_id: string | null;
  status: "active" | "resolved" | "archived";
  created_at: string;
  latest_observation_at?: string | null;
  observation_count?: number;
}

export interface PatientSummary {
  id: string;
  user_id: string | null;
  research_subject_id?: string;
  display_name: string;
  status: "active" | "archived";
  created_at: string;
  wound_count?: number;
  pending_review_count?: number;
  wounds?: WoundSummary[];
}

export interface ImageAssetMeta {
  id: string;
  observation_id?: string;
  mime_type?: string;
  file_size_bytes?: number;
  width_px: number;
  height_px: number;
  sha256_checksum?: string;
  uploaded_at?: string;
}

export interface CalibrationMeta {
  id?: string;
  calibration_status: CalibrationStatusType;
  calibration_method: string;
  reference_marker_mm?: number | null;
  measured_marker_px?: number | null;
  pixels_per_cm?: number | null;
  perspective_corrected?: boolean;
  calibration_quality?: string;
}

export interface ModelRunRecord {
  id: string;
  observation_id?: string;
  model_id?: string;
  model_version?: string;
  checkpoint_id?: string;
  classification_label?: string | null;
  classification_score?: number | null;
  mask_storage_key?: string | null;
  mask_url?: string | null;
  overlay_url?: string | null;
  contour_points?: Array<[number, number]> | null;
  pixel_area: number | null;
  physical_area_cm2: number | null;
  bounding_box_json?: string | null;
  inference_duration_sec?: number | null;
  runtime_device?: string;
  execution_status: ModelExecutionStatus;
  error_message?: string | null;
  message?: string | null;
  executed_at?: string;
}

export interface ReviewRecord {
  id: string;
  observation_id: string;
  reviewer_id: string;
  status: ReviewDecisionStatus;
  notes: string;
  version: number;
  reviewed_at: string;
}

export interface ObservationDetail {
  id: string;
  patient_id: string;
  wound_id: string;
  capture_timestamp: string;
  capture_timezone: string;
  server_receipt_timestamp: string;
  scheduled_date: string | null;
  is_retrospective: boolean;
  source_type: "patient_upload" | "clinician_assisted";
  review_status: "pending" | "reviewed" | "flagged";
  image_asset: ImageAssetMeta | null;
  calibration?: CalibrationMeta | null;
  model_run: ModelRunRecord | null;
  model_runs?: ModelRunRecord[];
  reviews?: ReviewRecord[];
}

export interface ScheduleSlot {
  date: string;
  status: "completed" | "upcoming" | "overdue" | "pending" | "retrospective";
  observation_id?: string | null;
}

export interface WoundScheduleResponse {
  configured: boolean;
  message?: string;
  schedule?: {
    id: string;
    wound_id: string;
    frequency_type: "every_2_days" | "every_3_days" | "weekly" | "custom";
    interval_days: number;
    effective_date: string;
    active: boolean;
  };
  next_due_date?: string | null;
  slots?: ScheduleSlot[];
}

export interface ProviderEntry {
  id: string;
  name: string;
  category: string;
  address: string;
  latitude: number;
  longitude: number;
  distance_km: number;
  phone: string | null;
  website: string | null;
  source: string;
  last_verified_at: string | null;
  listing_status: "verified" | "unverified" | "inactive";
}

export interface HealthStatus {
  status: "ok" | "offline";
  service: string;
  database?: string;
  ml_inference?: string;
  checkedAt: string;
  latencyMs: number | null;
  errorDetail?: string;
}

export interface AnalysisStreamEvent {
  event_id?: string;
  stage: string;
  status: "started" | "completed" | "skipped" | "unavailable" | "failed";
  timestamp: string;
  message?: string;
  progress_pct?: number | null;
  artifact_url?: string | null;
  metadata?: Record<string, unknown>;
}

/** Legacy summary shape retained for WoundWidgets compatibility. */
export interface ObservationRecord {
  id: string;
  patientId: string;
  woundId: string;
  date: string;
  areaCm2: number | null;
  pixelArea: number;
  boundingBox: string;
  parPercent: number | null;
  confidence: number;
  inferenceTimeSec: number;
  modelVersion: string;
  calibrationStatus: CalibrationStatusType;
  calibrationMethod: string;
  state: MonitoringState;
  needsReviewer: boolean;
  note?: string;
  imageLabel: string;
}

import type {
  AuthUser,
  ObservationDetail,
  PatientSummary,
  WoundScheduleResponse,
  WoundSummary,
} from "./types";

/**
 * Isolated DEMO MODE fixtures.
 * NEVER returned automatically on API failure. Only used when the user
 * explicitly activates Demo Mode while the System B backend is offline.
 */
export const DEMO_BANNER_LABEL =
  "DEMO DATA — NOT REAL PATIENT INFORMATION (Backend offline / explicit preview mode)";

export const DEMO_PATIENT_USER: AuthUser = {
  id: "demo-user-patient",
  email: "demo.patient@woundtrack.local",
  role: "patient",
  status: "active",
  patient_id: "demo-pt-0104",
  display_name: "Demo Patient",
};

export const DEMO_REVIEWER_USER: AuthUser = {
  id: "demo-user-reviewer",
  email: "demo.reviewer@woundtrack.local",
  role: "reviewer",
  status: "active",
  patient_id: null,
  display_name: "Demo Reviewer",
};

export const DEMO_WOUNDS: WoundSummary[] = [
  {
    id: "demo-wd-03",
    patient_id: "demo-pt-0104",
    label: "Right distal lower limb (Demo)",
    anatomical_site: "Right distal lower limb",
    onset_date: "2026-08-28",
    onset_source: "patient_reported",
    onset_precision: "approximate",
    baseline_observation_id: "demo-obs-001",
    status: "active",
    created_at: "2026-09-01T09:00:00Z",
    latest_observation_at: "2026-09-29T09:15:00+05:30",
    observation_count: 3,
  },
  {
    id: "demo-wd-04",
    patient_id: "demo-pt-0104",
    label: "Left lateral malleolus (Demo)",
    anatomical_site: "Left lateral malleolus",
    onset_date: null,
    onset_source: "unknown",
    onset_precision: "unknown",
    baseline_observation_id: "demo-obs-004",
    status: "active",
    created_at: "2026-09-15T10:00:00Z",
    latest_observation_at: "2026-09-15T10:00:00+05:30",
    observation_count: 1,
  },
];

export const DEMO_PATIENTS: PatientSummary[] = [
  {
    id: "demo-pt-0104",
    user_id: "demo-user-patient",
    research_subject_id: "DEMO-SUBJ-0104",
    display_name: "Demo Subject 0104",
    status: "active",
    created_at: "2026-09-01T09:00:00Z",
    wound_count: 2,
    pending_review_count: 1,
    wounds: DEMO_WOUNDS,
  },
];

export const DEMO_OBSERVATIONS: ObservationDetail[] = [
  {
    id: "demo-obs-003",
    patient_id: "demo-pt-0104",
    wound_id: "demo-wd-03",
    capture_timestamp: "2026-09-29T09:15:00+05:30",
    capture_timezone: "Asia/Kolkata",
    server_receipt_timestamp: "2026-09-29T03:45:12Z",
    scheduled_date: "2026-09-29",
    is_retrospective: false,
    source_type: "patient_upload",
    review_status: "pending",
    image_asset: {
      id: "demo-img-003",
      width_px: 1200,
      height_px: 900,
      mime_type: "image/jpeg",
    },
    calibration: {
      calibration_status: "uncalibrated",
      calibration_method: "none",
    },
    model_run: {
      id: "demo-run-003",
      execution_status: "unavailable",
      runtime_device: "unavailable",
      pixel_area: null,
      physical_area_cm2: null,
      message:
        "DEMONSTRATION STATE — Model inference unavailable until System B checkpoint is loaded.",
    },
  },
  {
    id: "demo-obs-002",
    patient_id: "demo-pt-0104",
    wound_id: "demo-wd-03",
    capture_timestamp: "2026-09-22T09:10:00+05:30",
    capture_timezone: "Asia/Kolkata",
    server_receipt_timestamp: "2026-09-22T03:40:05Z",
    scheduled_date: "2026-09-22",
    is_retrospective: false,
    source_type: "patient_upload",
    review_status: "reviewed",
    image_asset: {
      id: "demo-img-002",
      width_px: 1200,
      height_px: 900,
      mime_type: "image/jpeg",
    },
    calibration: {
      calibration_status: "uncalibrated",
      calibration_method: "none",
    },
    model_run: {
      id: "demo-run-002",
      execution_status: "unavailable",
      runtime_device: "unavailable",
      pixel_area: null,
      physical_area_cm2: null,
      message:
        "DEMONSTRATION STATE — Model inference unavailable until System B checkpoint is loaded.",
    },
  },
  {
    id: "demo-obs-001",
    patient_id: "demo-pt-0104",
    wound_id: "demo-wd-03",
    capture_timestamp: "2026-09-01T09:00:00+05:30",
    capture_timezone: "Asia/Kolkata",
    server_receipt_timestamp: "2026-09-01T03:30:00Z",
    scheduled_date: "2026-09-01",
    is_retrospective: false,
    source_type: "patient_upload",
    review_status: "reviewed",
    image_asset: {
      id: "demo-img-001",
      width_px: 1200,
      height_px: 900,
      mime_type: "image/jpeg",
    },
    calibration: {
      calibration_status: "uncalibrated",
      calibration_method: "none",
    },
    model_run: {
      id: "demo-run-001",
      execution_status: "unavailable",
      runtime_device: "unavailable",
      pixel_area: null,
      physical_area_cm2: null,
      message:
        "DEMONSTRATION STATE — Model inference unavailable until System B checkpoint is loaded.",
    },
  },
];

export const DEMO_SCHEDULE: WoundScheduleResponse = {
  configured: true,
  schedule: {
    id: "demo-sched-01",
    wound_id: "demo-wd-03",
    frequency_type: "every_3_days",
    interval_days: 3,
    effective_date: "2026-09-01",
    active: true,
  },
  next_due_date: "2026-10-02",
  slots: [
    { date: "2026-09-01", status: "completed", observation_id: "demo-obs-001" },
    { date: "2026-09-22", status: "completed", observation_id: "demo-obs-002" },
    { date: "2026-09-29", status: "pending", observation_id: "demo-obs-003" },
    { date: "2026-10-02", status: "upcoming", observation_id: null },
  ],
};

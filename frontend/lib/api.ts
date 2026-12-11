import type {
  AnalysisStreamEvent,
  AuthTokenResponse,
  AuthUser,
  HealthStatus,
  ObservationDetail,
  PaginatedResponse,
  PatientSummary,
  ProviderEntry,
  ReviewDecisionStatus,
  WoundScheduleResponse,
  WoundSummary,
} from "./types";

export const API_BASE =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") || "http://localhost:8000";

export class ApiError extends Error {
  status: number;
  code: string;
  isNetworkError: boolean;

  constructor(
    message: string,
    options: { status?: number; code?: string; isNetworkError?: boolean } = {}
  ) {
    super(message);
    this.name = "ApiError";
    this.status = options.status ?? 0;
    this.code = options.code ?? "UNKNOWN_ERROR";
    this.isNetworkError = options.isNetworkError ?? false;
  }
}

let accessTokenMemory: string | null = null;

export function setAccessToken(token: string | null) {
  accessTokenMemory = token;
  if (typeof window !== "undefined") {
    if (token) {
      sessionStorage.setItem("wt_access_token", token);
    } else {
      sessionStorage.removeItem("wt_access_token");
    }
  }
}

export function getAccessToken(): string | null {
  if (accessTokenMemory) return accessTokenMemory;
  if (typeof window !== "undefined") {
    accessTokenMemory = sessionStorage.getItem("wt_access_token");
  }
  return accessTokenMemory;
}

async function apiRequest<T>(
  path: string,
  init: RequestInit = {},
  { skipAuth = false }: { skipAuth?: boolean } = {}
): Promise<T> {
  const headers = new Headers(init.headers);
  if (!skipAuth) {
    const token = getAccessToken();
    if (token && !headers.has("Authorization")) {
      headers.set("Authorization", `Bearer ${token}`);
    }
  }

  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      ...init,
      headers,
      cache: "no-store",
      credentials: "include",
    });
  } catch (err) {
    throw new ApiError(
      `Cannot reach backend at ${API_BASE}${path}. Ensure System B FastAPI server is running.`,
      {
        status: 0,
        code: "NETWORK_ERROR",
        isNetworkError: true,
      }
    );
  }

  if (res.status === 204) {
    return undefined as T;
  }

  let body: Record<string, unknown> | null = null;
  try {
    body = (await res.json()) as Record<string, unknown>;
  } catch {
    body = null;
  }

  if (!res.ok) {
    const detail =
      (typeof body?.detail === "string" && body.detail) ||
      `Request failed with HTTP ${res.status}`;
    const code =
      (typeof body?.code === "string" && body.code) ||
      (res.status === 401
        ? "UNAUTHORIZED"
        : res.status === 403
        ? "FORBIDDEN"
        : res.status === 404
        ? "NOT_FOUND"
        : res.status === 429
        ? "RATE_LIMITED"
        : "HTTP_ERROR");
    throw new ApiError(detail, { status: res.status, code });
  }

  return body as T;
}

export async function fetchHealth(): Promise<HealthStatus> {
  const start = performance.now();
  try {
    const json = await apiRequest<{
      status?: string;
      service?: string;
      database?: string;
      ml_inference?: string;
    }>("/api/health", {}, { skipAuth: true });
    return {
      status: json.status === "ok" ? "ok" : "offline",
      service: json.service || "WoundTrack Edge AI",
      database: json.database,
      ml_inference: json.ml_inference,
      checkedAt: new Date().toISOString(),
      latencyMs: Math.round(performance.now() - start),
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Backend unreachable";
    return {
      status: "offline",
      service: "WoundTrack Edge AI",
      checkedAt: new Date().toISOString(),
      latencyMs: null,
      errorDetail: msg,
    };
  }
}

// --- Auth ---
export async function login(payload: {
  email: string;
  password: string;
}): Promise<AuthTokenResponse> {
  const res = await apiRequest<AuthTokenResponse>(
    "/api/auth/login",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    },
    { skipAuth: true }
  );
  if (res.access_token) setAccessToken(res.access_token);
  return res;
}

export async function registerPatient(payload: {
  email: string;
  password: string;
  display_name: string;
  consent_acknowledged: boolean;
  consent_version: string;
}): Promise<AuthTokenResponse> {
  const res = await apiRequest<AuthTokenResponse>(
    "/api/auth/register",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    },
    { skipAuth: true }
  );
  if (res.access_token) setAccessToken(res.access_token);
  return res;
}

export async function acceptPatientInvite(payload: {
  invite_token: string;
  email: string;
  password: string;
  consent_acknowledged: boolean;
  consent_version: string;
}): Promise<AuthTokenResponse> {
  const res = await apiRequest<AuthTokenResponse>(
    "/api/auth/accept-invite",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    },
    { skipAuth: true }
  );
  if (res.access_token) setAccessToken(res.access_token);
  return res;
}

export async function logout(): Promise<void> {
  try {
    await apiRequest<void>("/api/auth/logout", { method: "POST" });
  } finally {
    setAccessToken(null);
  }
}

export async function fetchMe(): Promise<AuthUser> {
  return apiRequest<AuthUser>("/api/auth/me");
}

// --- Patients & Wounds ---
export async function fetchPatients(params?: {
  q?: string;
  status?: string;
  limit?: number;
  offset?: number;
}): Promise<PaginatedResponse<PatientSummary>> {
  const qs = new URLSearchParams();
  if (params?.q) qs.set("q", params.q);
  if (params?.status) qs.set("status", params.status);
  if (params?.limit) qs.set("limit", String(params.limit));
  if (params?.offset) qs.set("offset", String(params.offset));
  const suffix = qs.toString() ? `?${qs.toString()}` : "";
  return apiRequest<PaginatedResponse<PatientSummary>>(`/api/patients${suffix}`);
}

export async function fetchPatientDetail(
  patientId: string
): Promise<PatientSummary> {
  return apiRequest<PatientSummary>(`/api/patients/${patientId}`);
}

export async function createPatient(payload: {
  display_name: string;
  consent_acknowledged: boolean;
  consent_version: string;
}): Promise<PatientSummary> {
  return apiRequest<PatientSummary>("/api/patients", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

export async function createPatientInvitation(
  patientId: string,
  expiresInHours = 72
): Promise<{
  invitation_id: string;
  invite_token: string;
  expires_at: string;
}> {
  return apiRequest(`/api/patients/${patientId}/invitations`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ expires_in_hours: expiresInHours }),
  });
}

export async function fetchPatientWounds(
  patientId: string
): Promise<PaginatedResponse<WoundSummary>> {
  return apiRequest<PaginatedResponse<WoundSummary>>(
    `/api/patients/${patientId}/wounds`
  );
}

export async function createWound(payload: {
  patient_id?: string | null;
  label: string;
  anatomical_site: string;
  onset_date?: string | null;
  onset_source?: string;
  onset_precision?: string;
}): Promise<WoundSummary> {
  return apiRequest<WoundSummary>("/api/wounds", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

// --- Observations & Canonical Upload ---
export async function submitObservation(payload: {
  wound_id: string;
  file: File;
  capture_timestamp: string;
  capture_timezone: string;
  scheduled_date?: string | null;
  is_retrospective: boolean;
  calibration_status: "uncalibrated" | "verified_marker";
  reference_marker_mm?: number | null;
}): Promise<ObservationDetail> {
  const form = new FormData();
  form.append("wound_id", payload.wound_id);
  form.append("file", payload.file);
  form.append("capture_timestamp", payload.capture_timestamp);
  form.append("capture_timezone", payload.capture_timezone);
  if (payload.scheduled_date) {
    form.append("scheduled_date", payload.scheduled_date);
  }
  form.append("is_retrospective", String(payload.is_retrospective));
  form.append("calibration_status", payload.calibration_status);
  if (payload.reference_marker_mm != null) {
    form.append("reference_marker_mm", String(payload.reference_marker_mm));
  }

  return apiRequest<ObservationDetail>("/api/observations", {
    method: "POST",
    body: form,
  });
}

export async function fetchObservations(params?: {
  wound_id?: string;
  patient_id?: string;
  review_status?: string;
  limit?: number;
  offset?: number;
}): Promise<PaginatedResponse<ObservationDetail>> {
  const qs = new URLSearchParams();
  if (params?.wound_id) qs.set("wound_id", params.wound_id);
  if (params?.patient_id) qs.set("patient_id", params.patient_id);
  if (params?.review_status) qs.set("review_status", params.review_status);
  if (params?.limit) qs.set("limit", String(params.limit));
  if (params?.offset) qs.set("offset", String(params.offset));
  const suffix = qs.toString() ? `?${qs.toString()}` : "";
  return apiRequest<PaginatedResponse<ObservationDetail>>(
    `/api/observations${suffix}`
  );
}

export async function fetchObservationDetail(
  observationId: string
): Promise<ObservationDetail> {
  return apiRequest<ObservationDetail>(`/api/observations/${observationId}`);
}

export async function fetchAuthorizedPathBlobUrl(
  pathOrUrl: string
): Promise<string> {
  const fullUrl = pathOrUrl.startsWith("http")
    ? pathOrUrl
    : `${API_BASE}${pathOrUrl}`;
  const token = getAccessToken();
  const headers = new Headers();
  if (token) headers.set("Authorization", `Bearer ${token}`);
  const res = await fetch(fullUrl, {
    headers,
    credentials: "include",
    cache: "no-store",
  });
  if (!res.ok) {
    throw new ApiError(`Failed to load artifact (${res.status})`, {
      status: res.status,
    });
  }
  const blob = await res.blob();
  return URL.createObjectURL(blob);
}

export async function fetchAuthorizedImageBlobUrl(
  observationId: string
): Promise<string> {
  return fetchAuthorizedPathBlobUrl(`/api/observations/${observationId}/image`);
}

export async function submitReview(
  observationId: string,
  payload: { status: ReviewDecisionStatus; notes: string }
): Promise<{ id: string; status: ReviewDecisionStatus; reviewed_at: string }> {
  return apiRequest(`/api/observations/${observationId}/review`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

// --- Schedules, Providers & Reports ---
export async function fetchWoundSchedule(
  woundId: string
): Promise<WoundScheduleResponse> {
  return apiRequest<WoundScheduleResponse>(`/api/wounds/${woundId}/schedule`);
}

export async function fetchNearbyProviders(params?: {
  lat?: number;
  lon?: number;
  radius_km?: number;
  category?: string;
}): Promise<PaginatedResponse<ProviderEntry>> {
  const qs = new URLSearchParams();
  if (params?.lat != null) qs.set("lat", String(params.lat));
  if (params?.lon != null) qs.set("lon", String(params.lon));
  if (params?.radius_km != null) qs.set("radius_km", String(params.radius_km));
  if (params?.category) qs.set("category", params.category);
  const suffix = qs.toString() ? `?${qs.toString()}` : "";
  return apiRequest<PaginatedResponse<ProviderEntry>>(
    `/api/providers/nearby${suffix}`
  );
}

// --- Live SSE Analysis Events ---
export function subscribeAnalysisEvents(
  runId: string,
  onEvent: (ev: AnalysisStreamEvent) => void,
  onError: (err: Error) => void
): () => void {
  const url = `${API_BASE}/api/runs/${encodeURIComponent(runId)}/events`;
  const es = new EventSource(url, { withCredentials: true });

  es.onmessage = (msg) => {
    try {
      const parsed = JSON.parse(msg.data) as AnalysisStreamEvent;
      onEvent(parsed);
      if (
        parsed.status === "completed" ||
        parsed.status === "unavailable" ||
        parsed.status === "failed"
      ) {
        es.close();
      }
    } catch {
      // Ignore malformed keepalive frames
    }
  };

  es.onerror = () => {
    es.close();
    onError(
      new Error(
        `Analysis event stream disconnected (${url}). Check backend connectivity or refresh status.`
      )
    );
  };

  return () => es.close();
}

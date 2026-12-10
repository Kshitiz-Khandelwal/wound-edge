# API Integration Notes (`docs/API_INTEGRATION_NOTES.md`)

- **Backend (`backend/main.py`):** Unmodified FastAPI `1.0.0` service on `NEXT_PUBLIC_API_URL` (default `http://localhost:8000`).
- **Endpoints Consumed (`frontend/lib/api.ts`):**
  - `GET /api/health` -> `/settings` integration status + latency.
  - `GET /api/observations` -> `/dashboard` observation list and trend chart.
  - `POST /api/analyze` -> `/assessment` image analysis (`FormData` file upload).
  - `POST /api/observations` -> `/review` observation persistence.
- **Demo Fallback Layer:** When FastAPI is unreachable, `lib/api.ts` returns internally consistent `DEMO_OBSERVATIONS` / `DEMO_PATIENTS` and surfaces `DEMO DATA — NOT CONNECTED TO LIVE BACKEND` banners. Never fakes successful API writes as live persistence.

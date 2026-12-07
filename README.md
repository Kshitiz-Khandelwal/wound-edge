# WoundTrack-Edge AI

> **Engineering Prototype**: Multimodal, longitudinal wound-healing trajectory monitoring dashboard and API.
> **Disclaimer**: This is an engineering and demonstration prototype — **not** a clinically validated medical device or autonomous diagnostic/treatment system. Values shown in the current demo are simulated/prototype values.

---

## 1. Project Overview
WoundTrack-Edge AI is a prototype system designed to track wound-healing progression over time by combining visual (RGB), thermal, and geometric (capture distance / area) indicators into a unified longitudinal dashboard with `NORMAL`, `WATCH`, and `REVIEW` monitoring states.

## 2. Problem Statement
Point-in-time wound inspection makes it difficult to detect subtle divergence from an expected healing trajectory. Standardizing capture distance, tracking Percentage Area Reduction (PAR), and surfacing longitudinal trends in a review-oriented interface helps organize follow-up observations.

## 3. Objectives
- Provide a clean, clinician-oriented web dashboard for longitudinal wound trajectory review.
- Expose a FastAPI backend for health checks, observation retrieval, PAR computation, and prototype image-analysis responses.
- Establish a modular project structure for future segmentation, thermal fusion, and edge-device integration.

## 4. Implemented Features (Current Prototype)
- **Interactive Dashboard (`frontend/app/page.tsx`)**:
  - Metric summary cards (Wound area in `cm²`, Mean thermal in `°C`, Capture distance in `mm`, PAR `%`).
  - SVG healing trajectory chart across observations (`OBS-001` through `OBS-005`).
  - Decision-support `Review signal` panel (`NORMAL` / `WATCH` state badges and quality indicators).
  - Selectable observation history list and capture upload modal UI.
- **FastAPI Backend (`backend/main.py`)**:
  - `GET /api/health` — Service health check.
  - `GET /api/observations` — Returns the 5 prototype longitudinal observations (`OBS-001`..`OBS-005`).
  - `POST /api/observations` — Accepts an `Observation` payload, computes PAR against baseline (`10.8 cm²`), and returns `NORMAL` or `REVIEW` state.
  - `POST /api/analyze` — Accepts an uploaded image file and returns a prototype segmentation/thermal/geometry JSON payload.
- **Containerization**: `docker-compose.yml` with `backend/Dockerfile` and `frontend/Dockerfile`.

## 5. System Architecture
```text
Capture (RGB + Thermal + Distance)
   └──► Frontend (Next.js 16 / React 19 / Tailwind CSS) :3000
           └──► Backend API (FastAPI / Uvicorn) :8000
                   ├── GET  /api/health
                   ├── GET  /api/observations
                   ├── POST /api/observations
                   └── POST /api/analyze  (prototype stub)
```
See [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) for the high-level pipeline design.

## 6. Technology Stack
- **Frontend**: Next.js `16.3.8`, React `19.2.0`, TypeScript `^5`, Tailwind CSS `^4`, `lucide-react`
- **Backend**: FastAPI, Uvicorn (`uvicorn[standard]`), Pydantic, `python-multipart`
- **Containerization**: Docker & Docker Compose

## 7. Directory Structure
```text
WoundTrack_Edge_AI/
├── ai/                  # AI pipeline documentation placeholder
├── backend/             # FastAPI service (main.py, requirements.txt, Dockerfile)
├── database/            # Database storage placeholder (.gitkeep)
├── datasets/            # Raw & annotated dataset placeholders (.gitkeep)
├── deployment/          # Deployment config placeholder (.gitkeep)
├── docs/                # ARCHITECTURE.md
├── frontend/            # Next.js App Router dashboard
├── models/              # Segmentation & fusion model placeholders (.gitkeep)
├── scripts/             # Utility scripts placeholder (.gitkeep)
├── storage/             # Raw & processed media placeholders (.gitkeep)
├── tests/               # Test directory placeholder (.gitkeep)
├── docker-compose.yml
└── README.md
```

## 8. Installation Instructions
### Prerequisites
- Node.js 20+ (verified with Node `v24.16.0`)
- Python 3.11+ (verified with Python `3.14.5`)

### Install Dependencies
```bash
# Frontend
cd frontend
npm install

# Backend
cd ../backend
python -m venv .venv
# Windows PowerShell: .\.venv\Scripts\Activate.ps1
# macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
```

## 9. Setup & Run Instructions
```bash
# Terminal 1: Backend (port 8000)
cd backend
uvicorn main:app --reload --port 8000

# Terminal 2: Frontend (port 3000)
cd frontend
npm run dev
```
Open `http://localhost:3000` in your browser.

Or with Docker Compose:
```bash
docker compose up --build
```

## 10. Environment Variables
No `.env` file is required for the current prototype. For production or extended deployments, configure standard API/URL variables via `.env` (excluded by `.gitignore`).

## 11. API Documentation
- **`GET /api/health`** → `{"status": "ok", "service": "WoundTrack Edge AI"}`
- **`GET /api/observations`** → `{"items": [...]}` (5 prototype observations)
- **`POST /api/observations`** → Body: `{patient_id, wound_id, area_cm2, temperature_c, distance_mm, quality?, note?}` → Returns computed `par`, `state` (`NORMAL` | `REVIEW`), and `created_at`.
- **`POST /api/analyze`** → Multipart `file` upload → Returns prototype segmentation, thermal, geometry, and `monitoring_state` (`WATCH`).

Interactive OpenAPI docs are served at `http://localhost:8000/docs` when the backend is running.

## 12. Demo Instructions
1. Start both the FastAPI backend (`:8000`) and Next.js frontend (`:3000`).
2. Browse the **Overview** dashboard to inspect the 5 longitudinal observations (`OBS-001` to `OBS-005`).
3. Click any item in **Observation history** to update the active metric cards and **Review signal** panel.
4. Click **New observation** to open the image-upload modal UI.

## 13. Screenshots
*No screenshots are currently bundled in the repository. Run the frontend locally at `http://localhost:3000` to capture UI screenshots.*

## 14. Limitations
- **Simulated Data**: Frontend metrics and `/api/observations` use hardcoded prototype data (`OBS-001`–`OBS-005`).
- **Stubbed Analysis**: `/api/analyze` returns fixed prototype values; trained segmentation/fusion models are not yet bundled in `models/`.
- **No Persistence**: No active database is wired (`database/` is currently a placeholder).
- **Frontend–Backend Wiring**: The upload modal currently closes locally without submitting to `/api/analyze`.
- **Not Clinically Validated**: Intended solely as an engineering demonstration.

## 15. Future Improvements
- Connect the frontend upload modal and observation feed directly to the FastAPI endpoints.
- Integrate calibrated RGB-thermal registration and trained segmentation/fusion models into `models/`.
- Add persistent database storage (SQLite/PostgreSQL) and automated unit/integration tests under `tests/`.

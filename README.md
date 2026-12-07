# WoundTrack-Edge AI

> **Engineering & Demo Prototype** for non-invasive, multimodal longitudinal wound-healing trajectory monitoring.
>
> **Disclaimer:** This is an engineering prototype, **not** a clinically validated medical device or autonomous diagnostic/treatment system. Thermal, geometric, and AI outputs in the current demo are simulated/prototype values.

---

## 1. Project Overview
WoundTrack-Edge is a prototype monitoring system designed to track wound-healing progression over time and highlight deviations from an expected healing trajectory using multimodal indicators (RGB imagery, thermal readings, capture distance/geometry, and Percentage Area Reduction — PAR) surfaced as `NORMAL`, `WATCH`, or `REVIEW` signals.

## 2. Problem Statement
Standard wound assessments rely on periodic manual visual inspection and ruler measurements, making longitudinal trend tracking inconsistent and making early divergence (e.g., stalled healing or thermal anomalies) easy to miss between visits.

## 3. Objectives
- Provide a unified dashboard for longitudinal wound area, thermal, and capture-geometry tracking.
- Compute Percentage Area Reduction (PAR) relative to baseline observations.
- Surface interpretable review states (`NORMAL`, `WATCH`, `REVIEW`) for human-in-the-loop oversight.
- Expose a clean FastAPI + Next.js architecture ready for future edge model and sensor integration.

## 4. Features (Implemented in Demo)
- **Interactive Dashboard (`frontend/app/page.tsx`)**:
  - KPI cards for Wound Area (`cm²`), Mean Thermal (`°C`), Capture Distance (`mm`), and PAR (`%`).
  - SVG Healing Trajectory chart across longitudinal observations (`OBS-001`–`OBS-005`).
  - Review Signal panel (`WATCH` / `NORMAL`) with checklist indicators.
  - Latest Multimodal Evidence cards (RGB vision, Thermal, Geometry).
  - Interactive Observation History selector and "New observation" upload modal UI.
  - Navigation tabs (`Overview`, `Observations`, `Trajectory`, `Review`, `Reports`).
- **FastAPI Backend (`backend/main.py`)**:
  - `GET /api/health` — service health check.
  - `GET /api/observations` — returns longitudinal demo observations (`OBS-001`–`OBS-005`).
  - `POST /api/observations` — calculates PAR against baseline (`10.8 cm²`) and returns `NORMAL` or `REVIEW` state.
  - `POST /api/analyze` — accepts an uploaded image file and returns a prototype segmentation/thermal/geometry JSON response.
- **Containerization**: `docker-compose.yml` with `backend/Dockerfile` and `frontend/Dockerfile`.

## 5. System Architecture
```text
Capture (RGB + Thermal + Distance)
   │
   ▼
Backend API (FastAPI :8000) ──► /api/health, /api/observations, /api/analyze
   │
   ▼
Frontend Dashboard (Next.js :3000) ──► Trajectory Chart, KPIs, Review Signal, History
```

Planned AI pipeline stages (see `ai/README.md` and `docs/ARCHITECTURE.md`):
`Capture → Segment → Measure → Fuse → Track over time → Detect deviation → Review`

## 6. Technology Stack
- **Frontend**: Next.js `16.3.8` (App Router, Turbopack), React `19.2.0`, TypeScript `^5.0.0`, Tailwind CSS `^4.0.0`, `lucide-react` `^0.468.0`
- **Backend**: Python, FastAPI, Uvicorn, Pydantic, `python-multipart`
- **DevOps**: Docker & Docker Compose

## 7. Directory Structure
```text
WoundTrack_Edge_AI/
├── ai/                  # Planned AI pipeline documentation (README.md)
├── backend/             # FastAPI application (main.py, requirements.txt, Dockerfile)
├── database/            # Database directory (.gitkeep)
├── datasets/            # Raw & annotated dataset placeholders (.gitkeep)
├── deployment/          # Deployment configs (.gitkeep)
├── docs/                # Architecture documentation (ARCHITECTURE.md)
├── frontend/            # Next.js 16 + TypeScript + Tailwind CSS dashboard
├── models/              # Segmentation & fusion model weights placeholders (.gitkeep)
├── scripts/             # Utility scripts (.gitkeep)
├── storage/             # Raw & processed media placeholders (.gitkeep)
├── tests/               # Test directory (.gitkeep)
├── .env.example         # Example environment variables
├── .gitignore           # Excludes node_modules, .next, .venv, .env, datasets, models
├── docker-compose.yml   # Multi-service orchestration (backend + frontend)
└── README.md
```

## 8. Installation Instructions
### Prerequisites
- Node.js 20+ (tested on `v24.16.0`) and `npm`
- Python 3.11+ (tested on `3.14.5`)
- Optional: Docker & Docker Compose

### Backend
```bash
cd backend
python -m venv .venv
# Linux/macOS: source .venv/bin/activate
# Windows PowerShell: .venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

### Frontend
```bash
cd frontend
npm install
```

## 9. Setup Instructions
Copy `.env.example` to `.env` if customizing ports or API URLs:
```bash
cp .env.example .env
```

Start both services locally (two terminals):
```bash
# Terminal 1 — Backend
cd backend
uvicorn main:app --reload --port 8000

# Terminal 2 — Frontend
cd frontend
npm run dev
```
Or with Docker Compose:
```bash
docker compose up --build
```

## 10. Environment Variables
See `.env.example`:
- `NEXT_PUBLIC_API_URL` (optional, default `http://localhost:8000`)
- `BACKEND_PORT` (optional, default `8000`)
- `FRONTEND_PORT` (optional, default `3000`)

## 11. API Documentation
| Method | Endpoint | Description | Request | Sample Response |
|---|---|---|---|---|
| `GET` | `/api/health` | Health check | — | `{"status":"ok","service":"WoundTrack Edge AI"}` |
| `GET` | `/api/observations` | List demo observations | — | `{"items":[...]}` |
| `POST` | `/api/observations` | Compute PAR & state | `Observation` JSON (`patient_id`, `wound_id`, `area_cm2`, `temperature_c`, `distance_mm`, `quality`, `note`) | `{"id":"OBS-006","area":6.5,"par":39.8,"state":"NORMAL","created_at":"..."}` |
| `POST` | `/api/analyze` | Prototype image analysis | `multipart/form-data` (`file`) | `{"filename":"...","segmentation":{"status":"prototype",...},"monitoring_state":"WATCH",...}` |

## 12. Demo Instructions
1. Start the backend on `http://localhost:8000` and frontend on `http://localhost:3000`.
2. Open `http://localhost:3000` in a browser.
3. Click through observations in **Observation history** (`OBS-001` to `OBS-005`) to inspect KPI updates.
4. Click **New observation** to open the image capture/upload modal.
5. Verify backend endpoints directly via `http://localhost:8000/docs` (Swagger UI).

## 13. Screenshots
*No static screenshots are currently committed in this repository.*

## 14. Limitations
- **Simulated Data**: Both frontend (`OBS-001`–`OBS-005`) and backend (`/api/observations`, `/api/analyze`) currently serve simulated/prototype values rather than live database records or trained ML inference.
- **Disconnected Frontend-Backend Upload**: The frontend upload modal is a UI prototype and does not yet submit `multipart/form-data` to `POST /api/analyze`.
- **Empty Model/Dataset Directories**: `models/`, `datasets/`, `database/`, and `tests/` currently contain `.gitkeep` placeholders.
- **Not Clinically Validated**: Intended solely for engineering demonstration and architecture prototyping.

## 15. Future Improvements
1. Connect frontend upload modal and observation history to live FastAPI endpoints (`NEXT_PUBLIC_API_URL`).
2. Integrate trained wound segmentation (`models/segmentation/`) and multimodal fusion (`models/fusion/`) models.
3. Add persistent SQLite/PostgreSQL storage in `database/` for longitudinal patient/wound records.
4. Add automated `pytest` backend suite in `tests/` and resolve the ESLint `react/no-unescaped-entities` check in `frontend/app/page.tsx`.
5. Integrate calibrated RGB + thermal + ToF distance edge hardware capture.

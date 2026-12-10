# WoundTrack Edge

> **Research & Engineering Prototype** for standardized RGB wound-image capture, U-Net segmentation review, and longitudinal wound-area tracking.
>
> **Clinical Disclaimer:** WoundTrack Edge is an engineering and research prototype—**not** a clinically validated medical device. It must not be used for autonomous diagnosis, triage, or treatment decisions. Physical `cm²` values are presented only where calibration provenance is verified; otherwise measurements remain in pixels (`px²`).

---

## 1. Overview & Visual Identity

WoundTrack Edge is designed as a **Modern Clinical Field Journal** combining warm paper surfaces (`#F6F2E9`), terracotta accents (`#B85E46`), olive/sage status cues (`#78836B`), editorial serif headings, and a cohesive **Two-Crossing-Bandages** brand mark (`frontend/app/icon.svg`).

The platform supports two clearly separated demo experiences (selectable in the workspace sidebar):
- **Doctor / Reviewer View:** Triage-first dashboard, pseudonymous subject management, 10 mm calibration verification, synchronized `Original / Mask / Overlay` inspection with zoom & split slider, longitudinal `CompareViewer`, scoped model analytics, and printable provenance reports.
- **Patient / User View:** Plain-language wound journal, next follow-up reminder, simplified check-in history, and easy RGB photo upload without exposing raw internal model telemetry.

---

## 2. Implemented Routes (`frontend/app/`)

| Route | Purpose |
| :--- | :--- |
| `/` | Public landing page: editorial hero, 3-step workflow (`Capture → Analyze → Review`), scroll-driven 5-stage healing story, Latest Analysis showcase, verified architecture summary, and research-prototype disclosures. |
| `/dashboard` | Role-adaptive workspace home: **Reviewer Dashboard** (4 summary cards, recent assessments, follow-ups due, observed area trend) or **Patient Wound Journal**. |
| `/patients` | Searchable & filterable pseudonymous subject list (`PT-0104`, etc.), protected-data pattern (no thumbnails in list), wound history drawer, and add-subject dialog. |
| `/assessment` | Two-step capture/upload workflow with immediate `FileReader` image preview, pixel dimensions, `Remove / Replace`, webcam capture with permission-denied fallback, 10 mm marker verification or uncalibrated opt-in, and sequential analysis progress. |
| `/review` | Dominant `ImageCanvas` (`Original`, `Mask`, `Overlay`, `Opacity`, `Split view`, `Zoom / Reset zoom`), measurement facts rail with plain-language explanations, and overlay-review save gate. |
| `/follow-up` | Same-wound visit timeline and lockable side-by-side `CompareViewer` with observed area delta and reviewer flag. |
| `/analytics` | Dataset-scoped model & system evaluation metrics (Lower Limb V3, CO2Wounds subset, SurgWound) with explicit empty state—zero stale hardcoded scores. |
| `/reports` | Audit-friendly printable research summary with calibration provenance and prototype disclaimer. |
| `/settings` | Live FastAPI `/api/health` integration check with timestamp & retry path, model versions, and retention/display preferences. |

---

## 3. Backend API Integration (`backend/main.py`)

The FastAPI backend (`:8000`) is preserved unchanged and exposes:
- `GET /api/health` — Service status check
- `GET /api/observations` — Longitudinal observations
- `POST /api/observations` — Persist observation & compute PAR
- `POST /api/analyze` — Analyze uploaded RGB wound image

When the backend is offline, `frontend/lib/api.ts` switches to an isolated, internally consistent demo-data layer and surfaces an explicit **`DEMO DATA — NOT CONNECTED TO LIVE BACKEND`** banner.

---

## 4. Verified Visual Assets (`frontend/public/assets/`)

All external photographs were downloaded locally from **Wikimedia Commons** with verified open licenses (`CC BY 4.0`, `CC BY-SA 4.0`, `CC BY-SA 3.0`, `Attribution`)—no external hotlinks and no identifiable patient information. See [frontend/public/assets/ASSET_MANIFEST.md](frontend/public/assets/ASSET_MANIFEST.md) and [docs/ASSET_MANIFEST.md](docs/ASSET_MANIFEST.md).

---

## 5. Documentation (`docs/`)

- [docs/REDESIGN_AUDIT.md](docs/REDESIGN_AUDIT.md) — Pre-redesign audit of architecture, backend contracts, and gaps
- [docs/PLANNING_AND_DESIGN_DIRECTION.md](docs/PLANNING_AND_DESIGN_DIRECTION.md) — Initial unslop audit, color system, and page-by-skill plan
- [docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md) — Clinical Field Journal tokens, typography, and Two-Crossing-Bandages mark
- [docs/ASSET_MANIFEST.md](docs/ASSET_MANIFEST.md) — License-verified asset provenance
- [docs/LANDING_PAGE_IMPLEMENTATION.md](docs/LANDING_PAGE_IMPLEMENTATION.md) — Landing page & scroll-driven healing story spec
- [docs/WORKSPACE_IMPLEMENTATION.md](docs/WORKSPACE_IMPLEMENTATION.md) — Collapsible shell, role views, and workspace pages
- [docs/ANIMATION_SPECIFICATION.md](docs/ANIMATION_SPECIFICATION.md) — Scroll story, reduced-motion, and transition rules
- [docs/API_INTEGRATION_NOTES.md](docs/API_INTEGRATION_NOTES.md) — FastAPI endpoints & demo fallback architecture
- [docs/QA_CHECKLIST.md](docs/QA_CHECKLIST.md) & [frontend/UI_TEST_CHECKLIST.md](frontend/UI_TEST_CHECKLIST.md) — Verification checklists
- [docs/IMPLEMENTATION_CHANGELOG.md](docs/IMPLEMENTATION_CHANGELOG.md) — Phased implementation log

---

## 6. Getting Started

### Prerequisites
- **Node.js 20+** and `npm`
- **Python 3.11+** (optional, for the FastAPI backend)

### Run Frontend
```bash
cd frontend
npm install
npm run dev
# Production build:
npm run lint && npx tsc --noEmit && npm run build && npm run start
```
Open **http://localhost:3000**.

### Run Backend (Optional)
```bash
cd backend
python -m venv .venv
# Windows: .venv\Scripts\Activate.ps1
# Linux/macOS: source .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

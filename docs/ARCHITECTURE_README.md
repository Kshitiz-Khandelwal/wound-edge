# Architecture Overview (`ARCHITECTURE_README.md`)

**Status:** `PROPOSED` (Phase 1 Revised — Clearly separating current prototype from proposed target architecture)

---

## 1. Current Baseline vs. Proposed Target

| Layer | Currently Implemented (`VERIFIED` in Phase 0) | Proposed Target (Pending Approval & Implementation) |
| :--- | :--- | :--- |
| **Frontend** | Next.js 16 App Router (`:3000`) with static/demo pages & `RoleProvider` toggle | Authenticated Patient & Reviewer portals, real calendar, honest `ImageCanvas` |
| **Backend** | 45-line FastAPI (`:8000`) with `/api/health` and hardcoded `DEMO` responses | Modular FastAPI routers with Argon2id/JWT auth, RBAC, and validation |
| **Database** | None (`database/.gitkeep` only) | SQLite / PostgreSQL via SQLAlchemy 2.x + Alembic (`15` tables, composite FKs) |
| **Storage** | None (`storage/.gitkeep` only) | Immutable UUID-keyed `storage/raw/` served via authorized API endpoint |
| **ML Inference** | None (`models/.gitkeep` only; frontend draws static SVG) | `ModelRun(execution_status="unavailable")` until real model weights are supplied |

---

## 2. Proposed System Architecture

```mermaid
flowchart LR
    Browser["Next.js 16 Frontend (:3000)\n[Implemented UI Shell]"] -->|HTTPS + JWT / CSRF| API["FastAPI Backend (:8000)\n[Proposed Routers]"]
    API --> Auth["Auth & DB-Backed RBAC\n[Proposed]"]
    Auth --> DB[("SQLite / SQLAlchemy + Alembic\n[Proposed]")]
    API --> Storage[("Immutable Image Storage\nstorage/raw/ [Proposed]")]
    API --> ML["ML Inference Adapter\n[UNAVAILABLE until weights supplied]"]
    API --> Dir["Provider Directory\n[Proposed: OSM / Verified]"]
    API --> Rep["Versioned Report Engine\n[Proposed: Awaiting Template]"]
```

---

## 3. Canonical Observation Submission & Honest ML Flow

```mermaid
sequenceDiagram
    participant P as Patient (Browser)
    participant A as FastAPI (POST /api/observations)
    participant DB as SQLite / PostgreSQL
    participant S as storage/raw/
    participant ML as ML Adapter

    P->>A: Multipart (wound_id, file, capture_timestamp, tz, scheduled_date)
    A->>A: Load active User from DB & verify Wound ownership
    A->>A: Validate size, magic bytes & Pillow decode
    A->>S: Write immutable original ImageAsset (UUID key + SHA-256)
    A->>DB: Insert Observation + ImageAsset (single transaction)
    A->>ML: Check models/ for loaded checkpoint
    alt Current State: No checkpoint loaded
        ML-->>A: execution_status = "unavailable"
        A->>DB: Insert ModelRun(execution_status="unavailable", pixel_area=null)
    else Future Capability (Blocked until model artifacts supplied)
        ML-->>A: mask, bbox, pixel_area, duration
        A->>DB: Insert ModelRun(execution_status="completed")
    end
    A-->>P: 201 Created (Observation saved; honest ModelRun status)
```

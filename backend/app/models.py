"""Relational data models for WoundTrack Edge."""

from __future__ import annotations

import uuid
from datetime import datetime, timezone
from sqlalchemy import Boolean, DateTime, Float, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db import Base


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


def _new_id(prefix: str) -> str:
    return f"{prefix}-{uuid.uuid4().hex[:10].upper()}"


class User(Base):
    __tablename__ = "users"

    id: Mapped[str] = mapped_column(String(32), primary_key=True, default=lambda: _new_id("USR"))
    email: Mapped[str] = mapped_column(String(255), unique=True, nullable=False, index=True)
    display_name: Mapped[str] = mapped_column(String(120), nullable=False, default="Research User")
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    role: Mapped[str] = mapped_column(String(32), nullable=False, default="patient")  # patient | reviewer | admin
    status: Mapped[str] = mapped_column(String(32), nullable=False, default="active")
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)


class RevokedToken(Base):
    __tablename__ = "revoked_tokens"

    jti: Mapped[str] = mapped_column(String(64), primary_key=True)
    revoked_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)


class Patient(Base):
    __tablename__ = "patients"

    id: Mapped[str] = mapped_column(String(32), primary_key=True, default=lambda: _new_id("PT"))
    owner_user_id: Mapped[str | None] = mapped_column(ForeignKey("users.id"), nullable=True, index=True)
    research_subject_id: Mapped[str] = mapped_column(String(64), nullable=False, default=lambda: _new_id("SUBJ"))
    display_name: Mapped[str] = mapped_column(String(120), nullable=False, default="Research Subject")
    pseudonym: Mapped[str] = mapped_column(String(120), nullable=False, default="Research Subject")
    cohort: Mapped[str] = mapped_column(String(120), nullable=False, default="Research Cohort")
    status: Mapped[str] = mapped_column(String(32), nullable=False, default="active")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)

    wounds: Mapped[list[Wound]] = relationship(back_populates="patient", cascade="all, delete-orphan")


class Wound(Base):
    __tablename__ = "wounds"

    id: Mapped[str] = mapped_column(String(32), primary_key=True, default=lambda: _new_id("WD"))
    patient_id: Mapped[str] = mapped_column(ForeignKey("patients.id"), nullable=False, index=True)
    label: Mapped[str] = mapped_column(String(120), nullable=False, default="Wound site")
    site: Mapped[str] = mapped_column(String(160), nullable=False)
    onset_date: Mapped[str | None] = mapped_column(String(32), nullable=True)
    onset_source: Mapped[str] = mapped_column(String(64), nullable=False, default="patient_reported")
    onset_precision: Mapped[str] = mapped_column(String(32), nullable=False, default="day")
    baseline_observation_id: Mapped[str | None] = mapped_column(String(32), nullable=True)
    status: Mapped[str] = mapped_column(String(32), nullable=False, default="active")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)

    patient: Mapped[Patient] = relationship(back_populates="wounds")
    observations: Mapped[list[Observation]] = relationship(back_populates="wound", cascade="all, delete-orphan")


class Observation(Base):
    __tablename__ = "observations"

    id: Mapped[str] = mapped_column(String(32), primary_key=True, default=lambda: _new_id("OBS"))
    patient_id: Mapped[str] = mapped_column(ForeignKey("patients.id"), nullable=False, index=True)
    wound_id: Mapped[str] = mapped_column(ForeignKey("wounds.id"), nullable=False, index=True)
    created_by_user_id: Mapped[str | None] = mapped_column(ForeignKey("users.id"), nullable=True)
    capture_timestamp: Mapped[str] = mapped_column(String(64), nullable=False, default=lambda: _utcnow().isoformat())
    capture_timezone: Mapped[str] = mapped_column(String(64), nullable=False, default="UTC")
    scheduled_date: Mapped[str | None] = mapped_column(String(32), nullable=True)
    is_retrospective: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    source_type: Mapped[str] = mapped_column(String(32), nullable=False, default="patient_upload")
    review_status: Mapped[str] = mapped_column(String(32), nullable=False, default="pending")
    calibration_status: Mapped[str] = mapped_column(String(32), nullable=False, default="uncalibrated")
    calibration_method: Mapped[str] = mapped_column(String(160), nullable=False, default="No reference marker")
    marker_mm: Mapped[float | None] = mapped_column(Float, nullable=True)
    area_cm2: Mapped[float | None] = mapped_column(Float, nullable=True)
    pixel_area: Mapped[int | None] = mapped_column(Integer, nullable=True)
    bounding_box: Mapped[str | None] = mapped_column(String(64), nullable=True)
    par_percent: Mapped[float | None] = mapped_column(Float, nullable=True)
    state: Mapped[str] = mapped_column(String(24), nullable=False, default="WATCH")
    needs_reviewer: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    note: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)

    wound: Mapped[Wound] = relationship(back_populates="observations")
    assets: Mapped[list[ImageAsset]] = relationship(back_populates="observation", cascade="all, delete-orphan")
    model_runs: Mapped[list[ModelRun]] = relationship(back_populates="observation", cascade="all, delete-orphan")
    reviews: Mapped[list[Review]] = relationship(back_populates="observation", cascade="all, delete-orphan")


class ImageAsset(Base):
    __tablename__ = "image_assets"

    id: Mapped[str] = mapped_column(String(32), primary_key=True, default=lambda: _new_id("IMG"))
    observation_id: Mapped[str] = mapped_column(ForeignKey("observations.id"), nullable=False, index=True)
    asset_type: Mapped[str] = mapped_column(String(32), nullable=False)  # original | preprocessed | probability_map | mask | overlay
    storage_key: Mapped[str] = mapped_column(String(255), nullable=False)
    mime_type: Mapped[str] = mapped_column(String(64), nullable=False)
    file_size_bytes: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    width: Mapped[int] = mapped_column(Integer, nullable=False)
    height: Mapped[int] = mapped_column(Integer, nullable=False)
    sha256: Mapped[str] = mapped_column(String(64), nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)

    observation: Mapped[Observation] = relationship(back_populates="assets")


class ModelRun(Base):
    __tablename__ = "model_runs"

    id: Mapped[str] = mapped_column(String(32), primary_key=True, default=lambda: _new_id("RUN"))
    observation_id: Mapped[str] = mapped_column(ForeignKey("observations.id"), nullable=False, index=True)
    status: Mapped[str] = mapped_column(String(24), nullable=False, default="pending")  # pending | running | completed | unavailable | failed
    device: Mapped[str] = mapped_column(String(32), nullable=False, default="cpu")
    classifier_version: Mapped[str | None] = mapped_column(String(120), nullable=True)
    classifier_label: Mapped[str | None] = mapped_column(String(32), nullable=True)
    classifier_confidence: Mapped[float | None] = mapped_column(Float, nullable=True)
    checkpoint_id: Mapped[str | None] = mapped_column(String(128), nullable=True)
    segmenter_version: Mapped[str | None] = mapped_column(String(120), nullable=True)
    input_shape: Mapped[str | None] = mapped_column(String(64), nullable=True)
    output_shape: Mapped[str | None] = mapped_column(String(64), nullable=True)
    pixel_area: Mapped[int | None] = mapped_column(Integer, nullable=True)
    bounding_box: Mapped[str | None] = mapped_column(String(64), nullable=True)
    inference_time_sec: Mapped[float | None] = mapped_column(Float, nullable=True)
    warnings_json: Mapped[str] = mapped_column(Text, nullable=False, default="[]")
    error_message: Mapped[str | None] = mapped_column(Text, nullable=True)
    started_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)
    completed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    observation: Mapped[Observation] = relationship(back_populates="model_runs")


class Review(Base):
    __tablename__ = "reviews"

    id: Mapped[str] = mapped_column(String(32), primary_key=True, default=lambda: _new_id("REV"))
    observation_id: Mapped[str] = mapped_column(ForeignKey("observations.id"), nullable=False, index=True)
    reviewer_id: Mapped[str] = mapped_column(ForeignKey("users.id"), nullable=False)
    status: Mapped[str] = mapped_column(String(32), nullable=False)  # approved | needs_retake | flagged
    notes: Mapped[str] = mapped_column(Text, nullable=False, default="")
    version: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    reviewed_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)

    observation: Mapped[Observation] = relationship(back_populates="reviews")


class AuditLog(Base):
    __tablename__ = "audit_logs"

    id: Mapped[str] = mapped_column(String(32), primary_key=True, default=lambda: _new_id("AUD"))
    user_id: Mapped[str | None] = mapped_column(String(32), nullable=True)
    action: Mapped[str] = mapped_column(String(64), nullable=False)
    resource_type: Mapped[str] = mapped_column(String(64), nullable=False)
    resource_id: Mapped[str] = mapped_column(String(64), nullable=False)
    detail: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)

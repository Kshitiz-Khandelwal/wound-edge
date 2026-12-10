"use client";

import React, { useState } from "react";
import { Lock, Unlock } from "lucide-react";
import type { ObservationRecord } from "@/lib/types";
import {
  formatAreaDelta,
  formatConfidencePercent,
  formatPhysicalArea,
  formatShortDate,
} from "@/lib/format";
import { CalibrationStatus, StatusBadge } from "@/components/ui/primitives";

export function AreaChart({
  observations,
}: {
  observations: ObservationRecord[];
}) {
  const calibratedPoints = observations
    .slice()
    .reverse()
    .filter((o) => o.areaCm2 !== null);

  if (calibratedPoints.length < 2) {
    return (
      <div className="flex h-52 items-center justify-center rounded-[10px] border border-dashed border-[#E6DED5] bg-[#FAF8F5] p-4 text-center text-sm text-[#6E625B]">
        At least two calibrated observations are required to plot physical area
        change over time.
      </div>
    );
  }

  const maxArea = Math.max(...calibratedPoints.map((p) => p.areaCm2 || 0), 12);
  const width = 560;
  const height = 200;
  const padX = 36;
  const padY = 24;
  const usableW = width - padX * 2;
  const usableH = height - padY * 2;

  const coords = calibratedPoints.map((p, i) => {
    const x =
      padX +
      (i / Math.max(1, calibratedPoints.length - 1)) * usableW;
    const y =
      padY + usableH - ((p.areaCm2 || 0) / maxArea) * usableH;
    return { x, y, obs: p };
  });

  const polyline = coords.map((c) => `${c.x},${c.y}`).join(" ");
  const areaPath = `${coords[0].x},${height - padY} ${polyline} ${
    coords[coords.length - 1].x
  },${height - padY}`;

  return (
    <div className="w-full">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-56 w-full"
        role="img"
        aria-label="Observed wound area over time chart"
      >
        <defs>
          <linearGradient id="terracottaFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#B85C43" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#B85C43" stopOpacity="0.01" />
          </linearGradient>
        </defs>

        {[0.25, 0.5, 0.75, 1].map((t) => {
          const y = padY + usableH * (1 - t);
          return (
            <g key={t}>
              <line
                x1={padX}
                x2={width - padX}
                y1={y}
                y2={y}
                stroke="#E6DED5"
                strokeWidth="1"
              />
              <text
                x={4}
                y={y + 4}
                fill="#6E625B"
                fontSize="11"
                className="tabular-nums"
              >
                {(maxArea * t).toFixed(0)}
              </text>
            </g>
          );
        })}

        <polygon points={areaPath} fill="url(#terracottaFill)" />
        <polyline
          points={polyline}
          fill="none"
          stroke="#B85C43"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="chart-line-reveal"
        />

        {coords.map(({ x, y, obs }) => (
          <g key={obs.id}>
            <circle
              cx={x}
              cy={y}
              r="4.5"
              fill="#FFFFFF"
              stroke="#B85C43"
              strokeWidth="2.5"
            />
            <text
              x={x}
              y={height - 4}
              textAnchor="middle"
              fill="#6E625B"
              fontSize="11"
            >
              {formatShortDate(obs.date).slice(0, 6)}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}

export function AssessmentSummary({
  observation,
}: {
  observation: ObservationRecord;
}) {
  const area = formatPhysicalArea(
    observation.areaCm2,
    observation.calibrationStatus
  );

  return (
    <div className="rounded-[12px] border border-[#E6DED5] bg-[#FFFFFF] p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#6E625B]">
            {observation.id} · {observation.patientId} / {observation.woundId}
          </p>
          <p className="mt-0.5 text-base font-bold text-[#241B18]">
            {formatShortDate(observation.date)}
          </p>
        </div>
        <StatusBadge state={observation.state} />
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 rounded-[10px] bg-[#FAF8F5] p-3">
        <div>
          <p className="text-xs text-[#6E625B]">Observed area</p>
          <p className="text-base font-bold text-[#241B18] tabular-nums">
            {area.primary}
          </p>
          <p className="text-xs text-[#6E625B]">{area.qualifier}</p>
        </div>
        <div>
          <p className="text-xs text-[#6E625B]">Segmentation confidence</p>
          <p className="text-base font-bold text-[#241B18] tabular-nums">
            {formatConfidencePercent(observation.confidence)}
          </p>
          <p className="text-xs text-[#6E625B]">Model boundary confidence</p>
        </div>
      </div>

      <div className="mt-3">
        <CalibrationStatus
          status={observation.calibrationStatus}
          method={observation.calibrationMethod}
        />
      </div>
    </div>
  );
}

export function Timeline({
  observations,
  selectedId,
  onSelect,
}: {
  observations: ObservationRecord[];
  selectedId?: string;
  onSelect?: (obs: ObservationRecord) => void;
}) {
  return (
    <ol className="space-y-2.5" aria-label="Observation visit timeline">
      {observations.map((obs) => {
        const area = formatPhysicalArea(obs.areaCm2, obs.calibrationStatus);
        const active = selectedId === obs.id;
        return (
          <li key={obs.id}>
            <button
              type="button"
              onClick={() => onSelect?.(obs)}
              className={`flex w-full items-center justify-between gap-3 rounded-[10px] border p-3.5 text-left transition-ui ${
                active
                  ? "border-[#B85C43] bg-[#F6EAE5]"
                  : "border-[#E6DED5] bg-[#FFFFFF] hover:bg-[#FAF8F5]"
              }`}
            >
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#241B18]">
                  {formatShortDate(obs.date)} ·{" "}
                  <span className="font-normal text-[#6E625B]">{obs.id}</span>
                </p>
                <p className="mt-0.5 text-xs text-[#6E625B] tabular-nums">
                  {area.primary} · {formatAreaDelta(obs.parPercent)}
                </p>
              </div>
              <StatusBadge state={obs.state} />
            </button>
          </li>
        );
      })}
    </ol>
  );
}

export function CompareViewer({
  prior,
  current,
}: {
  prior: ObservationRecord;
  current: ObservationRecord;
}) {
  const [locked, setLocked] = useState(true);
  const [overlayOpacity, setOverlayOpacity] = useState(40);

  const priorArea = formatPhysicalArea(prior.areaCm2, prior.calibrationStatus);
  const currentArea = formatPhysicalArea(
    current.areaCm2,
    current.calibrationStatus
  );

  return (
    <div className="rounded-[12px] border border-[#E6DED5] bg-[#FFFFFF] p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-[#241B18]">
            Side-by-side observation compare
          </h3>
          <p className="text-xs text-[#6E625B]">
            Both source calibration states are shown. Area delta is an observed
            measurement, not a clinical conclusion.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-xs font-medium text-[#6E625B]">
            <span>Synced overlay {overlayOpacity}%</span>
            <input
              type="range"
              min={0}
              max={80}
              value={overlayOpacity}
              onChange={(e) => setOverlayOpacity(Number(e.target.value))}
              aria-label="Synced overlay opacity"
              className="h-2 w-24 accent-[#B85C43]"
            />
          </label>
          <button
            type="button"
            onClick={() => setLocked((v) => !v)}
            aria-pressed={locked}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[10px] border border-[#E6DED5] px-3 text-xs font-semibold text-[#241B18] hover:bg-[#F8F5F0]"
          >
            {locked ? <Lock size={14} /> : <Unlock size={14} />}
            <span>{locked ? "Overlays locked" : "Unlocked"}</span>
          </button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {[
          { label: "Prior observation", obs: prior, area: priorArea, scale: 1 },
          {
            label: "Current observation",
            obs: current,
            area: currentArea,
            scale: 0.78,
          },
        ].map((panel) => (
          <div
            key={panel.obs.id}
            className="rounded-[10px] border border-[#E6DED5] bg-[#FAF8F5] p-3"
          >
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-semibold text-[#241B18]">
                {panel.label} ({formatShortDate(panel.obs.date)})
              </span>
              <span className="text-xs font-semibold text-[#6E625B] tabular-nums">
                {panel.area.primary}
              </span>
            </div>
            <div className="relative aspect-[16/10] overflow-hidden rounded-[8px] border border-[#E6DED5] bg-[#211A16]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={
                  panel.label.startsWith("Prior")
                    ? "/assets/clinical/wound-photography/arm-abrasion-day0.jpg"
                    : "/assets/clinical/wound-photography/arm-abrasion-day2.jpg"
                }
                alt={`${panel.label} clinical wound photograph`}
                className="h-full w-full object-cover"
              />
              <svg
                viewBox="0 0 400 250"
                preserveAspectRatio="none"
                className="pointer-events-none absolute inset-0 h-full w-full"
                aria-hidden="true"
              >
                <g
                  transform={`translate(200,125) scale(${panel.scale}) translate(-200,-125)`}
                >
                  <path
                    d="M140,92 C175,65 238,70 258,104 C274,132 256,174 222,182 C186,192 142,174 132,140 C126,120 130,104 140,92 Z"
                    fill="#B85E46"
                    fillOpacity={(locked ? overlayOpacity : 40) / 100}
                    stroke="#FFFFFF"
                    strokeWidth="2.5"
                  />
                </g>
              </svg>
            </div>
            <p className="mt-2 text-xs text-[#6E625B]">
              {panel.obs.calibrationMethod}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

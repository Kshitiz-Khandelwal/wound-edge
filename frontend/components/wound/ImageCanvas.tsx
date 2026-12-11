"use client";

import React, { useState } from "react";
import {
  AlertCircle,
  Eye,
  Layers,
  RotateCcw,
  SlidersHorizontal,
  ZoomIn,
  ZoomOut,
} from "lucide-react";

export type ImageViewMode = "original" | "outline" | "overlay" | "mask";

/**
 * Honest wound image canvas.
 * Never fabricates static SVG wound contours or bounding boxes.
 * Renders real mask/overlay/contour artifacts when provided by System B,
 * or displays an explicit "Segmentation unavailable" notice while keeping
 * Original image inspection, zoom, and pan functional.
 */
export function ImageCanvas({
  imageSrc = "/assets/clinical/wound-photography/finger-abrasion.jpg",
  alt = "Wound photograph",
  maskSrc = null,
  overlaySrc = null,
  contourPoints = null,
  imageWidth = 640,
  imageHeight = 400,
  modelVersion = null,
  mode: controlledMode,
  onModeChange,
  showCompareToggle = true,
  caption,
}: {
  imageSrc?: string | null;
  alt?: string;
  maskSrc?: string | null;
  overlaySrc?: string | null;
  contourPoints?: Array<[number, number]> | null;
  imageWidth?: number;
  imageHeight?: number;
  modelVersion?: string | null;
  mode?: ImageViewMode;
  onModeChange?: (mode: ImageViewMode) => void;
  showCompareToggle?: boolean;
  caption?: string;
}) {
  const hasRealSegmentation = Boolean(
    maskSrc || overlaySrc || (contourPoints && contourPoints.length > 2)
  );
  const [internalMode, setInternalMode] = useState<ImageViewMode>(
    hasRealSegmentation ? "overlay" : "original"
  );
  const [opacity, setOpacity] = useState(50);
  const [compareSplit, setCompareSplit] = useState(false);
  const [splitPos, setSplitPos] = useState(50);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });

  const mode = controlledMode ?? internalMode;
  const setMode = (next: ImageViewMode) => {
    setInternalMode(next);
    onModeChange?.(next);
  };

  const displaySrc =
    imageSrc || "/assets/clinical/wound-photography/finger-abrasion.jpg";
  const isDemoAsset = displaySrc.startsWith("/assets/");

  const polygonPoints =
    contourPoints && contourPoints.length > 2
      ? contourPoints.map(([x, y]) => `${x},${y}`).join(" ")
      : null;

  return (
    <div className="rounded-[12px] border border-[#DFD5C5] bg-[#FFFFFF] p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2.5">
        <div
          role="tablist"
          aria-label="Image visualization mode"
          className="inline-flex flex-wrap rounded-[10px] border border-[#DFD5C5] bg-[#F6F2E9] p-1"
        >
          {(
            [
              { id: "original", label: "Original", icon: Eye, always: true },
              {
                id: "outline",
                label: "Outline",
                icon: SlidersHorizontal,
                always: false,
              },
              {
                id: "overlay",
                label: "Overlay",
                icon: SlidersHorizontal,
                always: false,
              },
              { id: "mask", label: "Mask", icon: Layers, always: false },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const disabled = !item.always && !hasRealSegmentation;
            const active = mode === item.id && !compareSplit;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                disabled={disabled}
                onClick={() => {
                  setCompareSplit(false);
                  setMode(item.id);
                }}
                title={
                  disabled
                    ? "Segmentation output unavailable for this observation"
                    : item.label
                }
                className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-[8px] px-3 text-xs font-medium transition-ui ${
                  active
                    ? "bg-[#FFFFFF] font-semibold text-[#30241F] shadow-sm"
                    : "text-[#6B5B53] hover:text-[#30241F]"
                } disabled:cursor-not-allowed disabled:opacity-40`}
              >
                <Icon size={14} aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center rounded-[10px] border border-[#DFD5C5] bg-[#FAF7F2] p-0.5">
            <button
              type="button"
              onClick={() =>
                setZoom((z) => Math.max(1, Number((z - 0.25).toFixed(2))))
              }
              aria-label="Zoom out"
              disabled={zoom <= 1}
              className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-[8px] text-[#30241F] hover:bg-[#EFE7DA] disabled:opacity-40"
            >
              <ZoomOut size={15} />
            </button>
            <span className="px-2 text-xs font-semibold text-[#30241F] tabular-nums">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() =>
                setZoom((z) => Math.min(2.5, Number((z + 0.25).toFixed(2))))
              }
              aria-label="Zoom in"
              disabled={zoom >= 2.5}
              className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-[8px] text-[#30241F] hover:bg-[#EFE7DA] disabled:opacity-40"
            >
              <ZoomIn size={15} />
            </button>
            {(zoom > 1 || pan.x !== 0 || pan.y !== 0) && (
              <button
                type="button"
                onClick={() => {
                  setZoom(1);
                  setPan({ x: 0, y: 0 });
                }}
                aria-label="Reset view"
                className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-[8px] text-[#6B5B53] hover:bg-[#EFE7DA] hover:text-[#30241F]"
              >
                <RotateCcw size={14} />
              </button>
            )}
          </div>

          {hasRealSegmentation && mode === "overlay" && !compareSplit && (
            <label className="flex items-center gap-2 text-xs font-medium text-[#6B5B53]">
              <span>Overlay {opacity}%</span>
              <input
                type="range"
                min={15}
                max={85}
                value={opacity}
                onChange={(e) => setOpacity(Number(e.target.value))}
                aria-label="Overlay opacity percentage"
                className="h-2 w-20 accent-[#B85E46]"
              />
            </label>
          )}

          {showCompareToggle && hasRealSegmentation && (
            <button
              type="button"
              onClick={() => setCompareSplit((v) => !v)}
              aria-pressed={compareSplit}
              className={`min-h-[38px] rounded-[10px] border px-3 text-xs font-semibold transition-ui ${
                compareSplit
                  ? "border-[#B85E46] bg-[#F5E6E1] text-[#934632]"
                  : "border-[#DFD5C5] bg-[#FFFFFF] text-[#30241F] hover:bg-[#F6F2E9]"
              }`}
            >
              {compareSplit ? "Exit split" : "Split view"}
            </button>
          )}
        </div>
      </div>

      {!hasRealSegmentation && (
        <div
          role="status"
          className="mb-3 flex items-center gap-2 rounded-[10px] border border-[#F0D5AF] bg-[#FDF3E7] px-3 py-2 text-xs text-[#A66B16]"
        >
          <AlertCircle size={14} className="shrink-0" aria-hidden="true" />
          <span>
            Segmentation mask unavailable — no live model prediction exists for
            this image. Showing original photograph only.
          </span>
        </div>
      )}

      <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[10px] border border-[#DFD5C5] bg-[#211A16]">
        <div
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
          }}
          className="relative h-full w-full origin-center transition-transform duration-180"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={displaySrc}
            alt={alt}
            className={`h-full w-full object-contain transition-opacity duration-180 ${
              mode === "mask" && hasRealSegmentation && !compareSplit
                ? "opacity-0"
                : "opacity-100"
            }`}
          />

          {hasRealSegmentation && maskSrc && mode === "mask" && !compareSplit && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={maskSrc}
              alt="Predicted binary segmentation mask"
              className="absolute inset-0 h-full w-full object-contain"
            />
          )}

          {hasRealSegmentation &&
            overlaySrc &&
            (mode === "overlay" || compareSplit) && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={overlaySrc}
                alt="Aligned segmentation overlay"
                style={{
                  opacity: opacity / 100,
                  clipPath: compareSplit
                    ? `inset(0 ${100 - splitPos}% 0 0)`
                    : undefined,
                }}
                className="pointer-events-none absolute inset-0 h-full w-full object-contain"
              />
            )}

          {hasRealSegmentation &&
            polygonPoints &&
            (mode === "outline" || mode === "overlay" || compareSplit) && (
              <svg
                viewBox={`0 0 ${imageWidth} ${imageHeight}`}
                preserveAspectRatio="xMidYMid meet"
                aria-hidden="true"
                style={{
                  clipPath: compareSplit
                    ? `inset(0 ${100 - splitPos}% 0 0)`
                    : undefined,
                }}
                className="pointer-events-none absolute inset-0 h-full w-full"
              >
                <polygon
                  points={polygonPoints}
                  fill={mode === "overlay" ? "#B85E46" : "none"}
                  fillOpacity={mode === "overlay" ? opacity / 100 : 0}
                  stroke="#FFFFFF"
                  strokeWidth="2.5"
                />
              </svg>
            )}
        </div>

        {compareSplit && hasRealSegmentation && (
          <div
            aria-hidden="true"
            style={{ left: `${splitPos}%` }}
            className="pointer-events-none absolute inset-y-0 w-0.5 bg-white shadow"
          />
        )}

        <span className="absolute left-3 top-3 rounded-full bg-[#30241F]/85 px-2.5 py-1 text-xs font-medium text-[#FFFFFF]">
          {isDemoAsset
            ? "Demonstration sample (CC BY)"
            : modelVersion
            ? `Uploaded RGB · ${modelVersion}`
            : "Uploaded RGB image"}
        </span>
      </div>

      {compareSplit && hasRealSegmentation && (
        <div className="mt-3 flex items-center gap-3">
          <span className="text-xs font-medium text-[#6B5B53]">Overlay</span>
          <input
            type="range"
            min={0}
            max={100}
            value={splitPos}
            onChange={(e) => setSplitPos(Number(e.target.value))}
            aria-label="Split comparison position"
            className="h-2 flex-1 accent-[#B85E46]"
          />
          <span className="text-xs font-medium text-[#6B5B53]">Original</span>
        </div>
      )}

      {caption && <p className="mt-2.5 text-xs text-[#6B5B53]">{caption}</p>}
    </div>
  );
}

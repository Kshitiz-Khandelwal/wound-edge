"use client";

import React, { useState } from "react";
import {
  Eye,
  Layers,
  RotateCcw,
  SlidersHorizontal,
  ZoomIn,
  ZoomOut,
} from "lucide-react";

export type ImageViewMode = "original" | "mask" | "overlay";

/**
 * Dominant, synchronized wound image canvas supporting Original / Mask / Overlay
 * modes, zoom/reset zoom, opacity slider, and split-compare slider.
 * Uses verified local Wikimedia Commons clinical photography by default when
 * no user-uploaded image is supplied, with explicit demonstration labelling.
 */
export function ImageCanvas({
  imageSrc = "/assets/clinical/wound-photography/finger-abrasion.jpg",
  alt = "Clinical demonstration wound photograph with model boundary overlay",
  mode: controlledMode,
  onModeChange,
  showCompareToggle = true,
  caption,
}: {
  imageSrc?: string | null;
  alt?: string;
  mode?: ImageViewMode;
  onModeChange?: (mode: ImageViewMode) => void;
  showCompareToggle?: boolean;
  caption?: string;
}) {
  const [internalMode, setInternalMode] = useState<ImageViewMode>("overlay");
  const [opacity, setOpacity] = useState(45);
  const [compareSplit, setCompareSplit] = useState(false);
  const [splitPos, setSplitPos] = useState(50);
  const [zoom, setZoom] = useState(1);

  const mode = controlledMode ?? internalMode;
  const setMode = (next: ImageViewMode) => {
    setInternalMode(next);
    onModeChange?.(next);
  };

  const displaySrc =
    imageSrc || "/assets/clinical/wound-photography/finger-abrasion.jpg";
  const isCustomUpload = Boolean(
    imageSrc && !imageSrc.startsWith("/assets/")
  );

  return (
    <div className="rounded-[12px] border border-[#DFD5C5] bg-[#FFFFFF] p-4">
      {/* Synchronized mode & zoom controls */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2.5">
        <div
          role="tablist"
          aria-label="Image visualization mode"
          className="inline-flex rounded-[10px] border border-[#DFD5C5] bg-[#F6F2E9] p-1"
        >
          {(
            [
              { id: "original", label: "Original", icon: Eye },
              { id: "mask", label: "Mask", icon: Layers },
              { id: "overlay", label: "Overlay", icon: SlidersHorizontal },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = mode === item.id && !compareSplit;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setCompareSplit(false);
                  setMode(item.id);
                }}
                className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-[8px] px-3 text-sm font-medium transition-ui ${
                  active
                    ? "bg-[#FFFFFF] font-semibold text-[#30241F] shadow-sm"
                    : "text-[#6B5B53] hover:text-[#30241F]"
                }`}
              >
                <Icon size={15} aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Zoom controls */}
          <div className="inline-flex items-center rounded-[10px] border border-[#DFD5C5] bg-[#FAF7F2] p-0.5">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(1, Number((z - 0.25).toFixed(2))))}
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
              onClick={() => setZoom((z) => Math.min(2.5, Number((z + 0.25).toFixed(2))))}
              aria-label="Zoom in"
              disabled={zoom >= 2.5}
              className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-[8px] text-[#30241F] hover:bg-[#EFE7DA] disabled:opacity-40"
            >
              <ZoomIn size={15} />
            </button>
            {zoom > 1 && (
              <button
                type="button"
                onClick={() => setZoom(1)}
                aria-label="Reset zoom"
                className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-[8px] text-[#6B5B53] hover:bg-[#EFE7DA] hover:text-[#30241F]"
              >
                <RotateCcw size={14} />
              </button>
            )}
          </div>

          {mode === "overlay" && !compareSplit && (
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

          {showCompareToggle && (
            <button
              type="button"
              onClick={() => setCompareSplit((v) => !v)}
              aria-pressed={compareSplit}
              className={`min-h-[40px] rounded-[10px] border px-3 text-xs font-semibold transition-ui ${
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

      {/* Dominant Canvas with Aspect-Locked Alignment */}
      <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[10px] border border-[#DFD5C5] bg-[#211A16]">
        <div
          style={{ transform: `scale(${zoom})` }}
          className="relative h-full w-full origin-center transition-transform duration-180"
        >
          {/* Base Layer: Authentic Clinical Photo or User Upload */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={displaySrc}
            alt={alt}
            className={`h-full w-full object-cover transition-opacity duration-180 ${
              mode === "mask" && !compareSplit ? "opacity-0" : "opacity-100"
            }`}
          />

          {/* Binary Mask Layer */}
          <svg
            viewBox="0 0 640 400"
            preserveAspectRatio="none"
            aria-hidden="true"
            className={`pointer-events-none absolute inset-0 h-full w-full transition-opacity duration-180 ${
              mode === "mask" && !compareSplit ? "opacity-100" : "opacity-0"
            }`}
          >
            <rect width="640" height="400" fill="#181311" />
            <path
              d="M250,152 C288,120 362,126 388,168 C412,202 390,252 350,264 C306,276 248,256 234,214 C226,188 232,168 250,152 Z"
              fill="#FFFFFF"
            />
          </svg>

          {/* Aligned Terracotta Segmentation Overlay */}
          <svg
            viewBox="0 0 640 400"
            preserveAspectRatio="none"
            aria-hidden="true"
            style={{
              opacity:
                compareSplit || mode === "overlay" ? opacity / 100 : 0,
              clipPath: compareSplit
                ? `inset(0 ${100 - splitPos}% 0 0)`
                : undefined,
            }}
            className="pointer-events-none absolute inset-0 h-full w-full transition-opacity duration-180"
          >
            <path
              d="M250,152 C288,120 362,126 388,168 C412,202 390,252 350,264 C306,276 248,256 234,214 C226,188 232,168 250,152 Z"
              fill="#B85E46"
              stroke="#FFFFFF"
              strokeWidth="3"
            />
            <rect
              x="226"
              y="126"
              width="180"
              height="148"
              fill="none"
              stroke="#FFFFFF"
              strokeDasharray="6 4"
              strokeWidth="2"
            />
          </svg>
        </div>

        {compareSplit && (
          <div
            aria-hidden="true"
            style={{ left: `${splitPos}%` }}
            className="pointer-events-none absolute inset-y-0 w-0.5 bg-white shadow"
          />
        )}

        <span className="absolute left-3 top-3 rounded-full bg-[#30241F]/85 px-2.5 py-1 text-xs font-medium text-[#FFFFFF]">
          {isCustomUpload
            ? "Uploaded RGB image"
            : "Demonstration clinical photo (CC BY)"}
        </span>
      </div>

      {compareSplit && (
        <div className="mt-3 flex items-center gap-3">
          <span className="text-xs font-medium text-[#6B5B53]">Overlay</span>
          <input
            type="range"
            min={0}
            max={100}
            value={splitPos}
            onChange={(e) => setSplitPos(Number(e.target.value))}
            aria-label="Compare overlay split position"
            className="h-2 flex-1 accent-[#B85E46]"
          />
          <span className="text-xs font-medium text-[#6B5B53]">Original</span>
        </div>
      )}

      {caption && <p className="mt-2.5 text-xs text-[#6B5B53]">{caption}</p>}
    </div>
  );
}

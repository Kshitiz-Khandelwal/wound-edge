"use client";

import React from "react";
import { AlertCircle, RefreshCw } from "lucide-react";

/**
 * Lightweight branded SVG bandage loader.
 * Communicates documentation/care; never implies wound healing.
 * Respects prefers-reduced-motion via Tailwind motion-reduce utilities.
 */
export function BandageLoader({
  label = "Loading workspace data…",
  compact = false,
}: {
  label?: string;
  compact?: boolean;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={`flex items-center gap-3 rounded-[12px] border border-[#DFD5C5] bg-[#FFFFFF] ${
        compact ? "px-3 py-2" : "flex-col justify-center px-6 py-10 text-center"
      }`}
    >
      <svg
        width={compact ? 24 : 40}
        height={compact ? 24 : 40}
        viewBox="0 0 40 40"
        fill="none"
        aria-hidden="true"
        className="shrink-0 motion-safe:animate-[spin_2.8s_linear_infinite]"
      >
        <rect
          x="6"
          y="14"
          width="28"
          height="12"
          rx="6"
          transform="rotate(-35 20 20)"
          fill="#D9A796"
          stroke="#30241F"
          strokeWidth="1.2"
        />
        <rect
          x="6"
          y="14"
          width="28"
          height="12"
          rx="6"
          transform="rotate(35 20 20)"
          fill="#B85E46"
          stroke="#30241F"
          strokeWidth="1.2"
        />
        <rect
          x="15"
          y="15"
          width="10"
          height="10"
          rx="2"
          transform="rotate(35 20 20)"
          fill="#F6F2E9"
        />
      </svg>
      <span className="text-sm font-medium text-[#6B5B53]">{label}</span>
    </div>
  );
}

export function BackendErrorPanel({
  title = "Backend connection issue",
  message,
  onRetry,
  onEnterDemo,
}: {
  title?: string;
  message: string;
  onRetry?: () => void;
  onEnterDemo?: () => void;
}) {
  return (
    <div
      role="alert"
      className="rounded-[12px] border border-[#F6C8C4] bg-[#FEECEB] p-5 text-[#30241F]"
    >
      <div className="flex items-start gap-3">
        <AlertCircle
          size={20}
          className="mt-0.5 shrink-0 text-[#B42318]"
          aria-hidden="true"
        />
        <div className="min-w-0 flex-1 space-y-2">
          <h3 className="text-sm font-bold text-[#B42318]">{title}</h3>
          <p className="text-sm text-[#30241F]">{message}</p>
          <div className="flex flex-wrap gap-2 pt-1">
            {onRetry && (
              <button
                type="button"
                onClick={onRetry}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[10px] bg-[#B85E46] px-3.5 text-xs font-semibold text-white hover:bg-[#934632]"
              >
                <RefreshCw size={14} aria-hidden="true" />
                <span>Retry connection</span>
              </button>
            )}
            {onEnterDemo && (
              <button
                type="button"
                onClick={onEnterDemo}
                className="inline-flex min-h-[40px] items-center rounded-[10px] border border-[#DFD5C5] bg-[#FFFFFF] px-3.5 text-xs font-semibold text-[#30241F] hover:bg-[#EFE7DA]"
              >
                Preview in Demo Mode
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

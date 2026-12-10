"use client";

import React, { useEffect, useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  HelpCircle,
  Info,
  X,
} from "lucide-react";
import type { CalibrationStatusType, MonitoringState } from "@/lib/types";

export function PrototypeBanner({ compact = false }: { compact?: boolean }) {
  return (
    <div
      role="note"
      className={`flex items-center gap-2.5 rounded-[10px] border border-[#E6DED5] bg-[#F2ECE4] px-3.5 text-[#241B18] ${
        compact ? "py-1.5 text-xs" : "py-2.5 text-sm"
      }`}
    >
      <Info size={16} className="shrink-0 text-[#B85C43]" aria-hidden="true" />
      <span>
        <strong className="font-semibold">Research prototype</strong> — not
        clinically validated. Outputs are model estimates for research review
        only, not diagnosis or treatment guidance.
      </span>
    </div>
  );
}

export function StatusBadge({
  state,
  labelOverride,
}: {
  state: MonitoringState | "VERIFIED" | "DEMO" | "OFFLINE";
  labelOverride?: string;
}) {
  const config: Record<
    string,
    { bg: string; text: string; border: string; icon: React.ReactNode; label: string }
  > = {
    NORMAL: {
      bg: "bg-[#EAF4EF]",
      text: "text-[#2F7A61]",
      border: "border-[#C5E2D6]",
      icon: <CheckCircle2 size={13} aria-hidden="true" />,
      label: "Reviewed",
    },
    VERIFIED: {
      bg: "bg-[#EAF4EF]",
      text: "text-[#2F7A61]",
      border: "border-[#C5E2D6]",
      icon: <CheckCircle2 size={13} aria-hidden="true" />,
      label: "Verified",
    },
    WATCH: {
      bg: "bg-[#FDF3E7]",
      text: "text-[#A66B16]",
      border: "border-[#F0D5AF]",
      icon: <AlertTriangle size={13} aria-hidden="true" />,
      label: "Needs review",
    },
    REVIEW: {
      bg: "bg-[#FEECEB]",
      text: "text-[#B42318]",
      border: "border-[#F6C8C4]",
      icon: <AlertCircle size={13} aria-hidden="true" />,
      label: "Attention",
    },
    DEMO: {
      bg: "bg-[#F6EAE5]",
      text: "text-[#8F3F2D]",
      border: "border-[#E6C7BE]",
      icon: <Info size={13} aria-hidden="true" />,
      label: "Demo data",
    },
    OFFLINE: {
      bg: "bg-[#F2ECE4]",
      text: "text-[#6E625B]",
      border: "border-[#E6DED5]",
      icon: <AlertCircle size={13} aria-hidden="true" />,
      label: "Offline",
    },
  };

  const c = config[state] || config.NORMAL;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${c.bg} ${c.text} ${c.border}`}
    >
      {c.icon}
      <span>{labelOverride || c.label}</span>
    </span>
  );
}

export function CalibrationStatus({
  status,
  method,
}: {
  status: CalibrationStatusType;
  method?: string;
}) {
  const map: Record<
    CalibrationStatusType,
    { label: string; badge: "VERIFIED" | "WATCH" | "REVIEW"; detail: string }
  > = {
    verified_marker: {
      label: "Marker calibration verified",
      badge: "VERIFIED",
      detail: method || "10 mm fiducial marker confirmed",
    },
    estimated_marker: {
      label: "Scale detected — confirm marker",
      badge: "WATCH",
      detail: method || "Verify marker size before accepting cm²",
    },
    uncalibrated: {
      label: "Uncalibrated (pixels only)",
      badge: "REVIEW",
      detail: method || "Physical area unavailable without reference marker",
    },
    failed: {
      label: "Calibration failed",
      badge: "REVIEW",
      detail: method || "Retry with marker or continue uncalibrated",
    },
  };
  const info = map[status];

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-[10px] border border-[#E6DED5] bg-[#FAF8F5] px-3 py-2.5">
      <div className="min-w-0">
        <p className="text-sm font-semibold text-[#241B18]">{info.label}</p>
        <p className="text-xs text-[#6E625B]">{info.detail}</p>
      </div>
      <StatusBadge state={info.badge} labelOverride={status === "verified_marker" ? "Calibrated" : status === "uncalibrated" ? "Pixels only" : "Check"} />
    </div>
  );
}

export function MetricCard({
  label,
  value,
  unit,
  delta,
  source,
  lastUpdated,
}: {
  label: string;
  value: string;
  unit?: string;
  delta?: string;
  source?: string;
  lastUpdated?: string;
}) {
  return (
    <div className="rounded-[12px] border border-[#E6DED5] bg-[#FFFFFF] p-5 transition-ui hover:border-[#D3C6B8]">
      <div className="flex items-start justify-between gap-2">
        <p className="text-sm font-medium text-[#6E625B]">{label}</p>
        {delta && (
          <span className="rounded-full bg-[#F2ECE4] px-2 py-0.5 text-xs font-semibold text-[#241B18] tabular-nums">
            {delta}
          </span>
        )}
      </div>
      <div className="mt-2 flex items-baseline gap-1.5">
        <span className="text-2xl font-bold tracking-tight text-[#241B18] tabular-nums">
          {value}
        </span>
        {unit && <span className="text-sm text-[#6E625B]">{unit}</span>}
      </div>
      {(source || lastUpdated) && (
        <p className="mt-3 border-t border-[#F2ECE4] pt-2 text-xs text-[#6E625B]">
          {source ? `${source}` : ""}
          {source && lastUpdated ? " · " : ""}
          {lastUpdated ? `Updated ${lastUpdated}` : ""}
        </p>
      )}
    </div>
  );
}

export function MeasurementFact({
  label,
  value,
  qualifier,
  helpText,
}: {
  label: string;
  value: string;
  qualifier?: string;
  helpText?: string;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className="border-b border-[#E6DED5] py-3 last:border-b-0">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm text-[#6E625B]">{label}</span>
        {helpText && (
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-label={`Explain ${label}`}
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[10px] text-[#6E625B] hover:bg-[#F2ECE4] hover:text-[#241B18]"
          >
            <HelpCircle size={16} aria-hidden="true" />
          </button>
        )}
      </div>
      <p className="text-base font-semibold text-[#241B18] tabular-nums">
        {value}
      </p>
      {qualifier && <p className="mt-0.5 text-xs text-[#6E625B]">{qualifier}</p>}
      {open && helpText && (
        <p className="mt-2 rounded-[10px] bg-[#F8F5F0] p-2.5 text-xs text-[#241B18]">
          {helpText}
        </p>
      )}
    </div>
  );
}

export function Alert({
  variant = "info",
  title,
  children,
  action,
}: {
  variant?: "info" | "warning" | "error" | "success";
  title: string;
  children: React.ReactNode;
  action?: React.ReactNode;
}) {
  const styles = {
    info: "border-[#E6DED5] bg-[#F8F5F0] text-[#241B18]",
    warning: "border-[#F0D5AF] bg-[#FDF3E7] text-[#241B18]",
    error: "border-[#F6C8C4] bg-[#FEECEB] text-[#241B18]",
    success: "border-[#C5E2D6] bg-[#EAF4EF] text-[#241B18]",
  };
  const icons = {
    info: <Info size={18} className="text-[#B85C43]" aria-hidden="true" />,
    warning: <AlertTriangle size={18} className="text-[#A66B16]" aria-hidden="true" />,
    error: <AlertCircle size={18} className="text-[#B42318]" aria-hidden="true" />,
    success: <CheckCircle2 size={18} className="text-[#2F7A61]" aria-hidden="true" />,
  };

  return (
    <div
      role="alert"
      className={`flex flex-col gap-3 rounded-[12px] border p-4 sm:flex-row sm:items-center sm:justify-between ${styles[variant]}`}
    >
      <div className="flex items-start gap-3">
        <div className="mt-0.5 shrink-0">{icons[variant]}</div>
        <div>
          <p className="text-sm font-semibold">{title}</p>
          <div className="mt-0.5 text-sm text-[#6E625B]">{children}</div>
        </div>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-[12px] border border-dashed border-[#D8CEC3] bg-[#FFFFFF] px-6 py-12 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-[10px] bg-[#F2ECE4] text-[#6E625B]">
        {icon}
      </div>
      <h3 className="mt-4 text-base font-semibold text-[#241B18]">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm text-[#6E625B]">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Skeleton({ className = "h-6 w-full" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse rounded-[10px] bg-[#EAE2D9] ${className}`}
    />
  );
}

export function Stepper({
  steps,
  currentStep,
}: {
  steps: { id: string; title: string; subtitle?: string }[];
  currentStep: number;
}) {
  return (
    <ol className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4" aria-label="Workflow steps">
      {steps.map((step, index) => {
        const isDone = index < currentStep;
        const isActive = index === currentStep;
        return (
          <li
            key={step.id}
            aria-current={isActive ? "step" : undefined}
            className={`flex flex-1 items-center gap-3 rounded-[10px] border px-3.5 py-2.5 ${
              isActive
                ? "border-[#B85C43] bg-[#FFFFFF]"
                : isDone
                ? "border-[#C5E2D6] bg-[#EAF4EF]"
                : "border-[#E6DED5] bg-[#F8F5F0]"
            }`}
          >
            <span
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold tabular-nums ${
                isActive
                  ? "bg-[#B85C43] text-white"
                  : isDone
                  ? "bg-[#2F7A61] text-white"
                  : "bg-[#E6DED5] text-[#6E625B]"
              }`}
            >
              {isDone ? "✓" : index + 1}
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-[#241B18]">
                {step.title}
              </p>
              {step.subtitle && (
                <p className="truncate text-xs text-[#6E625B]">{step.subtitle}</p>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export function Dialog({
  open,
  onClose,
  title,
  description,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#241B18]/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dialog-title"
    >
      <div className="w-full max-w-lg rounded-[12px] border border-[#E6DED5] bg-[#FFFFFF] p-6 shadow-[0_8px_24px_rgba(36,27,24,0.16)]">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="dialog-title" className="text-lg font-bold text-[#241B18]">
              {title}
            </h2>
            {description && (
              <p className="mt-1 text-sm text-[#6E625B]">{description}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[10px] text-[#6E625B] hover:bg-[#F2ECE4] hover:text-[#241B18]"
          >
            <X size={18} />
          </button>
        </div>
        <div className="mt-4">{children}</div>
      </div>
    </div>
  );
}

export function Toast({
  message,
  onDismiss,
}: {
  message: string | null;
  onDismiss: () => void;
}) {
  if (!message) return null;
  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 right-4 z-50 flex items-center gap-3 rounded-[10px] border border-[#E6DED5] bg-[#241B18] px-4 py-3 text-sm text-[#FFFFFF] shadow-[0_8px_24px_rgba(36,27,24,0.2)] md:bottom-6"
    >
      <span>{message}</span>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss notification"
        className="inline-flex min-h-[32px] min-w-[32px] items-center justify-center rounded text-[#E6DED5] hover:text-white"
      >
        <X size={15} />
      </button>
    </div>
  );
}

export interface ColumnDef<T> {
  key: string;
  header: string;
  align?: "left" | "right";
  render: (row: T) => React.ReactNode;
}

export function DataTable<T>({
  columns,
  rows,
  keyExtractor,
  onRowClick,
  emptyState,
}: {
  columns: ColumnDef<T>[];
  rows: T[];
  keyExtractor: (row: T) => string;
  onRowClick?: (row: T) => void;
  emptyState?: React.ReactNode;
}) {
  if (rows.length === 0 && emptyState) {
    return <>{emptyState}</>;
  }

  return (
    <div className="overflow-x-auto rounded-[12px] border border-[#E6DED5] bg-[#FFFFFF]">
      <table className="w-full border-collapse text-left text-sm">
        <thead>
          <tr className="border-b border-[#E6DED5] bg-[#FAF8F5]">
            {columns.map((col) => (
              <th
                key={col.key}
                scope="col"
                className={`px-4 py-3 text-xs font-semibold uppercase tracking-wider text-[#6E625B] ${
                  col.align === "right" ? "text-right" : "text-left"
                }`}
              >
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-[#F2ECE4]">
          {rows.map((row) => (
            <tr
              key={keyExtractor(row)}
              onClick={onRowClick ? () => onRowClick(row) : undefined}
              tabIndex={onRowClick ? 0 : undefined}
              onKeyDown={
                onRowClick
                  ? (e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        onRowClick(row);
                      }
                    }
                  : undefined
              }
              className={`transition-ui ${
                onRowClick
                  ? "cursor-pointer hover:bg-[#FAF8F5] focus-visible:bg-[#FAF8F5]"
                  : ""
              }`}
            >
              {columns.map((col) => (
                <td
                  key={col.key}
                  className={`px-4 py-3.5 text-[#241B18] ${
                    col.align === "right" ? "text-right tabular-nums" : ""
                  }`}
                >
                  {col.render(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

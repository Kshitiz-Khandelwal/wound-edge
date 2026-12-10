import type { CalibrationStatusType } from "./types";

/**
 * Formats model confidence as a percentage with an explicit label.
 * Never outputs raw "Wound Score 0.96".
 */
export function formatConfidencePercent(confidence: number): string {
  const pct = Math.round(Math.max(0, Math.min(1, confidence)) * 100);
  return `${pct}%`;
}

/**
 * Formats physical area ONLY when calibration provenance exists.
 * Otherwise returns "Physical area unavailable".
 */
export function formatPhysicalArea(
  areaCm2: number | null,
  calibration: CalibrationStatusType
): { primary: string; qualifier: string; available: boolean } {
  if (
    areaCm2 === null ||
    calibration === "uncalibrated" ||
    calibration === "failed"
  ) {
    return {
      primary: "Physical area unavailable",
      qualifier: "Uncalibrated — pixel measurements only",
      available: false,
    };
  }
  const qualifier =
    calibration === "verified_marker"
      ? "estimated (marker calibration verified)"
      : "estimated (reference marker detected)";
  return {
    primary: `${areaCm2.toFixed(2)} cm²`,
    qualifier,
    available: true,
  };
}

export function formatPixelArea(px: number): string {
  return `${px.toLocaleString("en-US")} px²`;
}

export function formatAreaDelta(deltaPercent: number | null): string {
  if (deltaPercent === null) return "Baseline visit";
  const sign = deltaPercent > 0 ? "+" : "";
  return `${sign}${deltaPercent.toFixed(1)}%`;
}

export function formatShortDate(isoDate: string): string {
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return isoDate;
  return d.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

"use client";

import React, { useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import {
  Alert,
  PrototypeBanner,
  StatusBadge,
  Toast,
} from "@/components/ui/primitives";
import { fetchHealth } from "@/lib/api";
import type { HealthStatus } from "@/lib/types";

export default function SettingsPage() {
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [checking, setChecking] = useState(true);
  const [retentionDays, setRetentionDays] = useState("90");
  const [showOverlayByDefault, setShowOverlayByDefault] = useState(true);
  const [toast, setToast] = useState<string | null>(null);

  const checkBackend = async () => {
    setChecking(true);
    const res = await fetchHealth();
    setHealth(res);
    setChecking(false);
  };

  useEffect(() => {
    let active = true;
    fetchHealth().then((res) => {
      if (!active) return;
      setHealth(res);
      setChecking(false);
    });
    return () => {
      active = false;
    };
  }, []);

  return (
    <AppShell
      title="Settings"
      context="Model version, integration status, data handling, and display preferences"
      action={
        <button
          type="button"
          onClick={() => setToast("Display & retention preferences saved")}
          className="min-h-[44px] rounded-[10px] bg-[#B85C43] px-4 text-sm font-semibold text-white hover:bg-[#8F3F2D]"
        >
          Save settings
        </button>
      }
    >
      <div className="space-y-6 max-w-4xl">
        <PrototypeBanner compact />

        {/* Integration Status */}
        <section className="rounded-[12px] border border-[#E6DED5] bg-[#FFFFFF] p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-[#241B18]">
                Backend &amp; model integration status
              </h2>
              <p className="text-xs text-[#6E625B]">
                {health
                  ? `Last checked ${new Date(
                      health.checkedAt
                    ).toLocaleTimeString()} ${
                      health.latencyMs !== null
                        ? `(${health.latencyMs} ms)`
                        : ""
                    }`
                  : "Checking API connectivity..."}
              </p>
            </div>
            <div className="flex items-center gap-2">
              {health && (
                <StatusBadge
                  state={health.status === "ok" ? "VERIFIED" : "OFFLINE"}
                  labelOverride={
                    health.status === "ok" ? "API connected" : "API offline"
                  }
                />
              )}
              <button
                type="button"
                onClick={checkBackend}
                disabled={checking}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[10px] border border-[#E6DED5] px-3 text-xs font-semibold text-[#241B18] hover:bg-[#F8F5F0]"
              >
                <RefreshCw
                  size={14}
                  className={checking ? "animate-spin" : ""}
                />
                <span>Retry</span>
              </button>
            </div>
          </div>

          {health?.status === "offline" && (
            <div className="mt-4">
              <Alert variant="warning" title="FastAPI backend not reachable">
                Start the backend service on port 8000 (or configure{" "}
                <code>NEXT_PUBLIC_API_URL</code>) to switch from demo fallback to
                live inference.
              </Alert>
            </div>
          )}

          <dl className="mt-4 grid gap-3 border-t border-[#E6DED5] pt-4 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs text-[#6E625B]">Active segmentation model</dt>
              <dd className="font-semibold text-[#241B18]">
                U-Net-Binary v0.9-proto
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#6E625B]">Active classifier</dt>
              <dd className="font-semibold text-[#241B18]">
                ResNet-18 (Wound vs Healthy, Lower Limb V3)
              </dd>
            </div>
          </dl>
        </section>

        {/* Data Handling & Roles */}
        <section className="rounded-[12px] border border-[#E6DED5] bg-[#FFFFFF] p-5 space-y-4">
          <h2 className="text-base font-bold text-[#241B18]">
            Data handling &amp; display preferences
          </h2>

          <label className="block text-sm font-semibold text-[#241B18]">
            Local research record retention (days)
            <select
              value={retentionDays}
              onChange={(e) => setRetentionDays(e.target.value)}
              className="mt-1.5 min-h-[44px] w-full max-w-xs rounded-[10px] border border-[#E6DED5] bg-[#FFFFFF] px-3 text-sm"
            >
              <option value="30">30 days</option>
              <option value="90">90 days (recommended)</option>
              <option value="365">365 days</option>
            </select>
          </label>

          <label className="flex min-h-[44px] cursor-pointer items-center gap-3 text-sm text-[#241B18]">
            <input
              type="checkbox"
              checked={showOverlayByDefault}
              onChange={(e) => setShowOverlayByDefault(e.target.checked)}
              className="h-4 w-4 accent-[#B85C43]"
            />
            <span>Open Result Review in Overlay mode by default</span>
          </label>
        </section>
      </div>

      <Toast message={toast} onDismiss={() => setToast(null)} />
    </AppShell>
  );
}

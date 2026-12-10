"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Plus, Search, ShieldCheck, Users } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import {
  CalibrationStatus,
  DataTable,
  Dialog,
  EmptyState,
  PrototypeBanner,
  StatusBadge,
  Toast,
} from "@/components/ui/primitives";
import { DEMO_PATIENTS } from "@/lib/api";
import { formatShortDate } from "@/lib/format";
import type { MonitoringState, PatientRecord } from "@/lib/types";

export default function PatientsPage() {
  const [patients, setPatients] = useState<PatientRecord[]>(DEMO_PATIENTS);
  const [query, setQuery] = useState("");
  const [filterState, setFilterState] = useState<"ALL" | MonitoringState>("ALL");
  const [selected, setSelected] = useState<PatientRecord | null>(
    DEMO_PATIENTS[0]
  );
  const [dialogOpen, setDialogOpen] = useState(false);
  const [newId, setNewId] = useState("");
  const [newSite, setNewSite] = useState("");
  const [toast, setToast] = useState<string | null>(null);

  const filtered = useMemo(() => {
    return patients.filter((p) => {
      const matchesQuery =
        p.id.toLowerCase().includes(query.toLowerCase()) ||
        p.cohort.toLowerCase().includes(query.toLowerCase()) ||
        p.wounds.some((w) =>
          w.site.toLowerCase().includes(query.toLowerCase())
        );
      const matchesState = filterState === "ALL" || p.status === filterState;
      return matchesQuery && matchesState;
    });
  }, [patients, query, filterState]);

  const handleAddPatient = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newId.trim() || !newSite.trim()) return;
    const created: PatientRecord = {
      id: newId.trim().toUpperCase(),
      alias: `Research Subject ${newId.trim().replace(/[^0-9]/g, "") || "NEW"}`,
      cohort: "Lower Limb Longitudinal Study",
      activeWounds: 1,
      lastVisit: "2026-09-29",
      nextFollowUp: "2026-10-07",
      status: "NORMAL",
      wounds: [
        {
          woundId: "WD-01",
          site: newSite.trim(),
          baselineDate: "2026-09-29",
          latestDate: "2026-09-29",
          latestAreaCm2: null,
          calibrationStatus: "uncalibrated",
          observationCount: 0,
        },
      ],
    };
    setPatients((prev) => [created, ...prev]);
    setSelected(created);
    setNewId("");
    setNewSite("");
    setDialogOpen(false);
    setToast(`Added pseudonymous record ${created.id}`);
  };

  return (
    <AppShell
      title="Patients"
      context="Pseudonymous research subjects · Protected-data mode (thumbnails hidden in lists)"
      action={
        <button
          type="button"
          onClick={() => setDialogOpen(true)}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-[10px] bg-[#B85C43] px-4 text-sm font-semibold text-white transition-ui hover:bg-[#8F3F2D]"
        >
          <Plus size={16} aria-hidden="true" />
          <span>Add patient</span>
        </button>
      }
    >
      <div className="space-y-6">
        <PrototypeBanner compact />

        {/* Search & Filter */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 max-w-md">
            <Search
              size={16}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#6E625B]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by subject ID, cohort, or wound site"
              aria-label="Search patients"
              className="min-h-[44px] w-full rounded-[10px] border border-[#E6DED5] bg-[#FFFFFF] pl-10 pr-4 text-sm text-[#241B18] placeholder:text-[#6E625B]"
            />
          </div>

          <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by status">
            {(["ALL", "WATCH", "REVIEW", "NORMAL"] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setFilterState(st)}
                aria-pressed={filterState === st}
                className={`min-h-[44px] rounded-[10px] border px-3.5 text-xs font-semibold transition-ui ${
                  filterState === st
                    ? "border-[#B85C43] bg-[#F6EAE5] text-[#8F3F2D]"
                    : "border-[#E6DED5] bg-[#FFFFFF] text-[#6E625B] hover:text-[#241B18]"
                }`}
              >
                {st === "ALL" ? "All subjects" : st}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <DataTable
              rows={filtered}
              keyExtractor={(r) => r.id}
              onRowClick={(r) => setSelected(r)}
              emptyState={
                <EmptyState
                  icon={<Users size={22} />}
                  title="No matching subjects"
                  description="Adjust your search query or status filter, or add a new pseudonymous subject."
                />
              }
              columns={[
                {
                  key: "id",
                  header: "Subject ID",
                  render: (r) => (
                    <div>
                      <p className="font-semibold tabular-nums">{r.id}</p>
                      <p className="text-xs text-[#6E625B]">{r.cohort}</p>
                    </div>
                  ),
                },
                {
                  key: "visit",
                  header: "Last visit",
                  render: (r) => (
                    <span className="tabular-nums">
                      {formatShortDate(r.lastVisit)}
                    </span>
                  ),
                },
                {
                  key: "wounds",
                  header: "Wounds",
                  align: "right",
                  render: (r) => r.activeWounds,
                },
                {
                  key: "status",
                  header: "Status",
                  render: (r) => <StatusBadge state={r.status} />,
                },
              ]}
            />
          </div>

          {/* Patient Summary Drawer / Panel */}
          <aside className="rounded-[12px] border border-[#E6DED5] bg-[#FFFFFF] p-5 lg:col-span-5">
            {selected ? (
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#6E625B]">
                      Subject profile
                    </p>
                    <h2 className="mt-1 text-lg font-bold text-[#241B18] tabular-nums">
                      {selected.id}
                    </h2>
                    <p className="text-sm text-[#6E625B]">{selected.cohort}</p>
                  </div>
                  <StatusBadge state={selected.status} />
                </div>

                <div className="mt-4 flex items-center gap-2 rounded-[10px] border border-[#E6DED5] bg-[#FAF8F5] px-3 py-2 text-xs text-[#6E625B]">
                  <ShieldCheck size={15} className="shrink-0 text-[#2F7A61]" />
                  <span>
                    Protected-data mode: wound imagery is only shown inside
                    authorized assessment &amp; review views.
                  </span>
                </div>

                <h3 className="mt-5 text-sm font-bold text-[#241B18]">
                  Tracked wounds ({selected.wounds.length})
                </h3>
                <div className="mt-3 space-y-3">
                  {selected.wounds.map((w) => (
                    <div
                      key={w.woundId}
                      className="rounded-[10px] border border-[#E6DED5] bg-[#FAF8F5] p-3.5"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-semibold text-[#241B18] tabular-nums">
                          {w.woundId} · {w.site}
                        </span>
                        <span className="text-xs text-[#6E625B] tabular-nums">
                          {w.observationCount} visits
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-[#6E625B] tabular-nums">
                        Baseline {formatShortDate(w.baselineDate)} · Latest{" "}
                        {w.latestAreaCm2 !== null
                          ? `${w.latestAreaCm2.toFixed(2)} cm²`
                          : "Physical area unavailable"}
                      </p>
                      <div className="mt-2.5">
                        <CalibrationStatus status={w.calibrationStatus} />
                      </div>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <Link
                          href="/assessment"
                          className="inline-flex min-h-[44px] items-center rounded-[10px] bg-[#B85C43] px-3.5 text-xs font-semibold text-white hover:bg-[#8F3F2D]"
                        >
                          New assessment
                        </Link>
                        <Link
                          href="/follow-up"
                          className="inline-flex min-h-[44px] items-center rounded-[10px] border border-[#E6DED5] bg-[#FFFFFF] px-3.5 text-xs font-semibold text-[#241B18] hover:bg-[#F2ECE4]"
                        >
                          View timeline
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <EmptyState
                icon={<Users size={22} />}
                title="Select a subject"
                description="Choose a pseudonymous subject from the table to inspect wound history."
              />
            )}
          </aside>
        </div>
      </div>

      <Dialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        title="Add pseudonymous research subject"
        description="Do not enter real names or personally identifiable information."
      >
        <form onSubmit={handleAddPatient} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-[#241B18]">
              Subject ID
              <input
                type="text"
                required
                placeholder="e.g. PT-0109"
                value={newId}
                onChange={(e) => setNewId(e.target.value)}
                className="mt-1.5 min-h-[44px] w-full rounded-[10px] border border-[#E6DED5] px-3 text-sm"
              />
            </label>
          </div>
          <div>
            <label className="block text-sm font-semibold text-[#241B18]">
              Anatomical wound site
              <input
                type="text"
                required
                placeholder="e.g. Right lateral malleolus"
                value={newSite}
                onChange={(e) => setNewSite(e.target.value)}
                className="mt-1.5 min-h-[44px] w-full rounded-[10px] border border-[#E6DED5] px-3 text-sm"
              />
            </label>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setDialogOpen(false)}
              className="min-h-[44px] rounded-[10px] border border-[#E6DED5] px-4 text-sm font-semibold text-[#6E625B]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="min-h-[44px] rounded-[10px] bg-[#B85C43] px-4 text-sm font-semibold text-white hover:bg-[#8F3F2D]"
            >
              Create record
            </button>
          </div>
        </form>
      </Dialog>

      <Toast message={toast} onDismiss={() => setToast(null)} />
    </AppShell>
  );
}

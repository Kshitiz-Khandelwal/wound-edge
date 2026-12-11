"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { KeyRound, Plus, Search, Users } from "lucide-react";
import {
  BackendErrorPanel,
  BandageLoader,
} from "@/components/feedback/BandageLoader";
import { AppShell } from "@/components/layout/AppShell";
import {
  Dialog,
  EmptyState,
  PrototypeBanner,
  StatusBadge,
  Toast,
} from "@/components/ui/primitives";
import {
  ApiError,
  createPatient,
  createPatientInvitation,
  fetchPatients,
} from "@/lib/api";
import { isReviewerRole, useAuth } from "@/lib/auth-context";
import { DEMO_PATIENTS } from "@/lib/demo-fixtures";
import { formatShortDate } from "@/lib/format";
import type { PatientSummary } from "@/lib/types";

export default function PatientsPage() {
  const { user, isDemoMode } = useAuth();
  const [patients, setPatients] = useState<PatientSummary[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<PatientSummary | null>(null);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [displayName, setDisplayName] = useState("");
  const [consent, setConsent] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [inviteToken, setInviteToken] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const loadPatients = useCallback(async () => {
    if (!user || !isReviewerRole(user.role)) return;
    if (isDemoMode) {
      setPatients(DEMO_PATIENTS);
      setSelected(DEMO_PATIENTS[0] ?? null);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetchPatients({ limit: 50 });
      setPatients(res.items);
      setSelected(res.items[0] ?? null);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Unable to load patient directory."
      );
    } finally {
      setLoading(false);
    }
  }, [user, isDemoMode]);

  useEffect(() => {
    void loadPatients();
  }, [loadPatients]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return patients;
    return patients.filter(
      (p) =>
        p.display_name.toLowerCase().includes(q) ||
        (p.research_subject_id?.toLowerCase().includes(q) ?? false)
    );
  }, [patients, query]);

  const handleEnroll = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim()) return;
    setSubmitting(true);
    try {
      if (isDemoMode) {
        const created: PatientSummary = {
          id: `demo-pt-${Date.now()}`,
          user_id: null,
          research_subject_id: `DEMO-SUBJ-${Math.floor(1000 + Math.random() * 9000)}`,
          display_name: displayName.trim(),
          status: "active",
          created_at: new Date().toISOString(),
          wound_count: 0,
          pending_review_count: 0,
        };
        setPatients((prev) => [created, ...prev]);
        setSelected(created);
      } else {
        const created = await createPatient({
          display_name: displayName.trim(),
          consent_acknowledged: consent,
          consent_version: "v1.0",
        });
        setPatients((prev) => [created, ...prev]);
        setSelected(created);
      }
      setDisplayName("");
      setDialogOpen(false);
      setToast("Patient enrolled with backend-generated identifier.");
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Failed to enroll patient."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleGenerateInvite = async (patientId: string) => {
    if (isDemoMode) {
      setInviteToken("DEMO-INVITE-TOKEN-PREVIEW-ONLY");
      return;
    }
    try {
      const res = await createPatientInvitation(patientId, 72);
      setInviteToken(res.invite_token);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Failed to issue invitation."
      );
    }
  };

  if (!user || !isReviewerRole(user.role)) {
    return (
      <AppShell title="Patients" context="Reviewer access required">
        <div className="rounded-[12px] border border-[#DFD5C5] bg-[#FFFFFF] p-6 text-sm text-[#6B5B53]">
          This directory is restricted to authenticated reviewers.{" "}
          <Link href="/login" className="font-semibold text-[#934632] underline">
            Sign in as reviewer
          </Link>
          .
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell
      title="Patients"
      context="Reviewer directory · Backend-generated pseudonymous identifiers"
      action={
        <button
          type="button"
          onClick={() => setDialogOpen(true)}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-[10px] bg-[#B85E46] px-4 text-sm font-semibold text-white hover:bg-[#934632]"
        >
          <Plus size={16} aria-hidden="true" />
          <span>Enroll patient</span>
        </button>
      }
    >
      <div className="space-y-6">
        <PrototypeBanner compact />
        {error && (
          <BackendErrorPanel
            message={error}
            onRetry={() => void loadPatients()}
          />
        )}
        {loading && <BandageLoader label="Loading patient directory…" />}

        <div className="relative max-w-md">
          <Search
            size={16}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#6B5B53]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by display name or research ID"
            aria-label="Search patients"
            className="min-h-[44px] w-full rounded-[10px] border border-[#DFD5C5] bg-[#FFFFFF] pl-10 pr-4 text-sm"
          />
        </div>

        {!loading && filtered.length === 0 ? (
          <EmptyState
            icon={<Users size={20} />}
            title="No patients found"
            description="Enroll a patient record or adjust your search query."
          />
        ) : (
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="space-y-2 lg:col-span-7">
              {filtered.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setSelected(p);
                    setInviteToken(null);
                  }}
                  className={`w-full rounded-[12px] border p-4 text-left transition-ui ${
                    selected?.id === p.id
                      ? "border-[#B85E46] bg-[#FAF7F2]"
                      : "border-[#DFD5C5] bg-[#FFFFFF] hover:bg-[#FAF7F2]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold text-[#30241F]">
                        {p.display_name}
                      </p>
                      <p className="text-xs text-[#6B5B53] tabular-nums">
                        {p.research_subject_id || "Subject ID assigned"} ·
                        Enrolled {formatShortDate(p.created_at)}
                      </p>
                    </div>
                    <StatusBadge
                      state={p.user_id ? "VERIFIED" : "WATCH"}
                      labelOverride={p.user_id ? "Account linked" : "Unlinked"}
                    />
                  </div>
                </button>
              ))}
            </div>

            {selected && (
              <div className="rounded-[12px] border border-[#DFD5C5] bg-[#FFFFFF] p-5 space-y-4 lg:col-span-5">
                <div>
                  <h2 className="font-editorial text-lg font-bold text-[#30241F]">
                    {selected.display_name}
                  </h2>
                  <p className="text-xs text-[#6B5B53] tabular-nums">
                    Research ID: {selected.research_subject_id || "—"}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="rounded-[10px] border border-[#EFE7DA] bg-[#FAF7F2] p-3">
                    <p className="text-[#6B5B53]">Wounds</p>
                    <p className="mt-1 text-base font-bold text-[#30241F] tabular-nums">
                      {selected.wound_count ?? selected.wounds?.length ?? 0}
                    </p>
                  </div>
                  <div className="rounded-[10px] border border-[#EFE7DA] bg-[#FAF7F2] p-3">
                    <p className="text-[#6B5B53]">Pending reviews</p>
                    <p className="mt-1 text-base font-bold text-[#30241F] tabular-nums">
                      {selected.pending_review_count ?? 0}
                    </p>
                  </div>
                </div>

                {!selected.user_id && (
                  <div className="rounded-[10px] border border-[#DFD5C5] bg-[#FAF7F2] p-3 space-y-2">
                    <p className="text-xs font-semibold text-[#30241F]">
                      Patient account linking
                    </p>
                    <p className="text-xs text-[#6B5B53]">
                      Issue a one-time invitation token so this patient can link
                      their login at <code>/accept-invite</code>.
                    </p>
                    <button
                      type="button"
                      onClick={() => void handleGenerateInvite(selected.id)}
                      className="inline-flex min-h-[36px] items-center gap-1.5 rounded-[8px] bg-[#B85E46] px-3 text-xs font-semibold text-white"
                    >
                      <KeyRound size={13} />
                      <span>Generate one-time invite</span>
                    </button>
                    {inviteToken && (
                      <p className="break-all rounded bg-[#FFFFFF] p-2 font-mono text-[11px] text-[#30241F] border border-[#DFD5C5]">
                        {inviteToken}
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      <Dialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        title="Enroll patient record"
      >
        <form onSubmit={handleEnroll} className="space-y-4">
          <p className="text-xs text-[#6B5B53]">
            Patient UUID and pseudonymous Research Subject ID are generated
            automatically by the backend.
          </p>
          <label className="block text-sm font-semibold text-[#30241F]">
            Display name
            <input
              type="text"
              required
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="mt-1.5 min-h-[44px] w-full rounded-[10px] border border-[#DFD5C5] px-3 text-sm font-normal"
            />
          </label>
          <label className="flex items-center gap-2 text-xs">
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
              className="h-4 w-4 accent-[#B85E46]"
            />
            <span>Consent v1.0 documented</span>
          </label>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setDialogOpen(false)}
              className="min-h-[40px] rounded-[10px] border border-[#DFD5C5] px-4 text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="min-h-[40px] rounded-[10px] bg-[#B85E46] px-4 text-xs font-semibold text-white"
            >
              {submitting ? "Enrolling…" : "Enroll patient"}
            </button>
          </div>
        </form>
      </Dialog>

      {toast && <Toast message={toast} onDismiss={() => setToast(null)} />}
    </AppShell>
  );
}

"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2, KeyRound } from "lucide-react";
import { BandageMark } from "@/components/layout/AppShell";
import { PrototypeBanner } from "@/components/ui/primitives";
import { ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";

export default function AcceptInvitePage() {
  const router = useRouter();
  const { redeemInvite } = useAuth();
  const [inviteToken, setInviteToken] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [consent, setConsent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setStatusMessage(null);
    if (password.length < 12) {
      setError("Password must be at least 12 characters.");
      return;
    }
    if (!consent) {
      setError("Please acknowledge the research prototype consent notice.");
      return;
    }
    setSubmitting(true);
    try {
      await redeemInvite({
        invite_token: inviteToken.trim(),
        email: email.trim(),
        password,
        consent_acknowledged: consent,
      });
      setStatusMessage("Invitation accepted. Account linked successfully.");
      setTimeout(() => router.push("/dashboard"), 400);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError("Unable to verify invitation token.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col justify-center bg-[#F6F2E9] px-4 py-10 text-[#30241F]">
      <div className="mx-auto w-full max-w-md space-y-6">
        <Link href="/" className="inline-flex items-center gap-2.5">
          <BandageMark size={30} />
          <span className="font-editorial text-lg font-bold">
            WoundTrack Edge
          </span>
        </Link>

        <PrototypeBanner compact />

        <div className="rounded-[12px] border border-[#DFD5C5] bg-[#FFFFFF] p-6 shadow-sm">
          <h1 className="font-editorial text-2xl font-bold text-[#30241F]">
            Accept patient invitation
          </h1>
          <p className="mt-1 text-sm text-[#6B5B53]">
            Enter the one-time invitation token provided by your reviewer to
            link your account.
          </p>

          {error && (
            <div
              role="alert"
              className="mt-4 flex items-start gap-2 rounded-[10px] border border-[#F6C8C4] bg-[#FEECEB] p-3 text-xs text-[#B42318]"
            >
              <AlertCircle size={15} className="mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {statusMessage && (
            <div
              role="status"
              className="mt-4 flex items-start gap-2 rounded-[10px] border border-[#C5E2D6] bg-[#EAF4EF] p-3 text-xs text-[#2F7A61]"
            >
              <CheckCircle2 size={15} className="mt-0.5 shrink-0" />
              <span>{statusMessage}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <label className="block text-sm font-semibold text-[#30241F]">
              Invitation token
              <input
                type="password"
                required
                autoComplete="off"
                value={inviteToken}
                onChange={(e) => setInviteToken(e.target.value)}
                placeholder="Paste one-time invitation token"
                className="mt-1.5 min-h-[44px] w-full rounded-[10px] border border-[#DFD5C5] bg-[#FFFFFF] px-3 text-sm font-normal"
              />
            </label>

            <label className="block text-sm font-semibold text-[#30241F]">
              Email address
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1.5 min-h-[44px] w-full rounded-[10px] border border-[#DFD5C5] bg-[#FFFFFF] px-3 text-sm font-normal"
              />
            </label>

            <label className="block text-sm font-semibold text-[#30241F]">
              Create password (minimum 12 characters)
              <input
                type="password"
                required
                minLength={12}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1.5 min-h-[44px] w-full rounded-[10px] border border-[#DFD5C5] bg-[#FFFFFF] px-3 text-sm font-normal"
              />
            </label>

            <label className="flex cursor-pointer items-start gap-2.5 rounded-[10px] border border-[#DFD5C5] bg-[#FAF7F2] p-3 text-xs text-[#30241F]">
              <input
                type="checkbox"
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-[#B85E46]"
              />
              <span>
                I acknowledge the research prototype consent notice (v1.0) and
                wish to link my account.
              </span>
            </label>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-[10px] bg-[#B85E46] px-4 text-sm font-semibold text-white hover:bg-[#934632] disabled:opacity-60"
            >
              <KeyRound size={16} aria-hidden="true" />
              <span>{submitting ? "Linking account…" : "Link account"}</span>
            </button>
          </form>

          <p className="mt-5 border-t border-[#DFD5C5] pt-4 text-xs text-[#6B5B53]">
            Already linked?{" "}
            <Link
              href="/login"
              className="font-semibold text-[#934632] hover:underline"
            >
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

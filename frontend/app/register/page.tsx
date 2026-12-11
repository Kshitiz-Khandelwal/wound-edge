"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, UserPlus } from "lucide-react";
import { BandageMark } from "@/components/layout/AppShell";
import { PrototypeBanner } from "@/components/ui/primitives";
import { ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";

export default function RegisterPage() {
  const router = useRouter();
  const { signUpPatient } = useAuth();
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [consent, setConsent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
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
      await signUpPatient({
        display_name: displayName.trim(),
        email: email.trim(),
        password,
        consent_acknowledged: consent,
      });
      router.push("/dashboard");
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Registration failed. Please check your details."
      );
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
            Patient registration
          </h1>
          <p className="mt-1 text-sm text-[#6B5B53]">
            Your study identifier is assigned automatically by the backend.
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

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <label className="block text-sm font-semibold text-[#30241F]">
              Full name or preferred display name
              <input
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="e.g. Asha Rao"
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
                placeholder="name@example.com"
                className="mt-1.5 min-h-[44px] w-full rounded-[10px] border border-[#DFD5C5] bg-[#FFFFFF] px-3 text-sm font-normal"
              />
            </label>

            <label className="block text-sm font-semibold text-[#30241F]">
              Password (minimum 12 characters)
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
                I understand WoundTrack Edge is a research prototype (consent
                v1.0) and not a clinically validated diagnostic or treatment
                tool.
              </span>
            </label>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-[10px] bg-[#B85E46] px-4 text-sm font-semibold text-white hover:bg-[#934632] disabled:opacity-60"
            >
              <UserPlus size={16} aria-hidden="true" />
              <span>{submitting ? "Creating account…" : "Create account"}</span>
            </button>
          </form>

          <p className="mt-5 border-t border-[#DFD5C5] pt-4 text-xs text-[#6B5B53]">
            Already registered?{" "}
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

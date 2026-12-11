"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, ArrowRight, LogIn } from "lucide-react";
import { BandageMark } from "@/components/layout/AppShell";
import { PrototypeBanner } from "@/components/ui/primitives";
import { ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";

export default function LoginPage() {
  const router = useRouter();
  const { signIn, enterDemoMode } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isNetworkError, setIsNetworkError] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsNetworkError(false);
    setSubmitting(true);
    try {
      await signIn(email.trim(), password);
      router.push("/dashboard");
    } catch (err) {
      if (err instanceof ApiError) {
        setIsNetworkError(err.isNetworkError);
        setError(err.message);
      } else {
        setError("Unable to sign in. Please try again.");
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
            Sign in
          </h1>
          <p className="mt-1 text-sm text-[#6B5B53]">
            Access your patient journal or reviewer workspace.
          </p>

          {error && (
            <div
              role="alert"
              className="mt-4 rounded-[10px] border border-[#F6C8C4] bg-[#FEECEB] p-3 text-xs text-[#B42318]"
            >
              <div className="flex items-start gap-2">
                <AlertCircle size={15} className="mt-0.5 shrink-0" />
                <span>{error}</span>
              </div>
              {isNetworkError && (
                <div className="mt-2.5 flex flex-wrap gap-2 border-t border-[#F6C8C4] pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      enterDemoMode("patient");
                      router.push("/dashboard");
                    }}
                    className="rounded-[8px] border border-[#DFD5C5] bg-[#FFFFFF] px-2.5 py-1.5 text-xs font-semibold text-[#30241F] hover:bg-[#EFE7DA]"
                  >
                    Preview Patient Demo
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      enterDemoMode("reviewer");
                      router.push("/dashboard");
                    }}
                    className="rounded-[8px] border border-[#DFD5C5] bg-[#FFFFFF] px-2.5 py-1.5 text-xs font-semibold text-[#30241F] hover:bg-[#EFE7DA]"
                  >
                    Preview Reviewer Demo
                  </button>
                </div>
              )}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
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
              Password
              <input
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1.5 min-h-[44px] w-full rounded-[10px] border border-[#DFD5C5] bg-[#FFFFFF] px-3 text-sm font-normal"
              />
            </label>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-[10px] bg-[#B85E46] px-4 text-sm font-semibold text-white hover:bg-[#934632] disabled:opacity-60"
            >
              <LogIn size={16} aria-hidden="true" />
              <span>{submitting ? "Signing in…" : "Sign in"}</span>
            </button>
          </form>

          <div className="mt-5 space-y-2 border-t border-[#DFD5C5] pt-4 text-xs text-[#6B5B53]">
            <p>
              New patient?{" "}
              <Link
                href="/register"
                className="font-semibold text-[#934632] hover:underline"
              >
                Create patient account
              </Link>
            </p>
            <p>
              Received a clinic invitation?{" "}
              <Link
                href="/accept-invite"
                className="inline-flex items-center gap-1 font-semibold text-[#934632] hover:underline"
              >
                <span>Accept invitation</span>
                <ArrowRight size={12} />
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

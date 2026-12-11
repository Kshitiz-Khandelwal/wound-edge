import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { BandageMark } from "@/components/layout/AppShell";

export function FinalBrandScene() {
  return (
    <section className="border-t border-[#E7E7E5] bg-[#F5F5F3] py-24 text-[#080808] md:pl-24 md:py-32">
      <div className="mx-auto max-w-[960px] px-6 text-center md:px-10">
        {/* Returning Red Thread resolving into Brand Mark */}
        <div className="flex flex-col items-center">
          <svg
            viewBox="0 0 2 64"
            aria-hidden="true"
            className="mb-4 h-16 w-1"
          >
            <line
              x1="1"
              y1="0"
              x2="1"
              y2="64"
              stroke="#B51225"
              strokeWidth="2"
            />
          </svg>
          <BandageMark size={40} />
        </div>

        <p className="mt-6 text-[11px] font-semibold uppercase tracking-[0.22em] text-[#B51225]">
          The Red Thread
        </p>

        <h2 className="font-editorial mt-3 text-4xl font-bold leading-[1.06] tracking-tight text-[#080808] sm:text-6xl">
          EVERY OBSERVATION
          <br />
          MOVES <span className="text-[#B51225]">HEALING</span> FORWARD.
        </h2>

        <p className="mx-auto mt-4 max-w-md text-sm font-medium uppercase tracking-[0.18em] text-[#222222]/80">
          Capture. Track. Understand. Heal.
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
          <Link
            href="/dashboard"
            className="inline-flex min-h-[48px] items-center gap-2 bg-[#B51225] px-7 text-xs font-semibold uppercase tracking-wider text-[#FFFFFF] transition-colors hover:bg-[#790D1B]"
          >
            <span>Explore WoundTrack Edge</span>
            <ArrowRight size={15} aria-hidden="true" />
          </Link>
          <Link
            href="/login"
            className="inline-flex min-h-[48px] items-center border border-[#222222] bg-[#FFFFFF] px-6 text-xs font-semibold uppercase tracking-wider text-[#080808] hover:bg-[#E7E7E5]"
          >
            Sign in
          </Link>
        </div>
      </div>

      {/* Footer */}
      <footer className="mx-auto mt-24 max-w-[1240px] border-t border-[#E7E7E5] px-6 pt-8 text-xs text-[#8A8A8A] md:px-10">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <p>
            <strong className="text-[#080808]">WoundTrack Edge</strong> ·
            Research &amp; Engineering Prototype. Not a clinically validated
            medical device.
          </p>
          <div className="flex flex-wrap gap-5 font-semibold text-[#222222]">
            <Link href="/dashboard" className="hover:text-[#B51225]">
              Dashboard
            </Link>
            <Link href="/patients" className="hover:text-[#B51225]">
              Patients
            </Link>
            <Link href="/assessment" className="hover:text-[#B51225]">
              Assessment
            </Link>
            <Link href="/follow-up" className="hover:text-[#B51225]">
              Follow-up
            </Link>
            <Link href="/reports" className="hover:text-[#B51225]">
              Reports
            </Link>
          </div>
        </div>
      </footer>
    </section>
  );
}

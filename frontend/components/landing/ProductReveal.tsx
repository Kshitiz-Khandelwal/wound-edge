import React from "react";
import Link from "next/link";
import {
  Activity,
  Camera,
  CheckSquare,
  GitCompare,
  Layers,
  UserCheck,
} from "lucide-react";

const CAPABILITIES = [
  {
    icon: UserCheck,
    title: "Patient onboarding",
    detail:
      "Authenticated self-registration and clinic-issued invitations with backend-generated pseudonymous IDs.",
  },
  {
    icon: Camera,
    title: "Wound-specific capture",
    detail:
      "Mobile camera or RGB file upload preserving capture timestamp, timezone, and retrospective flags.",
  },
  {
    icon: Layers,
    title: "AI-assisted analysis",
    detail:
      "Live SSE pipeline stage tracking with honest inference-unavailable handling when no checkpoint is loaded.",
  },
  {
    icon: Activity,
    title: "Segmentation viewer",
    detail:
      "Coordinate-locked Original, Outline, Overlay, Split, and Mask views without fabricated SVG contours.",
  },
  {
    icon: GitCompare,
    title: "Longitudinal tracking",
    detail:
      "Same-wound dated observation timelines, calendar protocols, and calibration-verified area units.",
  },
  {
    icon: CheckSquare,
    title: "Reviewer workflows",
    detail:
      "Dedicated clinician queue, patient directory, append-only review notes, and versioned reports.",
  },
];

export function ProductReveal() {
  return (
    <section
      id="how-it-works"
      className="border-t border-[#E7E7E5] bg-[#FFFFFF] py-24 text-[#222222] md:pl-24 md:py-32"
    >
      <div className="mx-auto max-w-[1240px] px-6 md:px-10">
        <div className="max-w-2xl">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#B51225]">
            Scene III · The Platform
          </p>
          <h2 className="font-editorial mt-3 text-4xl font-bold leading-[1.06] tracking-tight text-[#080808] sm:text-5xl">
            FROM OBSERVATION
            <br />
            TO <span className="text-[#B51225]">UNDERSTANDING.</span>
          </h2>
          <p className="mt-4 text-base leading-relaxed text-[#222222]/80">
            WoundTrack Edge connects structured RGB photography, calibration
            provenance, and human-in-the-loop clinical review in one coherent
            research workspace.
          </p>
        </div>

        <div className="mt-12 grid gap-px overflow-hidden border border-[#E7E7E5] bg-[#E7E7E5] sm:grid-cols-2 lg:grid-cols-3">
          {CAPABILITIES.map((cap) => {
            const Icon = cap.icon;
            return (
              <div key={cap.title} className="bg-[#FFFFFF] p-7">
                <Icon
                  size={20}
                  className="text-[#B51225]"
                  aria-hidden="true"
                />
                <h3 className="mt-4 text-sm font-bold uppercase tracking-wider text-[#080808]">
                  {cap.title}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[#222222]/75">
                  {cap.detail}
                </p>
              </div>
            );
          })}
        </div>

        <div className="mt-8 flex flex-wrap gap-4">
          <Link
            href="/register"
            className="inline-flex min-h-[44px] items-center bg-[#B51225] px-6 text-xs font-semibold uppercase tracking-wider text-[#FFFFFF] transition-colors hover:bg-[#790D1B]"
          >
            Patient registration
          </Link>
          <Link
            href="/dashboard"
            className="inline-flex min-h-[44px] items-center border border-[#222222] px-6 text-xs font-semibold uppercase tracking-wider text-[#080808] transition-colors hover:bg-[#F5F5F3]"
          >
            Open workspace
          </Link>
        </div>
      </div>
    </section>
  );
}

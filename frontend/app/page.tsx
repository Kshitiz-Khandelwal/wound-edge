import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { BandageMark } from "@/components/layout/AppShell";
import { CinematicHero } from "@/components/landing/CinematicHero";
import { FinalBrandReveal } from "@/components/landing/FinalBrandReveal";
import { HealingJourneyScene } from "@/components/landing/HealingJourneyScene";
import { HealingProgressScene } from "@/components/landing/HealingProgressScene";
import { InjuryInsightScene } from "@/components/landing/InjuryInsightScene";
import { ScrollProgress } from "@/components/landing/ScrollProgress";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[#350D18] text-[#F6F0E6]">
      <ScrollProgress />

      {/* Minimal Floating Editorial Header */}
      <header className="fixed left-0 top-0 z-40 w-full border-b border-[#E7C9A0]/10 bg-[#350D18]/75 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between gap-4 px-6 md:px-10">
          <Link href="/" className="flex items-center gap-2.5">
            <BandageMark size={28} />
            <span className="font-editorial text-base font-bold tracking-tight text-[#F6F0E6]">
              WoundTrack Edge
            </span>
          </Link>

          <nav
            aria-label="Story chapters"
            className="hidden items-center gap-6 text-xs font-semibold uppercase tracking-wider text-[#F6F0E6]/75 md:flex"
          >
            <a href="#chapter-01" className="hover:text-[#E7C9A0]">
              Impact
            </a>
            <a href="#chapter-02" className="hover:text-[#E7C9A0]">
              Insight
            </a>
            <a href="#chapter-03" className="hover:text-[#E7C9A0]">
              Science
            </a>
            <a href="#chapter-04" className="hover:text-[#E7C9A0]">
              Clarity
            </a>
          </nav>

          <Link
            href="/dashboard"
            className="inline-flex min-h-[40px] items-center gap-2 rounded-full bg-[#B85E46] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#934632]"
          >
            <span>Open Workspace</span>
            <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </div>
      </header>

      <main>
        <CinematicHero />
        <InjuryInsightScene />
        <HealingJourneyScene />
        <HealingProgressScene />
        <FinalBrandReveal />
      </main>
    </div>
  );
}

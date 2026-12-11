"use client";

import React, { useEffect, useRef, useState } from "react";

export function HumanWoundScene() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (mq.matches) {
      setProgress(0.6);
      return;
    }

    const onScroll = () => {
      const el = sectionRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const total = Math.max(1, el.offsetHeight - window.innerHeight * 0.4);
      setProgress(Math.max(0, Math.min(1, (window.innerHeight * 0.6 - rect.top) / total)));
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <section
      id="our-story"
      ref={sectionRef}
      className="relative min-h-[115vh] overflow-hidden bg-[#080808] py-24 text-[#FFFFFF] md:py-32"
    >
      <div className="mx-auto grid max-w-[1320px] items-center gap-12 px-6 md:pl-24 md:pr-12 lg:grid-cols-12">
        {/* Dramatic Monochrome Hand / Wound Photography */}
        <div className="relative lg:col-span-7">
          <div className="relative aspect-[4/3] w-full overflow-hidden border border-[#222222] bg-[#080808]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/assets/clinical/wound-photography/finger-abrasion.jpg"
              alt="Monochrome clinical hand photograph showing surface wound detail"
              className="h-full w-full object-cover grayscale contrast-125 brightness-75 transition-transform duration-300"
              style={{ transform: `scale(${1.04 + progress * 0.05})` }}
            />

            {/* Directional shadow vignette */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_52%_48%,transparent_25%,rgba(8,8,8,0.88)_92%)]"
            />

            {/* Controlled Vascular Red Boundary Trace + Emerging Thread */}
            <svg
              viewBox="0 0 800 600"
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 h-full w-full"
            >
              <path
                d="M 355 280 C 378 242 440 245 456 286 C 470 322 442 360 398 358 C 362 356 338 318 355 280 Z"
                fill="none"
                stroke="#B51225"
                strokeWidth="2.2"
                strokeDasharray="420"
                strokeDashoffset={Math.max(0, 420 - progress * 520)}
              />
              {/* Thin red vascular thread emerging across the frame */}
              <path
                d="M 456 286 C 540 280 610 340 800 340"
                fill="none"
                stroke="#B51225"
                strokeWidth="1.6"
                strokeDasharray="460"
                strokeDashoffset={Math.max(0, 460 - progress * 520)}
              />
            </svg>

            <span className="absolute bottom-4 left-4 text-[10px] uppercase tracking-[0.2em] text-[#8A8A8A]">
              Monochrome Clinical Study · Wikimedia CC Attribution
            </span>
          </div>
        </div>

        {/* Editorial Typography */}
        <div className="space-y-6 lg:col-span-5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#B51225]">
            Scene II · The Human Wound
          </p>

          <h2 className="font-editorial text-4xl font-bold leading-[1.06] tracking-tight text-[#FFFFFF] sm:text-5xl">
            BEHIND EVERY <span className="text-[#B51225]">WOUND</span>,
            <br />
            THERE IS A HUMAN STORY.
          </h2>

          <p className="max-w-md text-base leading-relaxed text-[#E7E7E5]/80">
            Understanding healing begins with observing change. Before
            algorithms or measurements, there is a person waiting for clarity.
          </p>

          <div className="border-t border-[#222222] pt-5 text-xs text-[#8A8A8A]">
            <a
              href="#how-it-works"
              className="inline-flex items-center gap-3 font-semibold uppercase tracking-[0.18em] text-[#FFFFFF] hover:text-[#B51225]"
            >
              <span className="h-[1px] w-8 bg-[#B51225]" />
              <span>Follow the red thread</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

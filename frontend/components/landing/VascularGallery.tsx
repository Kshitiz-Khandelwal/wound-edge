"use client";

import React, { useEffect, useRef, useState } from "react";

interface VesselBranch {
  d: string;
  width: number;
  opacity?: number;
}

/**
 * Generates deterministic recursive anatomical vascular branching paths
 * so each gallery frame has authentic, organic multi-scale branching without
 * external unverified images.
 */
function buildVesselTree(
  seed: number,
  startX: number,
  startY: number,
  angle: number,
  length: number,
  depth: number,
  out: VesselBranch[]
) {
  if (depth <= 0 || length < 4) return;
  const rad = (angle * Math.PI) / 180;
  const endX = startX + Math.cos(rad) * length;
  const endY = startY + Math.sin(rad) * length;
  const ctrlX =
    (startX + endX) / 2 + Math.sin(seed * 3.1 + depth * 1.7) * (length * 0.16);
  const ctrlY =
    (startY + endY) / 2 + Math.cos(seed * 2.3 + depth * 1.3) * (length * 0.16);

  out.push({
    d: `M ${startX.toFixed(1)} ${startY.toFixed(1)} Q ${ctrlX.toFixed(
      1
    )} ${ctrlY.toFixed(1)} ${endX.toFixed(1)} ${endY.toFixed(1)}`,
    width: Math.max(0.45, depth * 0.72),
    opacity: 0.45 + depth * 0.1,
  });

  const spread = 20 + ((seed * 7 + depth * 11) % 14);
  const decay = 0.73;
  buildVesselTree(
    seed + 1,
    endX,
    endY,
    angle - spread,
    length * decay,
    depth - 1,
    out
  );
  buildVesselTree(
    seed + 2,
    endX,
    endY,
    angle + spread * 0.92,
    length * (decay - 0.03),
    depth - 1,
    out
  );
}

function VesselArtwork({
  seed,
  viewBox = "0 0 320 400",
  startX = 160,
  startY = 390,
  angle = -90,
  length = 78,
  depth = 5,
  className = "",
}: {
  seed: number;
  viewBox?: string;
  startX?: number;
  startY?: number;
  angle?: number;
  length?: number;
  depth?: number;
  className?: string;
}) {
  const branches: VesselBranch[] = [];
  buildVesselTree(seed, startX, startY, angle, length, depth, branches);

  return (
    <svg
      viewBox={viewBox}
      aria-hidden="true"
      className={`h-full w-full ${className}`}
    >
      {branches.map((b, i) => (
        <path
          key={i}
          d={b.d}
          fill="none"
          stroke={b.width > 2.2 ? "#790D1B" : "#B51225"}
          strokeWidth={b.width}
          strokeLinecap="round"
          opacity={b.opacity}
        />
      ))}
    </svg>
  );
}

export function VascularGallery() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const [scrollP, setScrollP] = useState(0);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (mq.matches) return;

    const onScroll = () => {
      const el = sectionRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const total = Math.max(1, el.offsetHeight - window.innerHeight * 0.35);
      setScrollP(Math.max(0, Math.min(1, -rect.top / total)));
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <section
      id="home"
      ref={sectionRef}
      className="relative min-h-[140vh] overflow-hidden bg-[#FFFFFF] text-[#080808]"
    >
      {/* Subtle pale museum-wall tonal wash */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_20%,#FFFFFF_0%,#F5F5F3_75%,#E7E7E5_100%)]"
      />

      <div className="relative mx-auto max-w-[1400px] px-6 pb-24 pt-12 md:px-12 md:pt-16">
        {/* Minimal Gallery Plate Header (Not a SaaS Navbar) */}
        <div className="flex items-center justify-between border-b border-[#E7E7E5] pb-4 text-[11px] font-medium uppercase tracking-[0.22em] text-[#8A8A8A]">
          <span>WoundTrack Edge · Exhibition I</span>
          <span>Anatomical Vascular Study</span>
        </div>

        {/* Asymmetrical Editorial Masonry Gallery */}
        <div className="mt-10 grid grid-cols-12 items-start gap-5 md:gap-7">
          {/* Plate 01 — Tall Left Arterial Trunk */}
          <figure
            style={{ transform: `translateY(${scrollP * -28}px)` }}
            className="col-span-6 overflow-hidden border border-[#E7E7E5] bg-[#F5F5F3] p-4 transition-transform duration-75 md:col-span-3"
          >
            <div className="aspect-[3/4] w-full overflow-hidden bg-[#FFFFFF]">
              <VesselArtwork seed={11} startX={140} startY={390} length={82} depth={5} />
            </div>
            <figcaption className="mt-3 flex justify-between text-[10px] uppercase tracking-[0.18em] text-[#8A8A8A]">
              <span>Fig. 01</span>
              <span>Arterial Tree</span>
            </figcaption>
          </figure>

          {/* Editorial Title Column + Central Capillary Plate */}
          <div className="col-span-12 space-y-8 md:col-span-6">
            <div className="py-4 md:px-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#B51225]">
                The Red Thread
              </p>
              <h1 className="font-editorial mt-3 text-4xl font-bold leading-[1.03] tracking-tight text-[#080808] sm:text-6xl">
                THE HUMAN BODY.
                <br />A STORY WRITTEN IN{" "}
                <span className="text-[#B51225]">RED.</span>
              </h1>
              <p className="mt-4 max-w-md text-sm leading-relaxed text-[#222222]/80 sm:text-base">
                Every wound leaves a story. Every observation brings clarity.
              </p>
            </div>

            <div className="grid grid-cols-12 gap-5">
              {/* Plate 02 — Wide Dramatic Cropped Network */}
              <figure
                style={{ transform: `translateY(${scrollP * 18}px)` }}
                className="col-span-7 overflow-hidden border border-[#E7E7E5] bg-[#F5F5F3] p-3"
              >
                <div className="aspect-[4/3] w-full overflow-hidden bg-[#FFFFFF]">
                  <VesselArtwork
                    seed={27}
                    viewBox="0 0 400 300"
                    startX={40}
                    startY={260}
                    angle={-38}
                    length={86}
                    depth={5}
                  />
                </div>
                <figcaption className="mt-2.5 flex justify-between text-[10px] uppercase tracking-[0.18em] text-[#8A8A8A]">
                  <span>Fig. 02</span>
                  <span>Microvascular Web</span>
                </figcaption>
              </figure>

              {/* Plate 03 — Delicate Capillary Detail */}
              <figure
                style={{ transform: `translateY(${scrollP * -22}px)` }}
                className="col-span-5 mt-8 overflow-hidden border border-[#E7E7E5] bg-[#F5F5F3] p-3"
              >
                <div className="aspect-square w-full overflow-hidden bg-[#FFFFFF]">
                  <VesselArtwork
                    seed={43}
                    viewBox="0 0 300 300"
                    startX={150}
                    startY={280}
                    angle={-95}
                    length={62}
                    depth={5}
                  />
                </div>
                <figcaption className="mt-2.5 text-[10px] uppercase tracking-[0.18em] text-[#8A8A8A]">
                  Fig. 03 · Capillaries
                </figcaption>
              </figure>
            </div>
          </div>

          {/* Right Column: Dramatic Crop + Microscopic Study */}
          <div className="col-span-6 space-y-6 md:col-span-3">
            <figure
              style={{ transform: `translateY(${scrollP * 26}px)` }}
              className="overflow-hidden border border-[#E7E7E5] bg-[#F5F5F3] p-3"
            >
              <div className="aspect-[4/5] w-full overflow-hidden bg-[#FFFFFF]">
                <VesselArtwork
                  seed={61}
                  viewBox="0 0 320 400"
                  startX={290}
                  startY={360}
                  angle={-125}
                  length={88}
                  depth={5}
                />
              </div>
              <figcaption className="mt-2.5 flex justify-between text-[10px] uppercase tracking-[0.18em] text-[#8A8A8A]">
                <span>Fig. 04</span>
                <span>Branching Margin</span>
              </figcaption>
            </figure>

            <figure className="overflow-hidden border border-[#E7E7E5] bg-[#F5F5F3] p-3">
              <div className="aspect-[16/10] w-full overflow-hidden bg-[#FFFFFF]">
                <VesselArtwork
                  seed={89}
                  viewBox="0 0 400 250"
                  startX={200}
                  startY={240}
                  angle={-90}
                  length={56}
                  depth={5}
                />
              </div>
              <figcaption className="mt-2 text-[10px] uppercase tracking-[0.18em] text-[#8A8A8A]">
                Fig. 05 · Perfusion Arc
              </figcaption>
            </figure>
          </div>
        </div>

        {/* Converging Red Vessel Thread guiding into Scene 2 */}
        <div className="mt-12 flex flex-col items-center">
          <svg
            viewBox="0 0 240 120"
            aria-hidden="true"
            className="h-24 w-48 overflow-visible"
          >
            <path
              d="M 40 0 C 60 55 110 60 120 120"
              fill="none"
              stroke="#B51225"
              strokeWidth="1.4"
              opacity="0.7"
            />
            <path
              d="M 200 0 C 180 55 130 60 120 120"
              fill="none"
              stroke="#790D1B"
              strokeWidth="1.2"
              opacity="0.6"
            />
            <line
              x1="120"
              y1="0"
              x2="120"
              y2="120"
              stroke="#B51225"
              strokeWidth="1.8"
            />
          </svg>
          <a
            href="#our-story"
            className="mt-2 text-[11px] font-semibold uppercase tracking-[0.22em] text-[#8A8A8A] hover:text-[#B51225]"
          >
            Scroll to enter
          </a>
        </div>
      </div>
    </section>
  );
}

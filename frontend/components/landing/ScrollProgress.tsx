"use client";

import React, { useEffect, useState } from "react";

const CHAPTERS = [
  { id: "chapter-01", label: "01 Impact" },
  { id: "chapter-02", label: "02 Insight" },
  { id: "chapter-03", label: "03 Science" },
  { id: "chapter-04", label: "04 Clarity" },
  { id: "chapter-05", label: "05 Reveal" },
];

export function ScrollProgress() {
  const [progress, setProgress] = useState(0);
  const [activeIdx, setActiveIdx] = useState(0);

  useEffect(() => {
    const onScroll = () => {
      const doc = document.documentElement;
      const total = doc.scrollHeight - window.innerHeight;
      const pct = total > 0 ? Math.min(1, Math.max(0, window.scrollY / total)) : 0;
      setProgress(pct);

      const mid = window.innerHeight * 0.45;
      for (let i = CHAPTERS.length - 1; i >= 0; i--) {
        const el = document.getElementById(CHAPTERS[i].id);
        if (el && el.getBoundingClientRect().top <= mid) {
          setActiveIdx(i);
          break;
        }
      }
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <>
      {/* Top hairline progress bar */}
      <div
        aria-hidden="true"
        className="fixed left-0 top-0 z-50 h-[2px] w-full bg-transparent"
      >
        <div
          style={{ transform: `scaleX(${progress})` }}
          className="h-full origin-left bg-gradient-to-r from-[#B83245] via-[#E7C9A0] to-[#849477] transition-transform duration-75"
        />
      </div>

      {/* Desktop right-rail chapter navigator */}
      <nav
        aria-label="Story chapters"
        className="fixed right-5 top-1/2 z-40 hidden -translate-y-1/2 flex-col items-end gap-3 lg:flex"
      >
        {CHAPTERS.map((ch, idx) => {
          const active = idx === activeIdx;
          return (
            <a
              key={ch.id}
              href={`#${ch.id}`}
              className="group flex items-center gap-2.5 text-[11px] font-semibold tracking-wider uppercase"
            >
              <span
                className={`rounded-full px-2 py-0.5 transition-all duration-200 ${
                  active
                    ? "bg-[#30241F]/80 text-[#F6F0E6] opacity-100"
                    : "text-[#E7C9A0]/70 opacity-0 group-hover:opacity-100"
                }`}
              >
                {ch.label}
              </span>
              <span
                className={`block rounded-full transition-all duration-200 ${
                  active
                    ? "h-3 w-3 bg-[#B83245] ring-2 ring-[#E7C9A0]/70"
                    : "h-2 w-2 bg-[#E7C9A0]/45 group-hover:bg-[#E7C9A0]"
                }`}
              />
            </a>
          );
        })}
      </nav>
    </>
  );
}

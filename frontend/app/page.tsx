import Link from "next/link";
import {
  ArrowRight,
  Camera,
  CheckCircle2,
  Database,
  GitCompare,
  Layers,
  ScanLine,
  ShieldAlert,
} from "lucide-react";
import { BandageMark } from "@/components/layout/AppShell";
import { HealingStorySection } from "@/components/landing/HealingStorySection";
import {
  CalibrationStatus,
  PrototypeBanner,
  StatusBadge,
} from "@/components/ui/primitives";
import { ImageCanvas } from "@/components/wound/ImageCanvas";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-linen text-[#30241F]">
      {/* Sticky Field-Journal Header */}
      <header className="sticky top-0 z-30 border-b border-[#DFD5C5] bg-[#F6F2E9]/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-[1240px] items-center justify-between gap-4 px-4 md:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <BandageMark size={30} />
            <span className="text-base font-bold tracking-tight text-[#30241F]">
              WoundTrack Edge
            </span>
          </Link>

          <nav
            aria-label="Landing sections"
            className="hidden items-center gap-6 text-sm font-medium text-[#6B5B53] md:flex"
          >
            <a href="#how-it-works" className="hover:text-[#30241F]">
              How It Works
            </a>
            <a href="#technology" className="hover:text-[#30241F]">
              Technology
            </a>
            <a href="#analysis-showcase" className="hover:text-[#30241F]">
              Analysis
            </a>
            <a href="#validation" className="hover:text-[#30241F]">
              Validation
            </a>
          </nav>

          <Link
            href="/dashboard"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-[10px] bg-[#B85E46] px-4 text-sm font-semibold text-[#FFFFFF] transition-ui hover:bg-[#934632]"
          >
            <span>Open Workspace</span>
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>
      </header>

      <main>
        {/* Editorial Hero Section */}
        <section className="mx-auto max-w-[1240px] px-4 py-8 md:px-6 md:py-12">
          <div className="grid items-center gap-8 lg:grid-cols-12">
            {/* Left Editorial Column */}
            <div className="lg:col-span-6">
              <span className="inline-flex items-center gap-2 rounded-full border border-[#DFD5C5] bg-[#EFE7DA] px-3 py-1 text-xs font-semibold text-[#30241F]">
                Clinical Computer Vision · Research Prototype
              </span>

              <h1 className="font-editorial mt-4 text-4xl font-bold leading-[1.12] tracking-tight text-[#30241F] sm:text-5xl">
                Every wound has a story. Track every change.
              </h1>

              <p className="mt-4 max-w-xl text-base leading-relaxed text-[#6B5B53]">
                WoundTrack Edge transforms standard camera images into structured
                wound observations using computer vision, U-Net segmentation,
                and longitudinal measurement.
              </p>

              <div className="mt-5">
                <PrototypeBanner />
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-4">
                <Link
                  href="/dashboard"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-[10px] bg-[#B85E46] px-5 py-2.5 text-sm font-semibold text-[#FFFFFF] transition-ui hover:bg-[#934632]"
                >
                  <span>Open Workspace</span>
                  <ArrowRight size={16} aria-hidden="true" />
                </Link>
                <a
                  href="#how-it-works"
                  className="inline-flex min-h-[44px] items-center px-2 text-sm font-semibold text-[#934632] underline-offset-4 hover:underline"
                >
                  See how it works
                </a>
              </div>
            </div>

            {/* Right Clinical Field-Journal Composition */}
            <div className="lg:col-span-6">
              <div className="relative rounded-[14px] border border-[#DFD5C5] bg-[#FFFFFF] p-4 shadow-[0_8px_24px_rgba(48,36,31,0.08)]">
                {/* Restrained scrapbook tape accent */}
                <div
                  aria-hidden="true"
                  className="journal-tape absolute -top-2.5 right-8 h-5 w-20 rotate-2 rounded-[2px]"
                />

                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#6B5B53]">
                      Field Journal Entry · Demonstration Sample
                    </p>
                    <p className="text-sm font-bold text-[#30241F]">
                      Standard RGB + Segmentation Overlay Preview
                    </p>
                  </div>
                  <StatusBadge state="DEMO" labelOverride="Demo sample" />
                </div>

                <ImageCanvas
                  imageSrc="/assets/clinical/wound-photography/arm-abrasion-day0.jpg"
                  maskSrc="/assets/analysis/masks/arm-abrasion-day0-mask.png"
                  overlaySrc="/assets/analysis/overlays/arm-abrasion-day0-overlay.png"
                  modelVersion="WoundUNet-base8-v1 (Lower Limb V3 demo)"
                  alt="Authentic clinical abrasion photograph with real WoundUNet segmentation overlay"
                  showCompareToggle={false}
                  caption="Real WoundUNet-base8-v1 output on Wikimedia CC BY-SA 3.0 demo photo (118,601 px²)."
                />

                <div className="mt-3 grid gap-3 sm:grid-cols-3">
                  <div className="rounded-[10px] border border-[#DFD5C5] bg-[#FAF7F2] p-3">
                    <p className="text-xs text-[#6B5B53]">Bandage motif</p>
                    <div className="mt-1.5 flex items-center gap-2">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src="/assets/brand/bandages/adhesive-bandage.jpg"
                        alt="Adhesive bandage texture reference"
                        className="h-8 w-8 rounded object-cover"
                      />
                      <span className="text-xs font-semibold text-[#30241F]">
                        Care log
                      </span>
                    </div>
                  </div>
                  <div className="rounded-[10px] border border-[#DFD5C5] bg-[#FAF7F2] p-3">
                    <p className="text-xs text-[#6B5B53]">Segmentation</p>
                    <p className="mt-1 text-sm font-bold text-[#30241F] tabular-nums">
                      96% confidence
                    </p>
                    <p className="text-[11px] text-[#6B5B53]">Not a diagnosis</p>
                  </div>
                  <div className="rounded-[10px] border border-[#DFD5C5] bg-[#FAF7F2] p-3">
                    <p className="text-xs text-[#6B5B53]">Demo area</p>
                    <p className="mt-1 text-sm font-bold text-[#30241F] tabular-nums">
                      4.21 cm²
                    </p>
                    <p className="text-[11px] text-[#6B5B53]">Marker verified</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* How It Works: 3-Step Editorial Workflow */}
        <section
          id="how-it-works"
          className="border-t border-[#DFD5C5] bg-[#FFFFFF] py-14"
        >
          <div className="mx-auto max-w-[1240px] px-4 md:px-6">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#B85E46]">
              Structured Workflow
            </p>
            <h2 className="font-editorial mt-1 text-2xl font-bold text-[#30241F] sm:text-3xl">
              How WoundTrack Edge works
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-[#6B5B53]">
              Three deliberate steps keep capture conditions, model estimates,
              and human review transparent.
            </p>

            <div className="mt-8 grid gap-6 md:grid-cols-3">
              {[
                {
                  step: "Step 1 — Capture",
                  title: "Acquire a standard RGB image",
                  body: "Capture via webcam or upload a photograph with consistent lighting and an optional 10 mm reference marker.",
                  img: "/assets/clinical/dressings/medical-gauze.jpg",
                  alt: "Medical gauze dressings for standardized wound care",
                },
                {
                  step: "Step 2 — Analyze",
                  title: "Run classification & U-Net segmentation",
                  body: "The backend pipeline generates a predicted binary mask, pixel area, and bounding box coordinates.",
                  img: "/assets/clinical/wound-photography/finger-abrasion.jpg",
                  alt: "Clinical finger abrasion demonstration photograph",
                },
                {
                  step: "Step 3 — Review",
                  title: "Inspect overlay & record observation",
                  body: "Review Original, Mask, and Overlay side by side. Measurements are explicitly labelled with calibration caveats.",
                  img: "/assets/clinical/dressings/surgical-paper-tape.jpg",
                  alt: "Surgical paper tape used in clinical wound documentation",
                },
              ].map((card) => (
                <article
                  key={card.step}
                  className="overflow-hidden rounded-[12px] border border-[#DFD5C5] bg-[#F6F2E9]"
                >
                  <div className="aspect-[16/10] w-full overflow-hidden border-b border-[#DFD5C5] bg-[#EFE7DA]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={card.img}
                      alt={card.alt}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="p-5">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#B85E46]">
                      {card.step}
                    </p>
                    <h3 className="mt-1 text-base font-bold text-[#30241F]">
                      {card.title}
                    </h3>
                    <p className="mt-2 text-sm text-[#6B5B53]">{card.body}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Scroll-Driven Healing Story */}
        <HealingStorySection />

        {/* Latest Analysis Showcase */}
        <section
          id="analysis-showcase"
          className="border-t border-[#DFD5C5] bg-[#FFFFFF] py-14"
        >
          <div className="mx-auto max-w-[1240px] px-4 md:px-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#B85E46]">
                  Transparent Model Output
                </p>
                <h2 className="font-editorial mt-1 text-2xl font-bold text-[#30241F] sm:text-3xl">
                  Latest analysis showcase
                </h2>
              </div>
              <StatusBadge state="DEMO" labelOverride="Demonstration values" />
            </div>

            <div className="mt-8 grid gap-6 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <ImageCanvas
                  imageSrc="/assets/clinical/wound-photography/finger-abrasion.jpg"
                  maskSrc="/assets/analysis/masks/finger-abrasion-mask.png"
                  overlaySrc="/assets/analysis/overlays/finger-abrasion-overlay.png"
                  modelVersion="WoundUNet-base8-v1 (Lower Limb V3 demo)"
                  alt="Demonstration RGB wound photograph with real WoundUNet segmentation overlay"
                  caption="Real WoundUNet-base8-v1 output: toggle Original, Mask, Overlay, or Zoom to inspect boundary alignment."
                />
              </div>

              <div className="space-y-4 rounded-[12px] border border-[#DFD5C5] bg-[#F6F2E9] p-5 lg:col-span-5">
                <h3 className="text-base font-bold text-[#30241F]">
                  Explained measurements
                </h3>

                <div className="space-y-3 text-sm">
                  <div className="rounded-[10px] border border-[#DFD5C5] bg-[#FFFFFF] p-3.5">
                    <p className="text-xs text-[#6B5B53]">
                      Segmentation confidence
                    </p>
                    <p className="text-base font-bold text-[#30241F] tabular-nums">
                      96% — demonstration value
                    </p>
                    <p className="mt-1 text-xs text-[#6B5B53]">
                      Model confidence in the predicted wound boundary; not a
                      clinical diagnosis.
                    </p>
                  </div>

                  <div className="rounded-[10px] border border-[#DFD5C5] bg-[#FFFFFF] p-3.5">
                    <p className="text-xs text-[#6B5B53]">
                      Estimated wound region
                    </p>
                    <p className="text-base font-bold text-[#30241F] tabular-nums">
                      4.21 cm² — demonstration value
                    </p>
                    <p className="mt-1 text-xs text-[#6B5B53]">
                      Physical cm² is shown only when calibration provenance is
                      confirmed; otherwise pixel area (18,442 px²) is used.
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="rounded-[10px] border border-[#DFD5C5] bg-[#FFFFFF] p-3">
                      <p className="text-xs text-[#6B5B53]">Bounding box</p>
                      <p className="text-sm font-bold text-[#30241F] tabular-nums">
                        284 × 198 px
                      </p>
                    </div>
                    <div className="rounded-[10px] border border-[#DFD5C5] bg-[#FFFFFF] p-3">
                      <p className="text-xs text-[#6B5B53]">Inference time</p>
                      <p className="text-sm font-bold text-[#30241F] tabular-nums">
                        0.38 s (demo)
                      </p>
                    </div>
                  </div>
                </div>

                <CalibrationStatus status="verified_marker" />
              </div>
            </div>
          </div>
        </section>

        {/* Technology & Validation */}
        <section
          id="technology"
          className="mx-auto max-w-[1240px] px-4 py-14 md:px-6"
        >
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="rounded-[12px] border border-[#DFD5C5] bg-[#FFFFFF] p-6 lg:col-span-7">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#B85E46]">
                Verified Repository Architecture
              </p>
              <h2 className="font-editorial mt-1 text-2xl font-bold text-[#30241F]">
                Built for inspectable research pipelines
              </h2>
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                {[
                  {
                    icon: Camera,
                    title: "Standard RGB capture",
                    desc: "Webcam or file upload decoded to RGB without proprietary hardware.",
                  },
                  {
                    icon: ScanLine,
                    title: "ResNet-18 classification",
                    desc: "Binary wound-versus-healthy baseline trained on Lower Limb V3.",
                  },
                  {
                    icon: Layers,
                    title: "U-Net segmentation",
                    desc: "Produces binary mask, pixel area, and bounding box extents.",
                  },
                  {
                    icon: Database,
                    title: "Longitudinal storage",
                    desc: "FastAPI observation endpoints linking repeat visits by wound ID.",
                  },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.title}
                      className="rounded-[10px] border border-[#DFD5C5] bg-[#FAF7F2] p-4"
                    >
                      <Icon size={18} className="text-[#B85E46]" />
                      <h3 className="mt-2 text-sm font-bold text-[#30241F]">
                        {item.title}
                      </h3>
                      <p className="mt-1 text-xs text-[#6B5B53]">{item.desc}</p>
                    </div>
                  );
                })}
              </div>
            </div>

            <div
              id="validation"
              className="rounded-[12px] border border-[#DFD5C5] bg-[#FFFFFF] p-6 lg:col-span-5"
            >
              <div className="flex items-center gap-2 text-[#B85E46]">
                <ShieldAlert size={20} aria-hidden="true" />
                <h2 className="font-editorial text-2xl font-bold text-[#30241F]">
                  Validation &amp; limitations
                </h2>
              </div>
              <ul className="mt-4 space-y-2.5 text-sm text-[#6B5B53]">
                <li className="flex items-start gap-2">
                  <CheckCircle2
                    size={16}
                    className="mt-0.5 shrink-0 text-[#78836B]"
                  />
                  <span>
                    <strong className="text-[#30241F]">
                      Research prototype:
                    </strong>{" "}
                    Not clinically validated or cleared for diagnosis, triage,
                    or treatment decisions.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <GitCompare
                    size={16}
                    className="mt-0.5 shrink-0 text-[#78836B]"
                  />
                  <span>
                    <strong className="text-[#30241F]">
                      Calibration required:
                    </strong>{" "}
                    Physical cm² estimates require a verified reference marker
                    on the wound plane.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <Layers
                    size={16}
                    className="mt-0.5 shrink-0 text-[#78836B]"
                  />
                  <span>
                    <strong className="text-[#30241F]">Human review:</strong>{" "}
                    Every segmentation overlay and longitudinal delta requires
                    reviewer confirmation.
                  </span>
                </li>
              </ul>

              <div className="mt-6 rounded-[10px] border border-[#DFD5C5] bg-[#EFE7DA] p-4">
                <p className="text-sm font-bold text-[#30241F]">
                  Start with an observation.
                </p>
                <p className="mt-1 text-xs text-[#6B5B53]">
                  Switch between Doctor/Reviewer and Patient demo views inside
                  the workspace.
                </p>
                <Link
                  href="/dashboard"
                  className="mt-3 inline-flex min-h-[44px] items-center gap-2 rounded-[10px] bg-[#B85E46] px-4 text-sm font-semibold text-white hover:bg-[#934632]"
                >
                  <span>Open Workspace</span>
                  <ArrowRight size={15} />
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#DFD5C5] bg-[#FFFFFF] py-8">
        <div className="mx-auto flex max-w-[1240px] flex-col items-start justify-between gap-4 px-4 text-xs text-[#6B5B53] sm:flex-row sm:items-center md:px-6">
          <div className="flex items-center gap-2.5">
            <BandageMark size={22} />
            <span className="font-semibold text-[#30241F]">
              WoundTrack Edge
            </span>
            <span>· Research prototype — not clinically validated.</span>
          </div>
          <div className="flex flex-wrap gap-4">
            <Link href="/dashboard" className="hover:text-[#30241F]">
              Workspace
            </Link>
            <Link href="/analytics" className="hover:text-[#30241F]">
              Analytics
            </Link>
            <Link href="/reports" className="hover:text-[#30241F]">
              Reports
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

"use client";

import React, { Component, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import PageContainer from "@/components/layout/PageContainer";
import SectionHeading from "@/components/ui/SectionHeading";
import FadeInSection from "@/components/motion/FadeInSection";
import { ORBITAL_NODES, ORBITAL_PROJECT_LINKS } from "@/components/orbital/orbitalData";

interface NavigatorWithConnection extends Navigator {
  connection?: {
    saveData?: boolean;
  };
}

function useReducedOrSaveData() {
  const [constrained, setConstrained] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const nav = navigator as NavigatorWithConnection;
    const isSaveData = Boolean(nav.connection?.saveData);
    const mq = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    const update = () => setConstrained(isSaveData || Boolean(mq?.matches));
    update();
    mq?.addEventListener("change", update);
    return () => mq?.removeEventListener("change", update);
  }, []);

  return constrained;
}

export function OrbitalSkeleton() {
  return (
    <div className="aspect-square w-full max-w-[680px] mx-auto rounded-2xl overflow-hidden border border-border bg-surface/50 flex items-center justify-center relative">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/media/portfolio-orbit-poster.v1.webp"
        alt="Interactive 2.5D Technology Stack Orbital Network"
        width={1080}
        height={1080}
        loading="lazy"
        decoding="async"
        className="w-full h-full object-cover opacity-90 dark:opacity-80"
      />
    </div>
  );
}

function OrbitalVideoFallback() {
  const constrained = useReducedOrSaveData();
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    const vid = videoRef.current;
    if (!vid || constrained) return;

    const handleVisibility = () => {
      if (document.hidden) vid.pause();
      else void vid.play().catch(() => {});
    };
    document.addEventListener("visibilitychange", handleVisibility);

    let io: IntersectionObserver | undefined;
    if (typeof IntersectionObserver !== "undefined") {
      io = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting && !document.hidden) {
              void vid.play().catch(() => {});
            } else {
              vid.pause();
            }
          }
        },
        { threshold: 0.1 }
      );
      io.observe(vid);
    }

    return () => {
      document.removeEventListener("visibilitychange", handleVisibility);
      io?.disconnect();
    };
  }, [constrained]);

  if (constrained) {
    return <OrbitalSkeleton />;
  }

  return (
    <div className="aspect-square w-full max-w-[680px] mx-auto rounded-2xl overflow-hidden border border-border bg-surface/50">
      <video
        ref={videoRef}
        autoPlay
        loop
        muted
        playsInline
        preload="metadata"
        poster="/media/portfolio-orbit-poster.v1.webp"
        className="w-full h-full object-cover"
        aria-label="Technology stack orbital loop preview"
      >
        <source src="/media/portfolio-orbit-loop.v1.webm" type="video/webm" />
        <source src="/media/portfolio-orbit-loop.v1.mp4" type="video/mp4" />
      </video>
    </div>
  );
}

class OrbitalErrorBoundary extends Component<
  { children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return <OrbitalVideoFallback />;
    }
    return this.props.children;
  }
}

const DynamicOrbitalNetwork = dynamic(
  () =>
    import("@/components/orbital/OrbitalNetwork").then(
      (mod) => mod.OrbitalNetwork
    ),
  {
    ssr: false,
    loading: () => <OrbitalSkeleton />,
  }
);

type AspectFormat = "16:9" | "9:16";

function ShowcaseReel() {
  const [activeAspect, setActiveAspect] = useState<AspectFormat>("16:9");
  const manualSelectionRef = useRef(false);

  // Hydration-safe initial viewport orientation selection (never overrides manual click)
  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const isNarrow = window.matchMedia("(max-width: 767px)").matches;
    if (!manualSelectionRef.current && isNarrow) {
      setActiveAspect("9:16");
    }
  }, []);

  const handleSelectAspect = (next: AspectFormat) => {
    manualSelectionRef.current = true;
    setActiveAspect(next);
  };

  const isVertical = activeAspect === "9:16";
  const videoSrc = isVertical
    ? "/media/portfolio-showcase-9x16.v1.mp4"
    : "/media/portfolio-showcase-16x9.v1.mp4";
  const posterSrc = isVertical
    ? "/media/portfolio-showcase-9x16-poster.v1.webp"
    : "/media/portfolio-showcase-16x9-poster.v1.webp";

  return (
    <div className="mt-12 md:mt-16 flex flex-col gap-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="flex flex-col gap-1.5">
          <span className="font-mono text-xs uppercase tracking-wider text-accent font-semibold">
            Engineering Showcase Reel
          </span>
          <h3 className="font-serif text-h3 font-semibold text-text-primary">
            Architecture, Stack &amp; Shipped Systems in Motion
          </h3>
        </div>

        {/* 2-Pill Format Toggle (>=44px tap height) */}
        <div
          className="inline-flex items-center gap-2 self-start sm:self-auto"
          role="group"
          aria-label="Showcase video aspect ratio"
        >
          <button
            type="button"
            onClick={() => handleSelectAspect("16:9")}
            aria-pressed={activeAspect === "16:9"}
            className={`min-h-[44px] px-4 py-2 rounded-full font-mono text-xs font-semibold border transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 ${
              activeAspect === "16:9"
                ? "bg-text-primary text-background border-text-primary"
                : "bg-surface text-text-primary border-border hover:border-accent"
            }`}
          >
            16:9 Widescreen
          </button>
          <button
            type="button"
            onClick={() => handleSelectAspect("9:16")}
            aria-pressed={activeAspect === "9:16"}
            className={`min-h-[44px] px-4 py-2 rounded-full font-mono text-xs font-semibold border transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 ${
              activeAspect === "9:16"
                ? "bg-text-primary text-background border-text-primary"
                : "bg-surface text-text-primary border-border hover:border-accent"
            }`}
          >
            9:16 Vertical
          </button>
        </div>
      </div>

      {/* Single Active <video> Container with Reserved Aspect Wrapper (Zero CLS) */}
      <div
        className={
          isVertical
            ? "aspect-[9/16] w-full max-w-[320px] sm:max-w-[360px] mx-auto rounded-2xl overflow-hidden border border-border bg-surface/50 shadow-hover"
            : "aspect-video w-full max-w-[860px] mx-auto rounded-2xl overflow-hidden border border-border bg-surface/50 shadow-hover"
        }
      >
        <video
          key={activeAspect}
          controls
          playsInline
          preload="none"
          poster={posterSrc}
          className="w-full h-full object-cover block"
          aria-label={`Atharv portfolio showcase video (${activeAspect})`}
        >
          <source src={videoSrc} type="video/mp4" />
        </video>
      </div>
    </div>
  );
}

export default function OrbitalSection() {
  return (
    <FadeInSection>
      <section
        id="orbital-network"
        className="py-12 md:py-16 bg-background overflow-x-clip"
      >
        <PageContainer className="flex flex-col gap-8">
          <SectionHeading
            title="Interactive Tech Orbit"
            subtitle="Explore how core languages, UI frameworks, and applied AI connect across shipped projects."
          />

          {/* Top: Interactive <OrbitalNetwork /> */}
          <div className="w-full max-w-[680px] mx-auto">
            <OrbitalErrorBoundary>
              <DynamicOrbitalNetwork
                nodes={ORBITAL_NODES}
                projects={ORBITAL_PROJECT_LINKS}
                coreTitle="ATHARV"
                coreSubtitle="FULL STACK + AI"
              />
            </OrbitalErrorBoundary>
          </div>

          {/* Bottom: <ShowcaseReel /> */}
          <ShowcaseReel />
        </PageContainer>
      </section>
    </FadeInSection>
  );
}

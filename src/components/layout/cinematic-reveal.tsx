"use client";

import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import gsap from "gsap";
import { useLenis } from "lenis/react";

const STORAGE_KEY = "studiospace_intro_v2";
const PANEL_COUNT = 5;

const APERTURE_BLADES = Array.from({ length: 6 }, (_, i) => {
  const outerAngle = ((i * 60 - 90) * Math.PI) / 180;
  const innerAngle = ((i * 60 - 90 + 72) * Math.PI) / 180;
  return {
    x1: Number((21 + 16 * Math.cos(outerAngle)).toFixed(2)),
    y1: Number((21 + 16 * Math.sin(outerAngle)).toFixed(2)),
    x2: Number((21 + 6.8 * Math.cos(innerAngle)).toFixed(2)),
    y2: Number((21 + 6.8 * Math.sin(innerAngle)).toFixed(2)),
  };
});

const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;

export function CinematicReveal() {
  const lenis = useLenis();
  const lenisRef = useRef(lenis);
  const overlayRef = useRef<HTMLDivElement>(null);
  const panelRefs = useRef<(HTMLDivElement | null)[]>([]);
  const stageRef = useRef<HTMLDivElement>(null);
  const apertureRef = useRef<SVGSVGElement>(null);
  const irisDotRef = useRef<SVGCircleElement>(null);
  const wordmarkRef = useRef<HTMLSpanElement>(null);
  const subtitleRef = useRef<HTMLSpanElement>(null);
  const railRef = useRef<HTMLDivElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const counterRef = useRef<HTMLSpanElement>(null);
  const statusRef = useRef<HTMLSpanElement>(null);
  const tlRef = useRef<gsap.core.Timeline | null>(null);
  const completedRef = useRef(false);

  const [mounted, setMounted] = useState(true);

  useEffect(() => {
    lenisRef.current = lenis;
  }, [lenis]);

  const finishIntro = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    try {
      sessionStorage.setItem(STORAGE_KEY, "1");
    } catch {
      // Ignore storage errors in restricted contexts
    }
    document.body.style.overflow = "";
    lenisRef.current?.start();
    window.dispatchEvent(new CustomEvent("studiospace:reveal-complete"));
    setMounted(false);
  };

  const skipIntro = () => {
    const tl = tlRef.current;
    if (tl && tl.time() < 1.32) {
      if (counterRef.current) counterRef.current.textContent = "100";
      if (statusRef.current) statusRef.current.textContent = "Ready";
      tl.time(1.32);
    }
  };

  useIsomorphicLayoutEffect(() => {
    const overlay = overlayRef.current;
    if (!overlay) return;

    let hasSeen = false;
    try {
      hasSeen = sessionStorage.getItem(STORAGE_KEY) === "1";
    } catch {
      hasSeen = false;
    }

    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (hasSeen || prefersReduced) {
      overlay.style.display = "none";
      const frameId = window.requestAnimationFrame(() => {
        finishIntro();
      });
      return () => window.cancelAnimationFrame(frameId);
    }

    document.body.style.overflow = "hidden";
    lenisRef.current?.stop();

    const panels = panelRefs.current.filter(
      (el): el is HTMLDivElement => el !== null
    );

    const ctx = gsap.context(() => {
      const progress = { value: 0 };
      const tl = gsap.timeline({
        onComplete: finishIntro,
      });
      tlRef.current = tl;

      gsap.set(panels, { yPercent: 0 });
      gsap.set(apertureRef.current, {
        scale: 0.72,
        opacity: 0,
        rotation: -60,
        transformOrigin: "50% 50%",
      });
      gsap.set(irisDotRef.current, {
        scale: 0,
        transformOrigin: "50% 50%",
      });
      gsap.set(wordmarkRef.current, { yPercent: 112 });
      gsap.set(subtitleRef.current, { yPercent: 115, opacity: 0 });
      gsap.set(railRef.current, { opacity: 0, y: 12 });
      gsap.set(progressBarRef.current, {
        scaleX: 0,
        transformOrigin: "left center",
      });

      // 1. Aperture emblem locks into frame with damped rotation
      tl.to(
        apertureRef.current,
        {
          scale: 1,
          opacity: 1,
          rotation: 0,
          duration: 0.55,
          ease: "power3.out",
        },
        0.05
      );

      tl.to(
        irisDotRef.current,
        {
          scale: 1,
          duration: 0.35,
          ease: "back.out(2.2)",
        },
        0.24
      );

      // 2. Masked wordmark & understated descriptor glide up cleanly
      tl.to(
        wordmarkRef.current,
        {
          yPercent: 0,
          duration: 0.62,
          ease: "power4.out",
        },
        0.16
      );

      tl.to(
        subtitleRef.current,
        {
          yPercent: 0,
          opacity: 1,
          duration: 0.45,
          ease: "power3.out",
        },
        0.34
      );

      // 3. Minimal hairline progress rail fills 0 -> 100
      tl.to(
        railRef.current,
        {
          opacity: 1,
          y: 0,
          duration: 0.3,
          ease: "power2.out",
        },
        0.28
      );

      tl.to(
        progressBarRef.current,
        {
          scaleX: 1,
          duration: 0.95,
          ease: "power2.inOut",
        },
        0.3
      );

      tl.to(
        progress,
        {
          value: 100,
          duration: 0.95,
          ease: "power2.inOut",
          onUpdate: () => {
            if (counterRef.current) {
              const num = Math.round(progress.value);
              counterRef.current.textContent = String(num).padStart(2, "0");
            }
          },
        },
        0.3
      );

      // Subtle mechanical shutter click as progress completes
      tl.add(() => {
        if (statusRef.current) statusRef.current.textContent = "Ready";
      }, 1.24);

      tl.to(
        apertureRef.current,
        {
          rotation: 45,
          scale: 0.92,
          duration: 0.28,
          ease: "power3.inOut",
        },
        1.22
      );

      // 4. Clean masked exit of wordmark, descriptor, and rail
      tl.to(
        wordmarkRef.current,
        {
          yPercent: -115,
          duration: 0.4,
          ease: "power3.in",
        },
        1.32
      );

      tl.to(
        subtitleRef.current,
        {
          yPercent: -115,
          opacity: 0,
          duration: 0.3,
          ease: "power2.in",
        },
        1.32
      );

      tl.to(
        railRef.current,
        {
          y: -14,
          opacity: 0,
          duration: 0.3,
          ease: "power2.in",
        },
        1.32
      );

      tl.to(
        apertureRef.current,
        {
          opacity: 0,
          scale: 0.78,
          duration: 0.32,
          ease: "power3.in",
        },
        1.35
      );

      // Release pointer events as shutters begin opening
      tl.set(overlay, { pointerEvents: "none" }, 1.48);

      // 5. Center-out staggered 5-column architectural shutter reveal
      tl.to(
        panels,
        {
          yPercent: -100,
          duration: 0.78,
          ease: "power4.inOut",
          stagger: {
            each: 0.055,
            from: "center",
          },
        },
        1.5
      );

      tl.set(stageRef.current, { opacity: 0 }, 1.76);
    }, overlay);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") skipIntro();
    };
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      ctx.revert();
      document.body.style.overflow = "";
      lenisRef.current?.start();
    };
  }, []);

  if (!mounted) return null;

  return (
    <div
      ref={overlayRef}
      onClick={skipIntro}
      aria-hidden="true"
      className="fixed inset-0 z-[999999] cursor-pointer select-none overflow-hidden"
    >
      {/* 5-Column Architectural Shutter Panels */}
      <div className="absolute inset-0 flex h-full w-full">
        {Array.from({ length: PANEL_COUNT }).map((_, index) => (
          <div
            key={index}
            ref={(el) => {
              panelRefs.current[index] = el;
            }}
            className={`relative h-full flex-1 overflow-hidden bg-[#121210] will-change-transform ${
              index < PANEL_COUNT - 1 ? "border-r border-white/[0.045]" : ""
            }`}
          >
            <div
              className="pointer-events-none absolute inset-0 opacity-[0.035]"
              style={{
                backgroundImage:
                  "radial-gradient(rgba(245,245,242,0.85) 0.5px, transparent 0.5px)",
                backgroundSize: "18px 18px",
              }}
            />
          </div>
        ))}
      </div>

      {/* Center Stage: Symmetric Aperture Emblem & Masked Wordmark */}
      <div
        ref={stageRef}
        className="pointer-events-none relative z-10 flex h-full w-full flex-col items-center justify-center px-6"
      >
        <div className="flex flex-col items-center">
          <svg
            ref={apertureRef}
            width="44"
            height="44"
            viewBox="0 0 42 42"
            fill="none"
            className="mb-5 will-change-transform"
          >
            <circle
              cx="21"
              cy="21"
              r="16.5"
              stroke="#f5f5f2"
              strokeOpacity="0.32"
              strokeWidth="1.2"
            />
            <g stroke="#f5f5f2" strokeWidth="1.25" strokeLinecap="round">
              {APERTURE_BLADES.map((blade, idx) => (
                <line
                  key={idx}
                  x1={blade.x1}
                  y1={blade.y1}
                  x2={blade.x2}
                  y2={blade.y2}
                />
              ))}
            </g>
            <circle
              ref={irisDotRef}
              cx="21"
              cy="21"
              r="2.8"
              fill="#d97745"
            />
          </svg>

          <div className="overflow-hidden py-1">
            <span
              ref={wordmarkRef}
              className="block font-sans text-4xl font-bold tracking-[-0.04em] text-[#f5f5f2] sm:text-6xl will-change-transform"
            >
              Studio<span className="text-[#d97745]">Space.</span>
            </span>
          </div>

          <div className="mt-2.5 overflow-hidden">
            <span
              ref={subtitleRef}
              className="block font-sans text-[11px] font-medium uppercase tracking-[0.18em] text-[#9b9b95] sm:text-xs will-change-transform"
            >
              Creative Studios &amp; Production Spaces
            </span>
          </div>
        </div>

        {/* Minimal Bottom Hairline Progress Rail */}
        <div
          ref={railRef}
          className="absolute inset-x-0 bottom-0 px-6 pb-8 sm:px-10 sm:pb-10"
        >
          <div className="mx-auto w-full max-w-[1240px]">
            <div className="mb-3 flex items-center justify-between text-[11px] font-mono">
              <span
                ref={statusRef}
                className="uppercase tracking-[0.16em] text-[#8f8f89]"
              >
                Loading
              </span>
              <span className="tabular-nums tracking-wider text-[#f5f5f2]/90">
                <span ref={counterRef}>00</span>%
              </span>
            </div>
            <div className="relative h-[1px] w-full overflow-hidden bg-white/12">
              <div
                ref={progressBarRef}
                className="absolute inset-0 bg-[#d97745] will-change-transform"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

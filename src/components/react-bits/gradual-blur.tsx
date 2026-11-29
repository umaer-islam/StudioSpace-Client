"use client";

import React, { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import "./gradual-blur.css";

const useIsomorphicLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

export type GradualBlurCurve = "linear" | "bezier" | "ease-in" | "ease-out" | "ease-in-out";
export type GradualBlurPosition = "top" | "bottom" | "left" | "right";
export type GradualBlurTarget = "parent" | "page";

const CURVES: Record<GradualBlurCurve, (t: number) => number> = {
  linear: (t) => t,
  bezier: (t) => t * t * (3 - 2 * t),
  "ease-in": (t) => t * t,
  "ease-out": (t) => 1 - (1 - t) * (1 - t),
  "ease-in-out": (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2),
};

const DIRECTIONS: Record<GradualBlurPosition, string> = {
  top: "to top",
  bottom: "to bottom",
  left: "to left",
  right: "to right",
};

const clamp01 = (value: number) => Math.min(Math.max(value, 0), 1);

const toLength = (value?: string | number) =>
  typeof value === "number" ? `${value}px` : value;

const toTime = (value?: string | number) =>
  typeof value === "number" ? `${value}s` : value;

const findScroller = (
  container: string | HTMLElement | React.RefObject<HTMLElement | null> | undefined,
  root: HTMLElement,
  target: GradualBlurTarget,
  vertical: boolean
): HTMLElement | Window | null => {
  if (container) {
    if (typeof container === "string") return document.querySelector(container) as HTMLElement | null;
    if (typeof container === "object" && "current" in container) return container.current;
    return container as HTMLElement;
  }
  if (target === "page") return typeof window !== "undefined" ? window : null;
  const parent = root.parentElement;
  if (!parent) return null;
  const scrolls = (node: Element) => {
    const style = getComputedStyle(node);
    return /(auto|scroll|overlay)/.test(vertical ? style.overflowY : style.overflowX);
  };
  const sibling = Array.from(parent.children).find(
    (child) => child !== root && scrolls(child)
  ) as HTMLElement | undefined;
  return sibling || (scrolls(parent) ? parent : null);
};

export interface GradualBlurProps {
  position?: GradualBlurPosition;
  target?: GradualBlurTarget;
  height?: string | number;
  width?: string | number;
  strength?: number;
  layers?: number;
  curve?: GradualBlurCurve;
  exponential?: boolean;
  opacity?: number;
  saturation?: number;
  tint?: string;
  autoHide?: boolean;
  hideInFooter?: boolean;
  container?: string | HTMLElement | React.RefObject<HTMLElement | null>;
  hoverIntensity?: number;
  duration?: number | string;
  easing?: string;
  zIndex?: number;
  className?: string;
  style?: React.CSSProperties;
}

export function GradualBlur({
  position = "bottom",
  target = "parent",
  height = "8rem",
  width,
  strength = 2,
  layers = 8,
  curve = "linear",
  exponential = true,
  opacity = 1,
  saturation = 1,
  tint = "transparent",
  autoHide = false,
  hideInFooter = false,
  container,
  hoverIntensity = 1,
  duration = 0.3,
  easing = "ease-out",
  zIndex = 1000,
  className = "",
  style,
}: GradualBlurProps) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const edge = DIRECTIONS[position] ? position : "bottom";
  const vertical = edge === "top" || edge === "bottom";

  const stack = useMemo(() => {
    const count = Math.min(Math.max(Math.round(layers) || 1, 1), 16);
    const shape = CURVES[curve] || CURVES.linear;
    const maxBlur = Math.max(strength, 0) * 12;
    const level = (u: number) => {
      const t = shape(clamp01(u));
      return maxBlur * (exponential ? (Math.pow(2, 4 * t) - 1) / 15 : t);
    };
    const boost = Math.pow(Math.max(saturation, 0), 1 / count);
    const fade = `${toTime(duration)} ${easing}`;
    const direction = DIRECTIONS[edge];
    const steps: React.CSSProperties[] = [];

    for (let i = 0; i < count; i++) {
      const from = level(i / count);
      const to = level((i + 1) / count);
      const radius = Math.sqrt(Math.max(to * to - from * from, 0));
      // Using pre-computed static blur pixel radii prevents GPU shader recompilation on scroll
      const filter = [
        `blur(${radius.toFixed(2)}px)`,
        boost !== 1 ? `saturate(${boost.toFixed(3)})` : "",
      ]
        .filter(Boolean)
        .join(" ");
      const mask = `linear-gradient(${direction}, transparent ${((i / count) * 100).toFixed(2)}%, #000 ${(((i + 1) / count) * 100).toFixed(2)}%)`;
      steps.push({
        position: "absolute",
        inset: 0,
        borderRadius: "inherit",
        backdropFilter: filter,
        WebkitBackdropFilter: filter,
        maskImage: mask,
        WebkitMaskImage: mask,
        opacity,
        transform: "translate3d(0, 0, 0)",
        WebkitTransform: "translate3d(0, 0, 0)",
        pointerEvents: "none",
      });
    }

    const stops = Array.from({ length: 9 }, (_, k) => {
      const u = k / 8;
      const t = shape(u);
      const alpha = t * t * t * (t * (t * 6 - 15) + 10);
      return `rgba(0, 0, 0, ${alpha.toFixed(3)}) ${(u * 100).toFixed(1)}%`;
    }).join(", ");
    const tintMask = `linear-gradient(${direction}, ${stops})`;
    const wash: React.CSSProperties | null =
      tint && tint !== "transparent"
        ? {
            position: "absolute",
            inset: 0,
            borderRadius: "inherit",
            background: tint,
            maskImage: tintMask,
            WebkitMaskImage: tintMask,
            opacity: "calc(var(--gradual-blur-reveal, 1) * min(var(--gradual-blur-hover, 1), 1))",
            transition: `opacity ${fade}`,
          }
        : null;

    return { steps, wash };
  }, [layers, curve, strength, exponential, saturation, duration, easing, edge, opacity, tint]);

  useIsomorphicLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;
    if (!autoHide && !hideInFooter) {
      root.style.removeProperty("--gradual-blur-reveal");
      root.style.removeProperty("--gradual-blur-footer");
      return undefined;
    }
    const scroller = findScroller(container, root, target, vertical);
    const element = scroller instanceof Element ? scroller : null;
    const start = edge === "top" || edge === "left";

    const update = () => {
      // 1. autoHide logic
      if (autoHide) {
        const page = document.documentElement;
        const offset = element
          ? vertical
            ? element.scrollTop
            : element.scrollLeft
          : vertical
          ? window.scrollY
          : window.scrollX;
        const limit = element
          ? vertical
            ? element.scrollHeight - element.clientHeight
            : element.scrollWidth - element.clientWidth
          : vertical
          ? page.scrollHeight - window.innerHeight
          : page.scrollWidth - window.innerWidth;
        const box = root.getBoundingClientRect();
        const reach = Math.max(vertical ? box.height : box.width, 1);
        const room = start ? offset : limit - offset;
        root.style.setProperty("--gradual-blur-reveal", clamp01(room / reach).toFixed(3));
      } else {
        root.style.removeProperty("--gradual-blur-reveal");
      }

      // 2. hideInFooter logic: disappears smoothly as footer enters viewport
      if (hideInFooter && edge === "bottom") {
        const footer =
          document.getElementById("site-footer") ||
          document.querySelector("footer");
        if (footer) {
          const footerRect = footer.getBoundingClientRect();
          const windowH = window.innerHeight;
          const box = root.getBoundingClientRect();
          const reach = Math.max(box.height, 1);
          const distToFooter = footerRect.top - windowH;

          if (distToFooter <= 0) {
            // Footer is visible in viewport - completely hide blur
            root.style.setProperty("--gradual-blur-footer", "0");
          } else if (distToFooter < reach) {
            // Approaching footer - smoothly fade out
            const ratio = clamp01(distToFooter / reach);
            root.style.setProperty("--gradual-blur-footer", ratio.toFixed(3));
          } else {
            // Safe distance above footer
            root.style.setProperty("--gradual-blur-footer", "1");
          }
        }
      } else {
        root.style.removeProperty("--gradual-blur-footer");
      }
    };

    update();
    const source = element ?? window;
    source.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);

    let footerObserver: IntersectionObserver | null = null;
    if (hideInFooter && typeof IntersectionObserver !== "undefined") {
      const footer =
        document.getElementById("site-footer") ||
        document.querySelector("footer");
      if (footer) {
        footerObserver = new IntersectionObserver(() => update(), {
          threshold: [0, 0.1, 0.25, 0.5, 0.75, 1],
          rootMargin: "250px 0px 0px 0px",
        });
        footerObserver.observe(footer);
      }
    }

    const observer =
      element && typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(update)
        : null;
    if (observer && element) {
      observer.observe(element);
      if (element.firstElementChild) observer.observe(element.firstElementChild);
    }
    return () => {
      source.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
      observer?.disconnect();
      footerObserver?.disconnect();
    };
  }, [autoHide, hideInFooter, container, target, edge, vertical]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root || hoverIntensity === 1) return undefined;
    let frame = 0;
    let inside = false;
    let point: { x: number; y: number } | null = null;

    const check = () => {
      frame = 0;
      if (!point || !root) return;
      const box = root.getBoundingClientRect();
      const now = point.x >= box.left && point.x <= box.right && point.y >= box.top && point.y <= box.bottom;
      if (now === inside) return;
      inside = now;
      root.style.setProperty("--gradual-blur-hover", inside ? String(Math.max(hoverIntensity, 0)) : "1");
    };

    const onMove = (event: PointerEvent) => {
      point = { x: event.clientX, y: event.clientY };
      if (!frame) frame = requestAnimationFrame(check);
    };

    const onLeave = () => {
      point = null;
      inside = false;
      root?.style.setProperty("--gradual-blur-hover", "1");
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      root?.style.removeProperty("--gradual-blur-hover");
    };
  }, [hoverIntensity]);

  const depth = toLength(vertical ? height : (width ?? height));
  const span = vertical && width != null ? toLength(width) : null;

  const rounded = target !== "page" && !span;
  const corner = (a: GradualBlurPosition, b: GradualBlurPosition) =>
    rounded && (edge === a || edge === b) ? "inherit" : undefined;

  const rootStyle: React.CSSProperties = {
    position: target === "page" ? "fixed" : "absolute",
    zIndex,
    pointerEvents: "none",
    opacity: "calc(var(--gradual-blur-reveal, 1) * var(--gradual-blur-footer, 1))",
    transition: "opacity 0.25s ease-out",
    transform: "translate3d(0, 0, 0)",
    WebkitTransform: "translate3d(0, 0, 0)",
    backfaceVisibility: "hidden",
    WebkitBackfaceVisibility: "hidden",
    contain: "paint layout",
    willChange: autoHide || hideInFooter ? "opacity" : undefined,
    borderTopLeftRadius: corner("top", "left"),
    borderTopRightRadius: corner("top", "right"),
    borderBottomLeftRadius: corner("bottom", "left"),
    borderBottomRightRadius: corner("bottom", "right"),
    top: edge === "bottom" ? undefined : 0,
    bottom: edge === "top" ? undefined : 0,
    left: edge === "right" ? undefined : 0,
    right: edge === "left" ? undefined : 0,
    height: vertical ? depth : undefined,
    width: vertical ? (span ?? undefined) : depth,
    marginInline: span ? "auto" : undefined,
    ...style,
  };

  return (
    <div ref={rootRef} className={`gradual-blur ${className}`.trim()} style={rootStyle} aria-hidden="true">
      {stack.steps.map((layer, index) => (
        <div key={index} style={layer} />
      ))}
      {stack.wash && <div style={stack.wash} />}
    </div>
  );
}

export default GradualBlur;

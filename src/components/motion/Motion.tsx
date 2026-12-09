"use client";

/*
 * SpaceGo motion recipes (docs/DESIGN_SYSTEM.md, "Motion"). No library: CSS in
 * globals.css does the animating; these components only decide when.
 *
 * Rules every recipe keeps:
 * - Content renders in full on the server and without JavaScript. Motion is
 *   added after mount, so nothing is ever hidden if a script fails.
 * - Runs once. Never on content already on screen at load (no flash).
 * - Off under prefers-reduced-motion; screen readers get the final text.
 */

import React, { useEffect, useRef, useState } from "react";

function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Mask rise for a page title: the text slides up from behind a clip, once. */
export function MaskRise({ children }: { children: React.ReactNode }) {
  return (
    <span className="sg-mask">
      <span className="sg-mask-line">{children}</span>
    </span>
  );
}

/**
 * Scroll reveal: fades a section up 12px when it scrolls into view. Sections
 * that are already on screen when the page loads are left alone.
 */
export function Reveal({
  as: Tag = "div",
  className,
  children,
  ...rest
}: {
  as?: "div" | "section";
  className?: string;
  children: React.ReactNode;
} & React.HTMLAttributes<HTMLElement>) {
  const ref = useRef<HTMLElement | null>(null);
  const [state, setState] = useState<"idle" | "hidden" | "shown">("idle");

  useEffect(() => {
    const node = ref.current;
    if (!node || prefersReducedMotion() || !("IntersectionObserver" in window)) return;
    // Only hide what starts below the fold; it is off screen, so nothing flickers.
    if (node.getBoundingClientRect().top < window.innerHeight) return;
    setState("hidden");
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setState("shown");
          io.disconnect();
        }
      },
      { rootMargin: "0px 0px -10% 0px" }
    );
    io.observe(node);
    return () => io.disconnect();
  }, []);

  return React.createElement(
    Tag,
    {
      ref,
      className,
      "data-reveal": state === "idle" ? undefined : state,
      ...rest,
    },
    children
  );
}

const easeOutExpo = (t: number) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));

/**
 * Count-up for a real figure inside a label ("700 seats", "2,500 sq ft").
 * Counts the first number from 0 once it is on screen and always ends on the
 * exact text. Labels without a number render as they are.
 */
export function CountUp({ text, durationMs = 640 }: { text: string; durationMs?: number }) {
  const match = /\d[\d,]*/.exec(text);
  const target = match ? Number(match[0].replace(/,/g, "")) : NaN;
  const ref = useRef<HTMLSpanElement | null>(null);
  const [value, setValue] = useState<number | null>(null);

  useEffect(() => {
    const node = ref.current;
    if (!node || !Number.isFinite(target) || target < 10 || prefersReducedMotion()) return;
    let raf = 0;
    const run = () => {
      const start = performance.now();
      const tick = (now: number) => {
        const t = Math.min(1, (now - start) / durationMs);
        setValue(t >= 1 ? null : Math.round(target * easeOutExpo(t)));
        if (t < 1) raf = requestAnimationFrame(tick);
      };
      setValue(0);
      raf = requestAnimationFrame(tick);
    };
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        io.disconnect();
        run();
      }
    });
    io.observe(node);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [target, durationMs]);

  if (!match) return <>{text}</>;
  if (value === null) {
    // At rest (before, after, or without motion): the plain, exact text.
    return (
      <span ref={ref} className="tabular-nums">
        {text}
      </span>
    );
  }
  const shown = text.slice(0, match.index) + value.toLocaleString("en-IN") + text.slice(match.index + match[0].length);
  // While counting, screen readers get the final text, not the moving number.
  return (
    <span ref={ref} className="tabular-nums">
      <span aria-hidden="true">{shown}</span>
      <span className="sr-only">{text}</span>
    </span>
  );
}

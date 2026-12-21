"use client";

import { useEffect, useRef } from "react";
import styles from "./MaterialDots.module.css";

/** Keep the dot field behind the artwork, even when dragging a phone over it. */
export function MaterialDots() {
  const dots = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const field = dots.current;
    const surface = field?.parentElement;
    if (!field || !surface) return;

    const motion = window.matchMedia("(any-hover: hover) and (prefers-reduced-motion: no-preference)");
    let frame = 0;
    let x = 0;
    let y = 0;

    const track = (event: PointerEvent) => {
      if (!motion.matches || event.pointerType === "touch") return;
      x = event.clientX;
      y = event.clientY;
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const rect = field.getBoundingClientRect();
        field.style.setProperty("--dot-x", (x - rect.left) + "px");
        field.style.setProperty("--dot-y", (y - rect.top) + "px");
        field.dataset.active = "";
      });
    };
    const clear = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      delete field.dataset.active;
    };
    surface.addEventListener("pointermove", track, { passive: true });
    surface.addEventListener("pointerleave", clear);
    surface.addEventListener("pointercancel", clear);
    motion.addEventListener("change", clear);
    return () => {
      clear();
      surface.removeEventListener("pointermove", track);
      surface.removeEventListener("pointerleave", clear);
      surface.removeEventListener("pointercancel", clear);
      motion.removeEventListener("change", clear);
    };
  }, []);

  return <span className={styles.dots} aria-hidden="true" ref={dots} />;
}

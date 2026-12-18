"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";

import "./CustomCursor.css";

const cursorQuery = "(hover: hover) and (prefers-reduced-motion: no-preference)";

function subscribeCursor(notify: () => void) {
  const media = window.matchMedia(cursorQuery);
  media.addEventListener("change", notify);
  return () => media.removeEventListener("change", notify);
}

export function CustomCursor() {
  const enabled = useSyncExternalStore(subscribeCursor, () => window.matchMedia(cursorQuery).matches, () => false);
  const [isHovering, setIsHovering] = useState(false);
  const [isVisible, setIsVisible] = useState(false);

  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  const followerSpringConfig = { damping: 28, stiffness: 150, mass: 0.6 };
  const followerX = useSpring(mouseX, followerSpringConfig);
  const followerY = useSpring(mouseY, followerSpringConfig);

  const CIRCLE_SIZE = 10;
  const circleX = useTransform(followerX, (value) => value - CIRCLE_SIZE / 2);
  const circleY = useTransform(followerY, (value) => value - CIRCLE_SIZE / 2);

  useEffect(() => {
    if (!enabled) return;

    const onMouseMove = (e: MouseEvent) => {
      mouseX.set(e.clientX);
      mouseY.set(e.clientY);
      if (!isVisible) setIsVisible(true);
    };

    const onMouseOver = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      const isClickable =
        target.tagName === "A" ||
        target.tagName === "BUTTON" ||
        target.closest("a") ||
        target.closest("button") ||
        target.closest('[data-effect="ripple"][data-ready="true"], .cursor-pointer');

      setIsHovering(!!isClickable);
    };

    const onMouseOut = (event: MouseEvent) => {
      if (!event.relatedTarget) setIsVisible(false);
      setIsHovering(false);
    };

    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseover", onMouseOver);
    window.addEventListener("mouseout", onMouseOut);

    return () => {
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseover", onMouseOver);
      window.removeEventListener("mouseout", onMouseOut);
    };
  }, [enabled, isVisible, mouseX, mouseY]);

  if (!enabled) return null;

  return createPortal(
    <motion.div
      className="custom-cursor custom-cursor__blend"
      style={{
        x: circleX,
        y: circleY,
        visibility: isVisible ? "visible" : "hidden",
      }}
    >
      <motion.svg
        className="custom-cursor__circle"
        width={CIRCLE_SIZE}
        height={CIRCLE_SIZE}
        viewBox="0 0 20 20"
        aria-hidden="true"
        animate={{
          scale: isHovering ? 1.7 : 1,
        }}
        transition={{ type: "spring", stiffness: 250, damping: 25 }}
      >
        <circle cx="10" cy="10" r="9" fill="#fff" />
      </motion.svg>
    </motion.div>,
    document.body
  );
}

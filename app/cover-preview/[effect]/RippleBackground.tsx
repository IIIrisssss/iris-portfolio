import type { RippleBackground } from "./coverEffects";
import type { CoverLayer } from "./coverLayers";
import styles from "./preview.module.css";

export function RippleOverlay({ background, layer }: {
  background: RippleBackground;
  layer: CoverLayer;
}) {
  if (background === "ripple-glide" && layer.id.startsWith("ribbon")) {
    return <span className={styles.ribbonMask} aria-hidden="true"><span data-background-track="light" className={styles.ribbonLight} /></span>;
  }
  if (layer.id !== "wordmark") return null;

  if (background === "ripple-ink") {
    return (
      <span className={styles.inkSpot} aria-hidden="true" />
    );
  }
  if (background === "ripple-print") {
    return (
      <>
        <span className={styles.inkPrint} data-background-track="warm" aria-hidden="true" />
        <span className={styles.inkPrint} data-background-track="cool" aria-hidden="true" />
      </>
    );
  }
  return null;
}

export function playRippleBackground(
  variant: RippleBackground,
  originX: number,
  stage: HTMLDivElement,
  play: (element: HTMLElement, frames: Keyframe[], options: KeyframeAnimationOptions) => void,
) {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const ribbons = stage.querySelectorAll<HTMLElement>('[data-layer^="ribbon-"]');
  ribbons.forEach((ribbon, index) => {
    const delay = index * 135;
    if (variant === "ripple-glide") {
      const light = ribbon.querySelector<HTMLElement>('[data-background-track="light"]');
      if (!light) return;
      const direction = originX < 0.52 ? 1 : -1;
      play(light, reduced
        ? [{ opacity: 0 }, { opacity: 0.75 }, { opacity: 0 }]
        : [
          { opacity: 0, translate: `${(originX - 0.5) * 100 - direction * 10}% 0` },
          { opacity: index ? 0.95 : 0.78, offset: 0.17 },
          { opacity: 0, translate: `${direction * 74}% 0` },
        ], { duration: reduced ? 280 : 920, delay, easing: "cubic-bezier(.18,.62,.32,1)" });
    }
    if (variant === "ripple-echo" && !reduced) {
      // Scale around the bottom edge so the moving layers never uncover a strip.
      play(ribbon, [
        { scale: "1" },
        { scale: "1.025 0.976", offset: 0.23 },
        { scale: index ? "1.042 1.084" : "1.04 1.05", offset: 0.57 },
        { scale: "1.012 1.02", offset: 0.82 },
        { scale: "1" },
      ], { duration: 770, delay, easing: "ease-in-out" });
    }
    if (variant === "ripple-prism") {
      const turn = (index ? -1 : 1) * (originX < 0.5 ? 1 : -1);
      play(ribbon, [
        { filter: "hue-rotate(0deg) saturate(1)" },
        { filter: `hue-rotate(${turn * (index ? 70 : 108)}deg) saturate(1.48)`, offset: 0.46 },
        { filter: "hue-rotate(0deg) saturate(1)" },
      ], { duration: reduced ? 420 : 1360, delay, easing: "ease-in-out" });
    }
  });

  if (variant === "ripple-print") {
    for (const [tone, side] of [["warm", 1], ["cool", -1]] as const) {
      const print = stage.querySelector<HTMLElement>(`[data-background-track="${tone}"]`);
      if (!print) continue;
      const direction = side * (originX < 0.5 ? 1 : -1);
      play(print, reduced
        ? [{ opacity: 0 }, { opacity: 0.7 }, { opacity: 0 }]
        : [
          { opacity: 0, translate: "0 0" },
          { opacity: 0.86, translate: `${direction * 1.65}cqw ${side * 0.45}cqw`, offset: 0.27 },
          { opacity: 0.45, translate: `${direction * -0.34}cqw 0`, offset: 0.74 },
          { opacity: 0, translate: "0 0" },
        ], { duration: reduced ? 310 : 820, delay: 75, easing: "ease-in-out" });
    }
  }
}

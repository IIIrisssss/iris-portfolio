"use client";

import { useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from "react";
import { OptimizedImage } from "@/components/OptimizedImage";
import { COVER_HEIGHT, COVER_LAYER_PATH, COVER_WIDTH, coverLayers, type CoverLayer, type CoverLetter } from "./coverLayers";
import type { CoverEffect, RippleBackground } from "./coverEffects";
import { playRippleBackground, RippleOverlay } from "./RippleBackground";
import styles from "./preview.module.css";

type LetterId = CoverLetter["id"];
type HitMap = { size: number; pixels: Uint8ClampedArray };
type DragOrigin = { pointer: number; x: number; y: number };

const letters = coverLayers.filter((layer): layer is CoverLetter => layer.kind === "letter");
const hitOrder = [...letters].reverse();
const letterById = new Map(letters.map((letter) => [letter.id, letter]));
const spellingOrder = [
  "letter-p", "letter-face", "letter-r", "letter-t", "letter-f", "letter-ring", "letter-l", "letter-i", "letter-star",
] satisfies LetterId[];

function layerCenter({ bounds: [left, top, width, height] }: CoverLayer) {
  return { x: left + width / 2, y: top + height / 2 };
}

function layerDistance(first: CoverLayer, second: CoverLayer) {
  const a = layerCenter(first);
  const b = layerCenter(second);
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function layerStyle(layer: CoverLayer): CSSProperties {
  const [left, top, width, height] = layer.bounds;
  const source = `${COVER_LAYER_PATH}/${layer.id}.webp`;
  return {
    left: `${left / COVER_WIDTH * 100}%`,
    top: `${top / COVER_HEIGHT * 100}%`,
    width: `${width / COVER_WIDTH * 100}%`,
    height: `${height / COVER_HEIGHT * 100}%`,
    "--depth": layer.depth,
    "--art-mask": `url("${source}")`,
  } as CSSProperties;
}

function makeHitMap(image: HTMLImageElement): HitMap | undefined {
  const size = 96;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) return;
  context.drawImage(image, 0, 0, size, size);
  return { size, pixels: context.getImageData(0, 0, size, size).data };
}

export function CoverMotionPreview({ effect, background, className, fallback, loadLayers = true, onRipple }: {
  effect: CoverEffect;
  background?: RippleBackground;
  className?: string;
  fallback?: ReactNode;
  loadLayers?: boolean;
  onRipple?: () => void;
}) {
  const stage = useRef<HTMLDivElement>(null);
  const resetButton = useRef<HTMLButtonElement>(null);
  const layerElements = useRef(new Map<CoverLayer["id"], HTMLDivElement>());
  const animations = useRef(new WeakMap<HTMLElement, Animation>());
  const hitMaps = useRef(new Map<LetterId, HitMap>());
  const loadedLayers = useRef(new Set<CoverLayer["id"]>());
  const queuedTap = useRef<{x:number; y:number} | null>(null);
  const touchOrigin = useRef<{ x: number; y: number } | null>(null);
  const dragOrigin = useRef<DragOrigin | null>(null);
  const [lifted, setLifted] = useState<LetterId | null>(null);
  const [isPeeking, setIsPeeking] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [pulledLetter, setPulledLetter] = useState<LetterId | null>(null);
  const [spelledCount, setSpelledCount] = useState(0);
  const [allLayersLoaded, setAllLayersLoaded] = useState(false);
  const nextLetter = letterById.get(spellingOrder[spelledCount]);
  const hasLetterControls = effect !== "parallax" && effect !== "peek";
  const isReady = !fallback || allLayersLoaded;

  function findLetter(x: number, y: number) {
    return hitOrder.find(({ id, bounds: [left, top, width, height] }) => {
      if (effect === "spell" && spellingOrder.indexOf(id) < spelledCount) return false;
      const sample = hitMaps.current.get(id);
      if (!sample) return false;
      const u = (x - left) / width;
      const v = (y - top) / height;
      if (u < 0 || u >= 1 || v < 0 || v >= 1) return false;
      const index = Math.floor(v * sample.size) * sample.size + Math.floor(u * sample.size);
      return sample.pixels[index * 4 + 3] > 44;
    })?.id ?? null;
  }

  function pointerPosition(event: PointerEvent<HTMLDivElement>) {
    const bounds = event.currentTarget.getBoundingClientRect();
    return {
      x: (event.clientX - bounds.left) / bounds.width,
      y: (event.clientY - bounds.top) / bounds.height,
    };
  }

  function playElement(element: HTMLElement, frames: Keyframe[], options: KeyframeAnimationOptions) {
    animations.current.get(element)?.cancel();
    animations.current.set(element, element.animate(frames, options));
  }

  function playLayer(id: CoverLayer["id"], frames: Keyframe[], options: KeyframeAnimationOptions) {
    const element = layerElements.current.get(id);
    if (!element) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      playElement(element, [{ filter: "brightness(1.18)" }, { filter: "none" }], { duration: 200 });
    } else {
      playElement(element, frames, options);
    }
  }

  function updateBackdropPointer(element: HTMLDivElement, x: number, y: number) {
    if (background === "ripple-depth") {
      element.style.setProperty("--view-x", `${(x - 0.5) * 2}`);
      element.style.setProperty("--view-y", `${(y - 0.5) * 2}`);
    }
    if (background === "ripple-ink") {
      const [left, top, width, height] = coverLayers[0].bounds;
      const inkX = (x * COVER_WIDTH - left) / width;
      const inkY = (y * COVER_HEIGHT - top) / height;
      element.style.setProperty("--ink-x", `${Math.min(1, Math.max(0, inkX)) * 100}%`);
      element.style.setProperty("--ink-y", `${Math.min(0.9, Math.max(0.1, inkY)) * 100}%`);
      element.style.setProperty("--ink-visible", "1");
    }
  }

  function rippleFrom(origin: CoverLetter) {
    const center = layerCenter(origin);
    for (const layer of coverLayers) {
      if (layer.kind === "background") continue;
      const distance = layerDistance(origin, layer);
      const strength = Math.max(0.38, 1 - distance / 1750);
      const side = Math.sign(layerCenter(layer).x - center.x);
      playLayer(layer.id, [
        { translate: "0 0", rotate: "0deg", scale: "1", offset: 0 },
        { translate: `0 ${strength * 1.1}cqw`, rotate: "0deg", scale: "1.055 0.89", offset: 0.17 },
        { translate: `${side * strength * 0.8}cqw ${-strength * 4.1}cqw`, rotate: `${side * 8 * strength}deg`, scale: "0.98 1.07", offset: 0.49 },
        { translate: `0 ${strength * 0.58}cqw`, rotate: `${side * -2 * strength}deg`, scale: "1.02 0.96", offset: 0.78 },
        { translate: "0 0", rotate: "0deg", scale: "1", offset: 1 },
      ], { duration: 660, delay: Math.min(350, distance / 4.4), easing: "ease-in-out" });
    }
  }

  function activateLetter(id: LetterId, fromKeyboard = false) {
    const letter = letterById.get(id);
    if (!letter) return;
    if (effect === "ripple") {
      rippleFrom(letter);
      onRipple?.();
      if (background && stage.current) {
        const origin = layerCenter(letter);
        if (fromKeyboard) updateBackdropPointer(stage.current, origin.x / COVER_WIDTH, origin.y / COVER_HEIGHT);
        playRippleBackground(background, origin.x / COVER_WIDTH, stage.current, playElement);
      }
    }
    if (effect === "pull") {
      playLayer(id, [
        { translate: "0 0" }, { translate: "2.8cqw -1.65cqw", rotate: "6deg" }, { translate: "0 0", rotate: "0deg" },
      ], { duration: 450, easing: "ease-in-out" });
    }
    if (effect === "spell" && spellingOrder.indexOf(id) >= spelledCount) {
      if (id !== nextLetter?.id) {
        playLayer(id, [
          { rotate: "0deg" }, { rotate: "-6deg" }, { rotate: "5deg" }, { rotate: "0deg" },
        ], { duration: 285, easing: "ease-in-out" });
        return;
      }
      setSpelledCount(spelledCount + 1);
      if (fromKeyboard) {
        const following = spellingOrder[spelledCount + 1];
        requestAnimationFrame(() => {
          if (following) layerElements.current.get(following)?.querySelector("button")?.focus();
          else resetButton.current?.focus();
        });
      }
      if (spelledCount + 1 === spellingOrder.length) {
        spellingOrder.forEach((letterId, index) => {
          playLayer(letterId, [
            { translate: "0 0" }, { translate: "0 -1.65cqw" }, { translate: "0 0" },
          ], { duration: 385, delay: 550 + index * 42, easing: "ease-in-out" });
        });
      }
    }
  }

  function pressPointer(event: PointerEvent<HTMLDivElement>) {
    if (!event.isPrimary || event.button !== 0) return;
    if (effect === "ripple" && event.pointerType === "touch" && event.type === "pointerdown") {
      touchOrigin.current = {x: event.clientX, y: event.clientY};
      return;
    }
    if (!isReady) {
      if (effect === "ripple") queuedTap.current = pointerPosition(event);
      return;
    }
    if (!hasLetterControls) {
      movePointer(event);
      return;
    }
    const { x, y } = pointerPosition(event);
    updateBackdropPointer(event.currentTarget, x, y);
    const id = findLetter(x * COVER_WIDTH, y * COVER_HEIGHT);
    if (effect === "lift") {
      if (event.pointerType === "mouse") setLifted(id);
      else setLifted((current) => current === id ? null : id);
      return;
    }
    if (!id) return;
    if (effect === "pull") {
      event.currentTarget.setPointerCapture(event.pointerId);
      dragOrigin.current = { pointer: event.pointerId, x, y };
      setPulledLetter(id);
      setIsDragging(true);
      return;
    }
    activateLetter(id);
  }

  function movePointer(event: PointerEvent<HTMLDivElement>) {
    if (!event.isPrimary || (effect === "ripple" && background === "ripple-echo")) return;
    const { x, y } = pointerPosition(event);
    updateBackdropPointer(event.currentTarget, x, y);

    if (effect === "lift") {
      if (event.pointerType === "mouse") setLifted(findLetter(x * COVER_WIDTH, y * COVER_HEIGHT));
      return;
    }

    if (effect === "pull") {
      const origin = dragOrigin.current;
      if (origin?.pointer !== event.pointerId) return;
      const deltaX = (x - origin.x) * 100;
      const deltaY = (y - origin.y) * (COVER_HEIGHT / COVER_WIDTH) * 100;
      event.currentTarget.style.setProperty("--pull-x", `${Math.tanh(deltaX / 11) * 9}`);
      event.currentTarget.style.setProperty("--pull-y", `${Math.tanh(deltaY / 10) * 7}`);
      return;
    }
    if (effect !== "parallax" && effect !== "peek") return;

    event.currentTarget.style.setProperty("--view-x", `${(x - 0.5) * 2}`);
    event.currentTarget.style.setProperty("--view-y", `${(y - 0.5) * 2}`);

    if (effect === "peek") {
      const faceX = (x - 0.374) * 7;
      const faceY = (y - 0.476) * 7;
      event.currentTarget.style.setProperty("--look-x", `${Math.min(1, Math.max(-1, faceX))}`);
      event.currentTarget.style.setProperty("--look-y", `${Math.min(1, Math.max(-1, faceY))}`);
      setIsPeeking(Math.hypot(faceX, faceY * 0.75) < 1.48);
    }
  }

  function releasePointer(event: PointerEvent<HTMLDivElement>) {
    if (dragOrigin.current?.pointer !== event.pointerId) return;
    dragOrigin.current = null;
    setIsDragging(false);
    event.currentTarget.style.removeProperty("--pull-x");
    event.currentTarget.style.removeProperty("--pull-y");
  }

  function resetPointer() {
    for (const property of ["--view-x", "--view-y", "--look-x", "--look-y", "--ink-visible"]) {
      stage.current?.style.removeProperty(property);
    }
    setLifted(null);
    setIsPeeking(false);
  }

  function restartSpelling() {
    for (const element of layerElements.current.values()) animations.current.get(element)?.cancel();
    setSpelledCount(0);
    requestAnimationFrame(() => layerElements.current.get(spellingOrder[0])?.querySelector("button")?.focus());
  }

  const pulledLayer = pulledLetter ? letterById.get(pulledLetter) : undefined;

  return (
    <>
      <div
        ref={stage}
        className={className ? `${styles.stage} ${className}` : styles.stage}
        data-effect={effect}
        data-background={background}
        data-peeking={isPeeking}
        data-dragging={isDragging}
        data-complete={spelledCount === spellingOrder.length}
        data-ready={isReady}
        onPointerMove={movePointer}
        onPointerDown={pressPointer}
        onPointerUp={event => {
          const start = touchOrigin.current;
          touchOrigin.current = null;
          if (start && Math.hypot(event.clientX - start.x, event.clientY - start.y) < 12) pressPointer(event);
          releasePointer(event);
        }}
        onLostPointerCapture={releasePointer}
        onPointerLeave={(event) => { if (event.pointerType === "mouse") resetPointer(); }}
        onPointerCancel={(event) => { touchOrigin.current = null; releasePointer(event); resetPointer(); }}
      >
        {!isReady && fallback}
        {isReady && <span className="sr-only">作品集封面，彩色立体字母拼成 PORTFOLIO</span>}
        {(loadLayers || allLayersLoaded) && coverLayers.map((layer) => {
          const isLetter = layer.kind === "letter";
          const interactive = hasLetterControls && isLetter;
          const spellIndex = isLetter && effect === "spell" ? spellingOrder.indexOf(layer.id) : -1;
          const isSpelled = spellIndex >= 0 && spellIndex < spelledCount;
          const center = layerCenter(layer);
          const weight = pulledLayer && isLetter
            ? layer.id === pulledLetter ? 1 : Math.max(0, 1 - layerDistance(layer, pulledLayer) / 720) * 0.35
            : 0;
          return (
            <div
              className={styles.layer}
              key={layer.id}
              ref={(element) => {
                if (element) layerElements.current.set(layer.id, element);
                else layerElements.current.delete(layer.id);
              }}
              data-layer={layer.id}
              data-kind={layer.kind}
              data-figma-node={layer.figmaId}
              data-lifted={lifted === layer.id}
              data-pulled={pulledLetter === layer.id}
              data-spelled={isSpelled}
              data-next={nextLetter?.id === layer.id && effect === "spell"}
              style={{
                ...layerStyle(layer),
                "--pull-weight": weight,
                "--slot-x": `${(0.11 + spellIndex * 0.0975 - center.x / COVER_WIDTH) * 100}cqw`,
                "--slot-y": `${(COVER_HEIGHT * 0.122 - center.y) / COVER_WIDTH * 100}cqw`,
              } as CSSProperties}
            >
              <OptimizedImage
                src={`${COVER_LAYER_PATH}/${layer.id}.webp`}
                alt=""
                fill
                unoptimized
                loading="eager"
                fetchPriority={fallback ? "low" : "auto"}
                draggable={false}
                onLoad={interactive || fallback ? (event) => {
                  if (interactive) {
                    const map = makeHitMap(event.currentTarget);
                    if (map) hitMaps.current.set(layer.id, map);
                  }
                  if (fallback) {
                    loadedLayers.current.add(layer.id);
                    if (loadedLayers.current.size === coverLayers.length) {
                      setAllLayersLoaded(true);
                      const tap = queuedTap.current;
                      queuedTap.current = null;
                      if (tap) {
                        const id = findLetter(tap.x * COVER_WIDTH, tap.y * COVER_HEIGHT);
                        if (id) activateLetter(id);
                      }
                    }
                  }
                } : undefined}
              />
              {background && <RippleOverlay background={background} layer={layer} />}
              {interactive && (
                <>
                  {(effect === "lift" || effect === "spell") && <span className={styles.gloss} aria-hidden="true" />}
                  <button
                    type="button"
                    className={styles.letterControl}
                    aria-label={layer.label}
                    aria-pressed={effect === "lift" ? lifted === layer.id : undefined}
                    disabled={!isReady || isSpelled}
                    onFocus={effect === "lift" ? () => setLifted(layer.id) : undefined}
                    onBlur={effect === "lift" ? () => setLifted(null) : undefined}
                    onClick={effect === "lift"
                      ? () => setLifted((current) => current === layer.id ? null : layer.id)
                      : (event) => activateLetter(layer.id, event.detail === 0)}
                  />
                </>
              )}
            </div>
          );
        })}
      </div>
      {effect === "spell" && (
        <div className={styles.spellingControls}>
          <p role="status">{nextLetter ? `下一枚：${nextLetter.label} · ${spelledCount}/9` : "PORTFOLIO 拼好了！"}</p>
          <button ref={resetButton} type="button" disabled={spelledCount === 0} onClick={restartSpelling}>重新开始</button>
        </div>
      )}
    </>
  );
}

"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useInView, useReducedMotion } from "framer-motion";
import { CoverMotionPreview } from "@/app/cover-preview/[effect]/CoverMotionPreview";
import posters from "@/lib/coverPosters.json";
import { heroSlides as slides } from "@/lib/data";
import { useLanguage } from "./LanguageProvider";
import "./HeroSlider.css";

const duration = 5000;

export function HeroSlider() {
  const root = useRef<HTMLElement>(null);
  const swipe = useRef<{x:number; y:number} | null>(null);
  const visible = useInView(root, { amount: 0.15 });
  const reduced = useReducedMotion();
  const { locale } = useLanguage();
  const zh = locale === "zh";
  const [active, setActive] = useState(0);
  const [target, setTarget] = useState(0);
  const [previous, setPrevious] = useState<number | null>(null);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [paused, setPaused] = useState<boolean | null>(null);
  const [coverPainted, setCoverPainted] = useState(false);
  const [failed, setFailed] = useState<number[]>([]);
  const [activity, setActivity] = useState(0);
  const [buffering, setBuffering] = useState(false);
  const pauseMedia = hidden || !visible || (paused ?? !!reduced);
  const hold = pauseMedia || focused || (active === 0 && ((hovered && paused === null) || !coverPainted))
    || active !== target || buffering;

  useEffect(() => {
    const sync = () => setHidden(document.hidden);
    sync();
    document.addEventListener("visibilitychange", sync);
    return () => document.removeEventListener("visibilitychange", sync);
  }, []);

  // A single timer drives navigation. Never cycle through movies off screen.
  useEffect(() => {
    if (hold) return;
    const timer = window.setTimeout(() => setTarget((active + 1) % slides.length), duration);
    return () => window.clearTimeout(timer);
  }, [active, activity, hold]);

  useEffect(() => {
    const video = root.current?.querySelector<HTMLVideoElement>(".is-current video");
    if (!video) return;
    if (pauseMedia) video.pause();
    else video.play().catch((e) => {
      if (e.name === "NotAllowedError") setPaused(true);
    });
    return () => video.pause();
  }, [active, pauseMedia]);

  useEffect(() => {
    if (previous === null) return;
    const timer = window.setTimeout(() => setPrevious(null), 300);
    return () => window.clearTimeout(timer);
  }, [previous]);

  // Keep the current frame on screen until the requested movie is drawable.
  // Fast repeated presses can supersede a pending request without a lock.
  function show(index: number) {
    if (index === active) return;
    setPrevious(reduced ? null : active);
    setBuffering(false);
    setActive(index);
  }

  function select(index: number) {
    setTarget(index);
    if (index === 0 || failed.includes(index)) show(index);
    else if (index === previous) show(index);
  }

  const prev = () => select((target + slides.length - 1) % slides.length);
  const next = () => select((target + 1) % slides.length);
  const first = slides[0];
  const state = (i: number) => i === active ? "is-current" : i === previous ? "is-leaving" : "";

  return (
    <section
      ref={root}
      className="hero-slider"
      aria-roledescription={zh ? "轮播" : "carousel"}
      aria-label={zh ? "精选作品" : "Featured work"}
      onPointerEnter={event => { if (event.pointerType === "mouse") setHovered(true); }}
      onTouchStart={({touches}) => {
        swipe.current = touches.length === 1 ? { x: touches[0].clientX, y: touches[0].clientY } : null;
      }}
      onTouchCancel={() => { swipe.current = null; }}
      onTouchEnd={({changedTouches}) => {
        if (!swipe.current) return;
        const dx = changedTouches[0].clientX - swipe.current.x;
        const dy = changedTouches[0].clientY - swipe.current.y;
        swipe.current = null;
        if (Math.abs(dx) > Math.max(48, 1.6 * Math.abs(dy))) {
          if (dx < 0) next();
          else prev();
        }
      }}
      onPointerLeave={() => setHovered(false)}
      onFocus={(event) => setFocused(event.target.matches(":focus-visible"))}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false);
      }}
      onKeyDown={(event) => {
        if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
        event.preventDefault();
        if (event.key === "ArrowLeft") prev();
        else next();
      }}
    >
      <div className={`hero-slide ${state(0)}`} inert={active !== 0}>
        <div className="hero-interactive-cover">
          <CoverMotionPreview
            effect="ripple"
            background={first.motion}
            className="hero-cover-stage"
            loadLayers={coverPainted && visible && active === 0}
            fallback={
              <picture>
                <source type="image/avif" srcSet={posters.join(", ")} sizes="100vw" />
                <img src={first.src} width={2560} height={1440} alt="Iris’s Portfolio"
                  fetchPriority="high" loading="eager" className="hero-media"
                  ref={(image) => { if (image?.complete) setCoverPainted(true); }}
                  onLoad={() => setCoverPainted(true)} onError={() => setCoverPainted(true)} />
              </picture>
            }
            onRipple={() => setActivity((n) => n + 1)}
          />
        </div>
      </div>
      {slides.map((slide, i) => {
        if (!slide.href || (i !== active && i !== target && i !== previous)) return null;
        return (
          <div key={slide.src} className={`hero-slide ${state(i)}`} inert={active !== i}>
            <Link href={slide.href} prefetch={false} className="hero-media-link"
              aria-label={zh ? `查看项目 ${slide.title}` : `View ${slide.title} project`}>
              {failed.includes(i) ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img className="hero-media" src={slide.src.replace(".mp4", ".png")} alt={slide.title} />
              ) : (
                <video src={slide.src} loop muted playsInline preload="auto" className="hero-media"
                  onLoadedData={() => { if (target === i) show(i); }}
                  onWaiting={() => { if (active === i) setBuffering(true); }}
                  onPlaying={() => { if (active === i) setBuffering(false); }}
                  onError={() => {
                    setFailed((list) => [...list, i]);
                    if (target === i) show(i);
                  }}
                />
              )}
            </Link>
          </div>
        );
      })}
      <div className="hero-nav">
        {[-1, 1].map((direction) => (
          <button type="button" key={direction}
            className={`hero-nav__btn hero-nav__btn--${direction === 1 ? "next" : "prev"}`}
            onClick={direction === 1 ? next : prev}
            aria-label={direction === 1 ? (zh ? "下一张" : "Next slide") : (zh ? "上一张" : "Previous slide")}>
            <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d={direction === 1 ? "M9 5l7 7-7 7" : "M15 5l-7 7 7 7"}
                stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        ))}
      </div>
      <div className="hero-pagination" data-light={active === 0} aria-busy={target !== active}>
        {slides.map((slide, i) => (
          <button type="button" key={slide.src}
            className="hero-indicator" aria-current={i === active ? "true" : undefined}
            data-loading={i === target && (i !== active || buffering)}
            aria-label={zh ? `第 ${i + 1} 张` : `Go to slide ${i + 1}`}
            onClick={() => select(i)}>
            <span className="hero-indicator-track">
              {i === active && !hold && <span key={activity} className="hero-indicator-progress"
                style={{animationDuration: duration + "ms"}} />}
            </span>
          </button>
        ))}
        <button type="button" className="hero-playback"
          aria-label={(paused ?? reduced) ? (zh ? "播放轮播" : "Play slideshow") : (zh ? "暂停轮播" : "Pause slideshow")}
          onClick={() => { setPaused(!(paused ?? reduced)); setFocused(false); }}>
          <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" fill="currentColor">
            <path d={(paused ?? reduced) ? "M4 2l10 6-10 6Z" : "M3 2h3.5v12H3zm6.5 0H13v12H9.5z"} />
          </svg>
        </button>
      </div>
    </section>
  );
}

"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useLanguage } from "@/components/LanguageProvider";
import styles from "./CaseStudyIntro.module.css";

type Playback = "pending" | "playing" | "paused" | "ended" | "unavailable";

const labels = {
  en: { playing: "Pause animation", paused: "Resume animation", ended: "Replay animation" },
  zh: { playing: "暂停动效", paused: "继续播放", ended: "重播动效" },
};

export function CaseStudyIntro({ src }: { src: string }) {
  const { locale } = useLanguage();
  const videoRef = useRef<HTMLVideoElement>(null);
  const pausedByUser = useRef(false);
  const [state, setState] = useState<Playback>("pending");
  const unavailable = state === "unavailable";

  useEffect(() => {
    const video = videoRef.current;
    if (!video || unavailable) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const connection = (navigator as Navigator & {
      connection?: { saveData?: boolean; effectiveType?: string };
    }).connection;

    let visible = false;
    let disposed = false;
    let timer: number | undefined;
    const clearTimer = () => window.clearTimeout(timer);
    const fallback = () => {
      if (!disposed) setState("unavailable");
    };
    // A stalled video must never leave the opening frame over the project.
    const watch = () => {
      clearTimer();
      if (!video.paused) timer = window.setTimeout(fallback, 7000);
    };

    const sync = () => {
      if (connection?.saveData) return fallback();
      if (!visible || document.hidden || reduce.matches) {
        video.pause();
        return;
      }
      if (pausedByUser.current || video.ended) return;
      if (!video.hasAttribute("src")) {
        const small = window.matchMedia("(max-width: 767px)").matches ||
          connection?.effectiveType?.includes("2g") || connection?.effectiveType === "3g";
        video.muted = true;
        video.src = src + (small ? "-1080.mp4" : "-1920.mp4");
      }
      video.play().catch((error) => {
        if (error.name !== "AbortError") fallback();
      });
    };

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    video.addEventListener("waiting", watch);
    video.addEventListener("play", watch);
    video.addEventListener("playing", clearTimer);
    video.addEventListener("pause", clearTimer);
    document.addEventListener("visibilitychange", sync);
    reduce.addEventListener("change", sync);
    observer.observe(video);

    return () => {
      disposed = true;
      clearTimer();
      observer.disconnect();
      reduce.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
      video.removeEventListener("waiting", watch);
      video.removeEventListener("play", watch);
      video.removeEventListener("playing", clearTimer);
      video.removeEventListener("pause", clearTimer);
      video.pause();
      if (video.hasAttribute("src")) {
        video.removeAttribute("src");
        video.load();
      }
    };
  }, [src, unavailable]);

  if (unavailable) return null;

  function toggle() {
    const video = videoRef.current;
    if (!video) return;
    if (!video.paused) {
      pausedByUser.current = true;
      video.pause();
      setState("paused");
    } else {
      pausedByUser.current = false;
      if (video.ended) video.currentTime = 0;
      video.play().catch((error) => {
        if (error.name !== "AbortError") setState("unavailable");
      });
    }
  }

  return (
    <button
      type="button"
      className={styles.intro}
      style={{ "--opening-frame": `url("${src}-start.webp")` } as CSSProperties}
      data-playback={state}
      disabled={state === "pending"}
      aria-label={state === "pending" ? undefined : labels[locale][state]}
      onClick={toggle}
    >
      <video
        ref={videoRef}
        aria-hidden="true"
        preload="none"
        muted
        playsInline
        disablePictureInPicture
        onPlaying={() => setState("playing")}
        onEnded={() => setState("ended")}
        onError={() => setState("unavailable")}
      />
      <span className={styles.control} aria-hidden="true">
        <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
          {state === "ended" ? (
            <path d="M3 4v6h6M3.5 9a9 9 0 1 1 .1 6" stroke="currentColor"
              strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          ) : state === "paused" ? (
            <path d="M6 4v16l14-8z" />
          ) : (
            <path d="M5.5 4h4.5v16H5.5zM14 4h4.5v16H14z" />
          )}
        </svg>
      </span>
    </button>
  );
}

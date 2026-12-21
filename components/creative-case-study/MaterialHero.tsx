"use client";

import { useCaseText } from "./useCaseText";
import { Suspense, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { introMode, markPlayed } from "../folderMotion";
import styles from "./MaterialHero.module.css";

const folder = "/creative/project-06/hero/";
const narrow = "(max-width: 680px)";
const isNarrow = () => window.matchMedia(narrow).matches;

function subscribe(resize: () => void) {
  const media = window.matchMedia(narrow);
  media.addEventListener("change", resize);
  return () => media.removeEventListener("change", resize);
}

function Film({ src, description }: { src: string; description: string }) {
  const t = useCaseText();
  const video = useRef<HTMLVideoElement>(null);
  const requested = useRef<boolean | null>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const el = video.current!;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (introMode() === "still") requested.current = false;
    let visible = false;
    const sync = () => {
      if (visible && !document.hidden && (requested.current ?? !motion.matches)) {
        if (introMode() === "hold") {
          el.preload = "auto";
          return;
        }
        el.play().catch(() => setPlaying(false));
      } else {
        el.pause();
      }
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    observer.observe(el);
    document.addEventListener("iris:land", sync);
    motion.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      observer.disconnect();
      document.removeEventListener("iris:land", sync);
      motion.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
      el.pause();
    };
  }, []);

  function toggle() {
    const el = video.current!;
    requested.current = el.paused;
    if (el.paused) el.play().catch(() => setPlaying(false));
    else el.pause();
  }

  return (
    <div className={styles.frame}>
      <video
        ref={video}
        muted playsInline loop preload="none"
        src={src + ".mp4?v=4"} poster={src + ".webp?v=4"}
        aria-label={description}
        onPlaying={() => { markPlayed(); setPlaying(true); }}
        onPause={() => setPlaying(false)}
      />
      <button type="button" className={styles.control} onClick={toggle}
        aria-label={playing ? t("暂停头图视频", "Pause cover video") : t("播放头图视频", "Play cover video")}>
        <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
          {playing ? <path d="M4 2.5h2.5v11H4zM9.5 2.5H12v11H9.5z" /> : <path d="M4 2 14 8 4 14Z" />}
        </svg>
      </button>
    </div>
  );
}

function Preview() {
  const t = useCaseText();
  const small = useSyncExternalStore(subscribe, isNarrow, () => false);
  const src = folder + (small ? "v7-small" : "v7");
  const description = t("巴西摇滚节转盘和美国常规扫码在 Feed Banner 中展示，随后预览巴西 Lite 常规扫码通知和日本 Pro 夏日金猪任务页弹窗。", "Brazil’s wheel and US scan banners, a Brazilian scan alert and a Japanese reward pop-up.");
  return <Film key={src} src={src} description={description} />;
}

export function MaterialHero() {
  return (
    <div id="material-hero">
      <Suspense fallback={<div className={styles.poster} aria-hidden="true" />}>
        <Preview />
      </Suspense>
    </div>
  );
}

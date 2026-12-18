"use client";

import { useEffect, useRef, useState } from "react";
import { useLanguage } from "./LanguageProvider";
import "./ArtworkViewer.css";

type Item = { image: string; bg?: string };

// Native modal handles focus trapping, Escape, and returning focus to the opener.
export function ArtworkViewer({ items, initial, title, onClose }: {
  items: Item[];
  initial: number;
  title: string;
  onClose: () => void;
}) {
  const { locale } = useLanguage();
  const zh = locale === "zh";
  const dialog = useRef<HTMLDialogElement>(null);
  const touch = useRef<{x: number; y: number} | null>(null);
  const [index, setIndex] = useState(initial);
  const multi = items.length > 1;
  function move(step: number) {
    setIndex(i => (i + step + items.length) % items.length);
  }

  useEffect(() => {
    const el = dialog.current!;
    const top = window.scrollY;
    el.showModal();
    return () => {
      el.close();
      if (window.scrollY !== top) window.scrollTo({top, behavior: "instant"});
    };
  }, []);

  return (
    <dialog className="art-viewer" ref={dialog} aria-label={title} data-single={!multi}
      onClose={(event) => { if (!event.currentTarget.open) onClose(); }}
      onClick={(event) => { if (event.target === event.currentTarget) dialog.current?.close(); }}
      onKeyDown={(event) => {
        if (!multi || (event.key !== "ArrowRight" && event.key !== "ArrowLeft")) return;
        event.preventDefault();
        move(event.key === "ArrowRight" ? 1 : -1);
      }}
      onTouchStart={({ touches }) => {
        touch.current = touches.length === 1 ? {x: touches[0].clientX, y: touches[0].clientY} : null;
      }}
      onTouchCancel={() => { touch.current = null; }}
      onTouchEnd={({ changedTouches }) => {
        if (!touch.current || !multi) return;
        const dx = changedTouches[0].clientX - touch.current.x;
        const dy = changedTouches[0].clientY - touch.current.y;
        if (Math.abs(dx) > Math.max(48, Math.abs(dy) * 1.5)) move(dx > 0 ? -1 : 1);
        touch.current = null;
      }}>
      <button type="button" className="art-viewer-close" aria-label={zh ? "关闭" : "Close"}
        onClick={() => dialog.current?.close()}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" /></svg>
      </button>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="art-viewer-art" src={items[index].image} style={{backgroundColor:items[index].bg}}
        alt={multi ? `${title} ${index + 1}` : title} draggable={false} />
      {multi && (
        <div className="art-viewer-controls">
          <button type="button" aria-label={zh ? "上一张" : "Previous artwork"} onClick={() => move(-1)}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 5-7 7 7 7" /></svg>
          </button>
          <span aria-live="polite">{String(index+1).padStart(2,"0")} / {items.length}</span>
          <button type="button" aria-label={zh ? "下一张" : "Next artwork"} onClick={() => move(1)}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7" /></svg>
          </button>
        </div>
      )}
    </dialog>
  );
}

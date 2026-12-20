"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { useLanguage } from "./LanguageProvider";
import "./ArtworkViewer.css";

type Item = { image: string; bg?: string; alt?: string };
type Point = { x: number; y: number };

// Native modal handles focus trapping, Escape, and returning focus to the opener.
export function ArtworkViewer({ items, initial, title, onClose, wide = false, initialZoom }: {
  items: Item[];
  initial: number;
  title: string;
  onClose: () => void;
  wide?: boolean;
  initialZoom?: Point;
}) {
  const { locale } = useLanguage();
  const zh = locale === "zh";
  const dialog = useRef<HTMLDialogElement>(null);
  const touch = useRef<{x: number; y: number} | null>(null);
  const [index, setIndex] = useState(initial);
  const pane = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(initialZoom);
  const zoomLabel = zoom ? (zh ? "缩小" : "Zoom out") : (zh ? "放大" : "Zoom in");
  const multi = items.length > 1;
  function move(step: number) {
    setZoom(undefined);
    setIndex(i => (i + step + items.length) % items.length);
  }

  const artwork = (
    // eslint-disable-next-line @next/next/no-img-element
    <img className="art-viewer-art" src={items[index].image} style={{backgroundColor:items[index].bg}}
      alt={items[index].alt ?? (multi ? `${title} ${index + 1}` : title)} draggable={false} />
  );

  useLayoutEffect(() => {
    const el = dialog.current!;
    const top = window.scrollY;
    el.showModal();
    return () => {
      el.close();
      if (window.scrollY !== top) window.scrollTo({top, behavior: "instant"});
    };
  }, []);

  useLayoutEffect(() => {
    const view = pane.current;
    if (!view || !zoom) return;
    view.scrollLeft = zoom.x * view.scrollWidth - view.clientWidth / 2;
    view.scrollTop = zoom.y * view.scrollHeight - view.clientHeight / 2;
  }, [zoom]);

  return (
    <dialog className="art-viewer" ref={dialog} aria-label={title} data-single={!multi}
      data-wide={wide} data-zoomed={!!zoom}
      onClose={(event) => { if (!event.currentTarget.open) onClose(); }}
      onClick={(event) => { if (event.target === event.currentTarget) dialog.current?.close(); }}
      onKeyDown={(event) => {
        if (!multi || (event.key !== "ArrowRight" && event.key !== "ArrowLeft")) return;
        event.preventDefault();
        move(event.key === "ArrowRight" ? 1 : -1);
      }}
      onTouchStart={({ touches }) => {
        touch.current = !zoom && touches.length === 1 ? {x: touches[0].clientX, y: touches[0].clientY} : null;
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
      {wide ? (
        <div ref={pane} className="art-viewer-window">
          <button type="button" className="art-viewer-sheet"
            aria-label={zoomLabel}
            onClick={event => {
              const bounds = event.currentTarget.getBoundingClientRect();
              // Centre the part the reader tapped, or the middle for keyboard activation.
              const x = event.detail ? (event.clientX - bounds.left) / bounds.width : 0.5;
              const y = event.detail ? (event.clientY - bounds.top) / bounds.height : 0.5;
              setZoom(zoom ? undefined : { x, y });
            }}>
            {artwork}
          </button>
        </div>
      ) : artwork}
      {multi && (
        <div className="art-viewer-controls">
          <button type="button" aria-label={zh ? "上一张" : "Previous artwork"} onClick={() => move(-1)}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 5-7 7 7 7" /></svg>
          </button>
          <span aria-live="polite">{String(index+1).padStart(2,"0")} / {items.length}</span>
          <button type="button" aria-label={zh ? "下一张" : "Next artwork"} onClick={() => move(1)}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7" /></svg>
          </button>
          {wide && (
            <button type="button" aria-label={zoomLabel}
              onClick={() => setZoom(zoom ? undefined : { x: 0.5, y: 0.5 })}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="10" cy="10" r="7" />
                <path d="m15 15 6 6M7 10h6" />
                {!zoom && <path d="M10 7v6" />}
              </svg>
            </button>
          )}
        </div>
      )}
    </dialog>
  );
}

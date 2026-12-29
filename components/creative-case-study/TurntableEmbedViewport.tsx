"use client";

import { useEffect, useState, type ReactNode } from "react";
import styles from "./TurntableWorkbench.module.css";

export function TurntableEmbedViewport({ embedded, children }: { embedded: boolean; children: ReactNode }) {
  const [frameWidth, setFrameWidth] = useState<number>();
  const [frameHeight, setFrameHeight] = useState<number>();

  useEffect(() => {
    if (!embedded || window.parent === window) return;
    const receive = (event: MessageEvent) => {
      if (event.source !== window.parent) return;
      const allowed = ["https://byliyan.com", "https://www.byliyan.com", "https://iris-portfolio-nu.vercel.app"].includes(event.origin)
        || /^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(event.origin);
      if (!allowed || event.data?.type !== "iris-reskin:frame-size-v1") return;
      const width = event.data.width;
      const height = event.data.height;
      if (typeof height === "number" && Number.isFinite(height) && height >= 200 && height <= 4096) {
        setFrameHeight(Math.round(height));
      }
      if (typeof width === "number" && Number.isFinite(width) && width >= 160 && width <= 4096) {
        setFrameWidth(Math.round(width));
      }
    };
    window.addEventListener("message", receive);
    // This readiness signal contains no data; the parent verifies the origin and frame.
    window.parent.postMessage({ type: "iris-reskin:frame-ready-v1" }, "*");
    return () => window.removeEventListener("message", receive);
  }, [embedded]);

  return (
    <main className={styles.standalonePage} data-workbench-page data-embedded={embedded}
      data-embed-compact={frameWidth !== undefined && frameWidth <= 928}
      data-embed-narrow={frameWidth !== undefined && frameWidth <= 544}
      data-embed-small={frameWidth !== undefined && frameWidth <= 430}
      style={embedded ? { maxWidth: frameWidth, height: frameHeight } : undefined} lang="zh-CN">
      {children}
    </main>
  );
}

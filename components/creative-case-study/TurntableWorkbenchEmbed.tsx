"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useCaseText } from "./useCaseText";
import styles from "./AiReskinCaseStudy.module.css";
import metrics from "./MaterialWorkflowCaseStudy.module.css";

const localWorkbench = "/creative/manekineko-meme/workbench";
const hostedWorkbench = "https://iris-ai-reskin-workbench.vercel.app/creative/manekineko-meme/workbench";

export function TurntableWorkbenchEmbed({ local = false }: { local?: boolean }) {
  const t = useCaseText();
  const href = local ? localWorkbench : hostedWorkbench;
  const frame = useRef<HTMLDivElement>(null);
  const iframe = useRef<HTMLIFrameElement>(null);
  const [near, setNear] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [slow, setSlow] = useState(false);

  const syncFrameWidth = useCallback(() => {
    if (!frame.current || !iframe.current?.contentWindow) return;
    iframe.current.contentWindow.postMessage({ type: "iris-reskin:frame-size-v1", width: frame.current.clientWidth, height: frame.current.clientHeight },
      new URL(href, window.location.href).origin);
  }, [href]);

  useEffect(() => {
    if (!frame.current) return;
    const observer = new ResizeObserver(syncFrameWidth);
    observer.observe(frame.current);
    const onReady = (event: MessageEvent) => {
      if (event.source === iframe.current?.contentWindow && event.origin === new URL(href, window.location.href).origin
        && event.data?.type === "iris-reskin:frame-ready-v1") syncFrameWidth();
    };
    window.addEventListener("message", onReady);
    return () => { observer.disconnect(); window.removeEventListener("message", onReady); };
  }, [href, syncFrameWidth]);

  useEffect(() => {
    if (!frame.current) return;
    // Like the material workbench, mount near the viewport and retain visitor edits.
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      setNear(true);
    }, { rootMargin: "1050px 0px" });
    observer.observe(frame.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!near || loaded) return;
    const timeout = window.setTimeout(() => setSlow(true), 14000);
    return () => window.clearTimeout(timeout);
  }, [near, loaded]);

  return (
    <section className={styles.studioEmbed} aria-labelledby="turntable-workbench-title">
      <header className={styles.boardIntro}>
        <div>
          <p className={styles.boardKicker}>{local ? t("平台体验 · 本地演示", "Platform · Local demo") : t("平台体验", "Platform demo")}</p>
          <h2 id="turntable-workbench-title">
            {t("AI 换肤工作台", "AI Reskin Workbench")}
          </h2>
        </div>
        <a href={href} target="_blank" rel="noopener noreferrer">
          {t("打开完整体验", "Open full version")} <span aria-hidden="true">↗</span>
        </a>
      </header>
      <div ref={frame} className={`${styles.boardPanel} ${metrics.frame} ${styles.studioFrame}`}>
        {near && <iframe ref={iframe} src={`${href}?embed=1`}
          title={t("AI 换肤工作台", "AI Reskin Workbench")} referrerPolicy="no-referrer"
          allow="clipboard-write" onLoad={() => { syncFrameWidth(); setLoaded(true); }} onError={() => setSlow(true)} />}
        {!loaded && <div className={styles.studioLoading}>
          {slow ? <a href={href} target="_blank" rel="noopener noreferrer">{t("加载较慢，单独打开 ↗", "Slow connection · Open in a new tab ↗")}</a>
            : <span role="status">{t("正在载入工作台…", "Loading workspace…")}</span>}
        </div>}
      </div>
    </section>
  );
}

"use client";

import { useCallback, useEffect, useState } from "react";
import { useCaseText } from "./useCaseText";
import s from "./WorkbenchNetwork.module.css";

export function WorkbenchLink({ href, title, material = false }: {
  href: string; title: string; material?: boolean;
}) {
  const t = useCaseText();
  return (
    <a className={s.actions} data-material={material} href={href} target="_blank" rel="noopener noreferrer">
      <small>{t("请连接 🪜 访问", "Connect via VPN")}</small>
      <span>{t("打开完整体验", "Open full version")} <span aria-hidden="true">↗</span></span>
      <span className="sr-only">{t(`（${title}，新窗口）`, ` (${title}, new tab)`)}</span>
    </a>
  );
}

export function useWorkbenchLoad(near: boolean, href: string) {
  const [attempt, setAttempt] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const [slow, setSlow] = useState(false);
  const [offline, setOffline] = useState(false);
  const [ready, setReady] = useState(false);
  const onReady = useCallback(() => setReady(true), []);

  useEffect(() => {
    if (!near || loaded || ready) return;
    const timeout = window.setTimeout(() => setSlow(true), 5000);
    return () => window.clearTimeout(timeout);
  }, [near, loaded, ready, attempt]);

  useEffect(() => {
    if (!near || ready || !href.startsWith("https:")) return;
    // Browsers can fire iframe load even on a network error. Check reachability
    // without reading the external response or sending credentials.
    const controller = new AbortController();
    fetch(href, { method: "HEAD", mode: "no-cors", credentials: "omit",
      referrerPolicy: "no-referrer", signal: controller.signal })
      .catch(() => { if (!controller.signal.aborted) setOffline(true); });
    return () => controller.abort();
  }, [near, href, attempt, ready]);

  return {
    attempt, loaded: ready || (loaded && !offline),
    slow: slow || offline,
    onLoad: () => setLoaded(true),
    onReady,
    reveal: offline ? undefined : onReady,
    onError: () => setOffline(true),
    retry: () => {
      setOffline(false);
      setSlow(false);
      setLoaded(false);
      setReady(false);
      setAttempt(i => i + 1);
    },
  };
}

export function WorkbenchNotice({ retry, reveal, local = false, clips = false }: {
  retry: () => void; reveal?: () => void; local?: boolean; clips?: boolean;
}) {
  const t = useCaseText();
  return (
    <div className={s.notice}>
      <p role="status">{local ? t("本地工作台加载较慢。", "The local workbench is taking longer to load.")
        : t("工作台部署于 Vercel，部分网络环境下可能无法访问。请连接 🪜 后重试。",
          "This workbench is hosted on Vercel. If your network blocks access, try another connection and reload.")}</p>
      <button type="button" onClick={retry}>{t("重新加载", "Retry")}</button>
      {reveal && <button className={s.reveal} type="button" onClick={reveal}>{t("继续查看", "Show workspace")}</button>}
      {clips && <a href="#reskin-clips">{t("观看功能演示", "Watch demos")}</a>}
    </div>
  );
}

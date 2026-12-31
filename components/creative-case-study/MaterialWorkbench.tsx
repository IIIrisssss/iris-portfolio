"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { WorkbenchActions, WorkbenchNotice, useWorkbenchLoad } from "./WorkbenchNetwork";
import { useCaseText } from "./useCaseText";
import layout from "./AiReskinCaseStudy.module.css";
import styles from "./MaterialWorkflowCaseStudy.module.css";

type MaterialWorkbenchProps = {
  id: string;
  title: string;
  step: string;
  purpose: string;
  href: string;
  children: ReactNode;
};

export function MaterialWorkbench({
  id, title, step, purpose, href, children,
}: MaterialWorkbenchProps) {
  const t = useCaseText();
  const frame = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);

  const { attempt, loaded, slow, onLoad, onError, reveal, retry } = useWorkbenchLoad(near, href);
  const poster = "/creative/workbench-posters/" + id;

  useEffect(() => {
    if (!frame.current) return;
    // Mount once so scrolling past an embed preserves the visitor's edits.
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      setNear(true);
    }, { rootMargin: "1050px 0px" });
    observer.observe(frame.current);
    return () => observer.disconnect();
  }, []);

  return (
    <section id={id} className={styles.workbench} aria-labelledby={`${id}-title`}>
      <header className={layout.boardIntro}>
        <div>
          <p className={styles.kicker}>{step}　{purpose}</p>
          <h2 id={`${id}-title`}>{title}</h2>
        </div>
        <WorkbenchActions>
          <a className={styles.open} href={href} target="_blank" rel="noopener noreferrer"
            aria-label={t(`在新窗口打开${title}`, `Open ${title} in a new tab`)}>
            {t("打开", "Open")}<span>{t("完整体验", " full version")}</span> ↗
          </a>
        </WorkbenchActions>
      </header>
      <div className={`${layout.section} ${styles.description}`}>{children}</div>
      <div ref={frame} className={`${layout.boardPanel} ${styles.frame}`}>
        {near && <iframe key={attempt} title={title} src={href} referrerPolicy="no-referrer"
          onLoad={onLoad} onError={onError} />}
        <div className={styles.placeholder} data-ready={loaded}>
          <picture>
            <source media="(max-width: 680px)" srcSet={poster + "-mobile.webp"} />
            <img src={poster + ".webp"} loading="lazy" alt="" />
          </picture>
          {!loaded && (slow
            ? <WorkbenchNotice reveal={reveal} retry={retry} />
            : <span role="status">{t("正在载入工作台…", "Loading workspace…")}</span>)}
        </div>
      </div>
    </section>
  );
}

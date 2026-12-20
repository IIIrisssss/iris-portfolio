"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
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
  const frame = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!frame.current) return;
    // Mount once so scrolling past an embed preserves the visitor's edits.
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      setReady(true);
    }, { rootMargin: "240px 0px" });
    observer.observe(frame.current);
    return () => observer.disconnect();
  }, []);

  return (
    <section id={id} className={styles.workbench} aria-labelledby={`${id}-title`}>
      <p className={styles.kicker}>{step}　{purpose}</p>
      <header className={layout.boardIntro}>
        <h2 id={`${id}-title`}>{title}</h2>
        <a className={styles.open} href={href} target="_blank" rel="noopener noreferrer"
          aria-label={`在新窗口打开${title}`}>
          打开<span>完整体验</span> ↗
        </a>
      </header>
      <div className={`${layout.section} ${styles.description}`}>{children}</div>
      <div ref={frame} className={`${layout.boardPanel} ${styles.frame}`}>
        {ready && <iframe title={title} src={href} loading="lazy" referrerPolicy="no-referrer" />}
      </div>
    </section>
  );
}

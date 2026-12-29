"use client";

import { useEffect, useRef } from "react";
import styles from "./MimiCompanion.module.css";

type MimiWindow = Window & { Mimi?: { setState: (state: string) => void } };

export function MimiReview({ cue }: { cue: string }) {
  const frame = useRef<HTMLIFrameElement>(null);

  function inspect() {
    (frame.current?.contentWindow as MimiWindow | null)?.Mimi?.setState("inspect");
  }

  useEffect(() => { inspect(); }, [cue]);

  return (
    <span className={styles.review} aria-hidden="true">
      <iframe ref={frame} src="/mimi-scan.html" title="Mimi 审核助手" tabIndex={-1} onLoad={inspect} />
    </span>
  );
}

"use client";

import { useCaseText } from "./useCaseText";
import Link from "next/link";
import styles from "./AiReskinCaseStudy.module.css";

const workbenchPath = "/creative/manekineko-meme/workbench";

export function TurntableWorkbenchEmbed() {
  const t = useCaseText();
  return (
    <section className={styles.studioEmbed} aria-labelledby="turntable-workbench-title">
      <header>
        <h2 id="turntable-workbench-title">{t("换肤工作台 · 本地演示", "Reskin workbench · Local demo")}</h2>
        <Link href={workbenchPath} target="_blank">
          {t("打开工作台", "Open workbench")} <span aria-hidden="true">↗</span>
        </Link>
      </header>
      <iframe src={`${workbenchPath}?embed=1`}
        title={t("智能换肤平台", "AI Reskin Platform")} loading="lazy" />
    </section>
  );
}

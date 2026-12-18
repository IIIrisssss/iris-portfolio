import type { ReactNode } from "react";
import styles from "./TurntableStudio.module.css";

export function StageHeading({ title, detail, actions }: { title: string; detail?: string; actions?: ReactNode }) {
  return (
    <header className={styles.stageHeading}>
      <h2>{title}</h2>
      {detail && <p>{detail}</p>}
      {actions && <div className={styles.stageActions}>{actions}</div>}
    </header>
  );
}

export function TurntableStageFrame({ title, detail, actions, children }: {
  title: string;
  detail?: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className={styles.stageFrame} aria-label={title}>
      <StageHeading title={title} detail={detail} actions={actions} />
      <div className={styles.stageContent}>{children}</div>
    </section>
  );
}

import Link from "next/link";
import styles from "./AiReskinCaseStudy.module.css";

const workbenchPath = "/creative/manekineko-meme/workbench";

export function TurntableWorkbenchEmbed() {
  return (
    <section className={styles.studioEmbed} aria-labelledby="turntable-workbench-title">
      <header>
        <h2 id="turntable-workbench-title">转盘换肤工作台</h2>
        <Link href={workbenchPath} target="_blank">打开工作台</Link>
      </header>
      <iframe src={`${workbenchPath}?embed=1`}
        title="智能换肤平台" loading="lazy" />
    </section>
  );
}

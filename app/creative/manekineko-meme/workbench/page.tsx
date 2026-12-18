import { canUseLocalWorkbench } from "@/lib/local-workbench";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TurntableWorkbench } from "@/components/creative-case-study/TurntableWorkbench";
import styles from "@/components/creative-case-study/TurntableWorkbench.module.css";

export const metadata: Metadata = {
  title: "智能换肤平台",
  robots: { index: false, follow: false },
};

export default async function TurntableWorkbenchPage({ searchParams }: PageProps<"/creative/manekineko-meme/workbench">) {
  if (!(await canUseLocalWorkbench())) notFound();

  const { step, embed, country, gameplay } = await searchParams;
  const embedded = embed === "1";
  const initialStep = step === "review" || step === "translation" || step === "preview" || step === "overview" ? step : undefined;

  return (
    <main className={styles.standalonePage} data-workbench-page data-embedded={embedded} lang="zh-CN">
      <TurntableWorkbench showPromptConfig initialGameplay={gameplay === "scan_code_support" ? gameplay : "turn_table"} embedded={embedded} initialStep={initialStep} initialCountry={typeof country === "string" ? country : undefined} />
    </main>
  );
}

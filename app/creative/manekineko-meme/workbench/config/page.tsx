import { canUseLocalWorkbench } from "@/lib/local-workbench";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TurntablePromptEditor } from "@/components/creative-case-study/TurntablePromptEditor";

export const metadata: Metadata = {
  title: "玩法换肤配置 · 本地工作台",
  robots: { index: false, follow: false },
};

export default async function TurntablePromptConfigPage({ searchParams }: PageProps<"/creative/manekineko-meme/workbench/config">) {
  if (!(await canUseLocalWorkbench())) notFound();

  const { group, key, country, gameplay } = await searchParams;
  const selectedGameplay = gameplay === "scan_code_support" ? gameplay : "turn_table";
  return <TurntablePromptEditor key={`${selectedGameplay}/${group ?? ""}/${key ?? ""}/${country ?? ""}`} gameplay={selectedGameplay}
    initialCountry={typeof country === "string" ? country : undefined}
    initialGroup={typeof group === "string" ? group : undefined}
    initialKey={typeof key === "string" ? key : undefined}
  />;
}

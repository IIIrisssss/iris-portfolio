"use client";

import { caseNotes } from "@/lib/caseNotes";
import projectPaths from "@/lib/projectPaths.json";
import { useLanguage } from "../LanguageProvider";

export function CaseSummary({ id, zoom }: { id: string; zoom?: boolean }) {
  const { locale } = useLanguage();
  const note = caseNotes[projectPaths[id as keyof typeof projectPaths]];
  if (!note) return null;
  return (
    <aside className="case-summary">
      <strong>{locale === "zh" ? note.titleZh : note.title}</strong>
      <p>{note[locale]}</p>
      {zoom && <small>{locale === "zh" ? "轻点展板可放大查看" : "Tap any board to zoom in"}</small>}
    </aside>
  );
}

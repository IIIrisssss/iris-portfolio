"use client";

import { useLanguage } from "../LanguageProvider";

export type CaseText = (zh: string, en: string) => string;
const chinese: CaseText = zh => zh;
const english: CaseText = (_, en) => en;

export function useCaseText() {
  return useLanguage().locale === "zh" ? chinese : english;
}

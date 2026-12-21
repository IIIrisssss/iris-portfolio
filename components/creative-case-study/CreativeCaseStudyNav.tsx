"use client";

import { useCaseText } from "./useCaseText";
import { useLanguage } from "../LanguageProvider";
import Link from "next/link";

import { getCreativeProjectNeighbors } from "@/lib/creativeCaseStudies/navigation";

type CreativeCaseStudyNavProps = {
  slug: string;
};

export function CreativeCaseStudyNav({ slug }: CreativeCaseStudyNavProps) {
  const { locale, setLocale } = useLanguage();
  const t = useCaseText();
  const { prev, next } = getCreativeProjectNeighbors(slug);

  if (!prev && !next) {
    return null;
  }

  return (
    <nav className="creative-case-study__pager" aria-label={t("相邻项目", "Adjacent projects")}>
      <button type="button" className="creative-case-study__pager-btn case-language"
        aria-label={t("切换至英文", "Switch to Chinese")} onClick={() => setLocale(locale === "zh" ? "en" : "zh")}>
        {t("EN", "中文")}
      </button>
      {prev ? (
        <Link
          prefetch={false}
          href={`/creative/${prev.slug}`}
          className="creative-case-study__pager-btn creative-case-study__pager-btn--prev"
          aria-label={`${t("上一个项目", "Previous project")} · ${prev.title}`}
        >
          <span className="creative-case-study__pager-arrow" aria-hidden="true">
            ←
          </span>
          <span className="creative-case-study__pager-text">{t("上一个", "Prev")}</span>
        </Link>
      ) : null}
      {next ? (
        <Link
          prefetch={false}
          href={`/creative/${next.slug}`}
          className="creative-case-study__pager-btn creative-case-study__pager-btn--next"
          aria-label={`${t("下一个项目", "Next project")} · ${next.title}`}
        >
          <span className="creative-case-study__pager-text">{t("下一个", "Next")}</span>
          <span className="creative-case-study__pager-arrow" aria-hidden="true">
            →
          </span>
        </Link>
      ) : null}
    </nav>
  );
}

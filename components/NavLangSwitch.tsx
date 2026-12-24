"use client";

import { useLanguage } from "./LanguageProvider";
import "./LanguageToggle.css";

export function NavLangSwitch() {
  const { locale, setLocale } = useLanguage();
  return (
    <div className="language-toggle" data-locale={locale} role="group" aria-label={locale === "zh" ? "语言" : "Language"}>
      <span className="language-toggle__thumb" aria-hidden="true" />
      <button type="button" aria-label="English" lang="en" aria-pressed={locale === "en"} onClick={() => setLocale("en")}>EN</button>
      <button type="button" aria-label="中文" lang="zh" aria-pressed={locale === "zh"} onClick={() => setLocale("zh")}>中</button>
    </div>
  );
}

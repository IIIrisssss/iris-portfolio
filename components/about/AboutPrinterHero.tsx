"use client";

import { useLanguage } from "@/components/LanguageProvider";
import { aboutAssets, getAboutPageData } from "@/lib/aboutPage";
import { Typewriter } from "./printer/Typewriter";
import "./AboutPrinterHero.css";

export function AboutPrinterHero() {
  const { locale } = useLanguage();
  const { profile, copy } = getAboutPageData(locale);
  return (
    <section className="about-print-hero bio-layout-a" aria-label={copy.heroAriaLabel}>
      <div className="about-print-hero__stage bio-stage bio-a">
        <Typewriter zh={locale === "zh"} />
      </div>
      <header className="about-print-hero__text">
        <span className="about-print-hero__role">{profile.role}</span>
        <h1>{locale === "zh" ? profile.name : "Li Yan"}</h1>
        <p>{profile.introduction}</p>
        <p>{profile.summary}</p>
        <a className="about-print-hero__download" href={aboutAssets.resumeHref}
          download={aboutAssets.resumeDownloadName} aria-label={copy.downloadAriaLabel}>
          {copy.downloadLabel} <span aria-hidden="true">↓</span>
        </a>
      </header>
    </section>
  );
}

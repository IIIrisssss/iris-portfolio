"use client";

import { createElement, type CSSProperties } from "react";
import type { CaseStudyConfig } from "@/lib/creativeCaseStudies";
import { resolveCaseStudyBody } from "@/lib/creativeCaseStudies/bodyComponents";
import { OptimizedImage } from "@/components/OptimizedImage";

import { CaseStudyIntro } from "./CaseStudyIntro";
import { CaseSummary } from "./CaseSummary";
import { CreativeCaseStudyBack } from "./CreativeCaseStudyBack";
import { CreativeCaseStudyNav } from "./CreativeCaseStudyNav";

import "./CreativeCaseStudy.css";
import "./sections/worldcup-sections.css";

type CreativeCaseStudyProps = {
  config: CaseStudyConfig;
};

export function CreativeCaseStudy({ config }: CreativeCaseStudyProps) {
  const heroBackground = config.theme.heroBackground;

  const content = (
    <div
      className="creative-case-study"
      style={
        {
          "--case-body-color": config.theme.body,
          "--case-margin-color": config.theme.marginColor ?? "#ffffff",
          "--case-footer-link-color": config.theme.footerLink ?? "#2c2c2c",
        } as CSSProperties
      }
    >
      <CreativeCaseStudyBack />
      <CreativeCaseStudyNav slug={config.slug} />
      <div className="creative-case-study__shell">
        <header
          className={[
            "creative-case-study__hero",
            heroBackground === "white" ? "creative-case-study__hero--white" : "",
          ]
            .filter(Boolean)
            .join(" ")}
          aria-label="Project hero"
        >
          <OptimizedImage
            unoptimized
            src={config.hero.src}
            alt={config.hero.alt}
            width={config.hero.width ?? 3840}
            height={config.hero.height ?? 2160}
            fetchPriority="high"
            loading="eager"
            className="creative-case-study__hero-image"
          />
          {config.hero.intro && (
            <CaseStudyIntro key={config.slug} src={config.hero.intro} />
          )}
        </header>
        <CaseSummary id={config.slug} />

        <div className="creative-case-study__body">
          {createElement(resolveCaseStudyBody(config.slug))}
        </div>
      </div>
    </div>
  );

  return content;
}

"use client";

import Image from "next/image";
import Link from "next/link";
import { useLayoutEffect, useState } from "react";

import { aboutAssets, getAboutPageData, type AboutExperience } from "@/lib/aboutPage";
import { useLanguage } from "@/components/LanguageProvider";

import "./AboutPage.css";
import "./AboutActions.css";

function ExperienceAccordion({
  experience,
  skillsAriaLabel,
  caseLinkLabel,
  draftActions,
}: {
  experience: AboutExperience[];
  skillsAriaLabel: string;
  caseLinkLabel: string;
  draftActions: boolean;
}) {
  const [openId, setOpenId] = useState<string | null>(draftActions ? "bytedance" : null);

  useLayoutEffect(() => {
    if (!draftActions) return;
    const anchor = location.hash.slice(1);
    const owner = experience.find(item => item.projects.some(project =>
      project.caseSlug && anchor === `case-${project.caseSlug}`));
    if (!owner) return;
    setOpenId(owner.id);
    const frame = requestAnimationFrame(() => {
      document.getElementById(anchor)?.scrollIntoView({ block: "start", behavior: "instant" });
    });
    return () => cancelAnimationFrame(frame);
  }, [draftActions, experience]);

  return (
    <div className="about-experience__list">
      {experience.map((item) => {
        const isOpen = openId === item.id;

        return (
          <article
            key={item.id}
            className={`about-experience__item${isOpen ? " is-open" : ""}`}
          >
            <button
              type="button"
              className="about-experience__trigger"
              aria-expanded={isOpen}
              onClick={() => setOpenId(isOpen ? null : item.id)}
            >
              <span className="about-experience__meta">
                <span className="about-experience__company">{item.company}</span>
                <span className="about-experience__role">{item.role}</span>
                <span className="about-experience__period">{item.period}</span>
              </span>

              <span className="about-experience__toggle" aria-hidden="true">
                <span className="about-experience__toggle-icon" />
              </span>
            </button>

            <div className="about-experience__panel" aria-hidden={!isOpen}>
              <div className="about-experience__panel-inner">
                <div className="about-experience__panel-content">
                  {item.projects.map((project) => (
                    <div key={project.title} id={project.caseSlug ? `case-${project.caseSlug}` : undefined}
                      className="about-experience__project">
                      <div className="about-experience__project-heading">
                        <h3 className="about-experience__project-title">
                          {project.title}
                        </h3>
                        {draftActions && project.caseSlug && (
                          <Link className="draft-case-action" href={`/creative/${project.caseSlug}?from=about&case=${project.caseSlug}`}
                            prefetch={false} tabIndex={isOpen ? undefined : -1}
                            aria-label={`${caseLinkLabel} · ${project.title}`}>
                            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" aria-hidden="true"
                              stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                              <path d="M7 17 17 7M7 7h10v10" />
                            </svg>
                            <span className="draft-case-action__hint" aria-hidden="true">
                              {caseLinkLabel === "查看案例" ? "点击跳转项目" : "Open project"}
                            </span>
                          </Link>
                        )}
                      </div>
                      <div className="about-experience__skills" role="group" aria-label={skillsAriaLabel}>
                        {project.skills.map((skill) => (
                          <span key={skill} className="about-experience__skill">
                            {skill}
                          </span>
                        ))}
                      </div>
                      {project.summary && <p className="about-experience__summary">{project.summary}</p>}
                      {!draftActions && project.caseSlug && (
                        <Link className="about-experience__case-link" href={`/creative/${project.caseSlug}`}
                          prefetch={false} tabIndex={isOpen ? undefined : -1}
                          aria-label={`${caseLinkLabel} · ${project.title}`}>
                          {caseLinkLabel} <span aria-hidden="true">↗</span>
                        </Link>
                      )}
                      <ul className="about-experience__highlights">
                        {project.highlights.map((highlight) => (
                          <li key={highlight.label} className="about-experience__highlight">
                            <strong>【{highlight.label}】</strong>{highlight.description}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}

export function AboutPageContent({ detailsOnly = false, draftActions = false }: { detailsOnly?: boolean; draftActions?: boolean }) {
  const { locale } = useLanguage();
  const { copy, profile, education, experience } = getAboutPageData(locale);
  const [photoError, setPhotoError] = useState(false);

  return (
    <div className="about-page">
      <div className="about-page__inner">
        {!detailsOnly && <section className="about-page__section about-hero" aria-label={copy.heroAriaLabel}>
          <div className="about-hero__grid">
            <header className="about-hero__identity">
              <h1 className="about-hero__name">
                <span lang="zh-Hans">{profile.name}</span>{" "}
                <span className="about-hero__romanized" lang="en">{profile.romanizedName}</span>
              </h1>
              <p className="about-hero__role">{profile.role}</p>
            </header>

            <div className="about-hero__photo-wrap">
              {!photoError ? (
                <Image
                  src={aboutAssets.photo}
                  alt={profile.photoAlt}
                  fill
                  preload
                  sizes="(max-width: 639px) 6.25rem, (max-width: 860px) 27vw, 14.25rem"
                  className="about-hero__photo"
                  onError={() => setPhotoError(true)}
                />
              ) : (
                <div className="about-hero__photo-fallback" aria-hidden="true">
                  LY
                </div>
              )}
            </div>

            <div className="about-hero__copy">
              <p className="about-hero__introduction">{profile.introduction}</p>
              <p className="about-hero__summary">{profile.summary}</p>
              <a
                href={aboutAssets.resumeHref}
                className="about-fab"
                download={aboutAssets.resumeDownloadName}
                aria-label={copy.downloadAriaLabel}
              >
                <span className="about-fab__icon" aria-hidden="true">
                  <svg viewBox="0 0 16 16" fill="none">
                    <path
                      d="M8 2v8M8 10l3-3M8 10 5 7"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M3 12v1.5A1.5 1.5 0 0 0 4.5 15h7A1.5 1.5 0 0 0 13 13.5V12"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                    />
                  </svg>
                </span>
                {copy.downloadLabel}
              </a>
            </div>
          </div>
        </section>}

        <section
          className="about-page__section"
          aria-labelledby="about-experience-title"
        >
          <p className="about-page__eyebrow eyebrow">{copy.experienceEyebrow}</p>
          <h2 id="about-experience-title" className="about-page__section-title">
            {copy.experienceTitle}
          </h2>
          <ExperienceAccordion
            experience={experience}
            skillsAriaLabel={copy.skillsAriaLabel}
            draftActions={draftActions}
            caseLinkLabel={locale === "zh" ? "查看案例" : "View case study"}
          />
        </section>

        <section
          className="about-page__section"
          aria-labelledby="about-education-title"
        >
          <p className="about-page__eyebrow eyebrow">{copy.educationEyebrow}</p>
          <h2 id="about-education-title" className="about-page__section-title">
            {copy.educationTitle}
          </h2>
          <div className="about-education__grid">
            {education.map((item) => (
              <article key={item.school} className="about-education__card">
                <h3 className="about-education__school">{item.school}</h3>
                <p className="about-education__degree">{item.degree}</p>
                <p className="about-education__period">{item.period}</p>
              </article>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

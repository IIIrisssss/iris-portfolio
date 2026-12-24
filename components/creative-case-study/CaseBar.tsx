"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { caseNotes } from "@/lib/caseNotes";
import { foldersData } from "@/lib/data";
import { NavLangSwitch } from "../NavLangSwitch";
import { useCaseText } from "./useCaseText";

export function CaseBar({ slug, suffix }: { slug: string; suffix: string }) {
  const t = useCaseText();
  const index = foldersData.findIndex(project => project.id === slug || project.slug === slug);
  const neighbors = [
    { offset: -1, label: t("上一个项目", "Previous project") },
    { offset: 1, label: t("下一个项目", "Next project") },
  ];
  const [open, setOpen] = useState(false);
  const [showTop, setShowTop] = useState(false);
  const root = useRef<HTMLElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const sync = () => {
      const belowFold = window.scrollY > window.innerHeight;
      setShowTop(belowFold);
      if (belowFold) setOpen(false);
    };
    sync();
    window.addEventListener("scroll", sync, { passive: true });
    return () => window.removeEventListener("scroll", sync);
  }, []);

  useEffect(() => {
    if (!open) return;
    const closeOutside = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", closeOutside);
    return () => document.removeEventListener("pointerdown", closeOutside);
  }, [open]);

  function backToTop() {
    window.scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
    trigger.current?.focus({ preventScroll: true });
  }

  return (
    <>
      <nav ref={root} className="creative-case-study__pager" data-case-bar
        aria-label={t("项目导航", "Project navigation")}
        onKeyDown={event => {
          if (event.key !== "Escape" || !open) return;
          event.preventDefault();
          setOpen(false);
          trigger.current?.focus();
        }}>
        {index >= 0 && (
          <div className="case-bar-draft__neighbors">
            {neighbors.map(({ offset, label }) => {
              const project = foldersData[(index + offset + foldersData.length) % foldersData.length];
              const title = t(caseNotes[project.slug]?.titleZh ?? project.title1, `${project.title1} ${project.title2}`);
              return (
                <Link key={offset} href={`/creative/${project.slug}${suffix}`} prefetch={false}
                  aria-label={`${label} · ${title}`} title={`${label} · ${title}`}>
                  <span className="case-bar-draft__chevron" aria-hidden="true" />
                </Link>
              );
            })}
          </div>
        )}
        <NavLangSwitch />
        <button type="button" ref={trigger} className="case-bar-draft__menu"
          aria-label={t("切换项目", "Browse projects")} aria-expanded={open}
          aria-controls="case-bar-projects" onClick={() => setOpen(value => !value)}>
          <span aria-hidden="true" /><span aria-hidden="true" />
        </button>
        <ul id="case-bar-projects" className="case-bar-draft__projects" hidden={!open}>
          {foldersData.map(project => {
            const current = project.id === slug || project.slug === slug;
            return (
              <li key={project.id}>
                <Link href={`/creative/${project.slug}${suffix}`} prefetch={false} aria-current={current ? "page" : undefined}
                  onClick={() => setOpen(false)}>
                  <span className="case-bar-draft__dot" style={{ backgroundColor: project.frontColor }} />
                  <span>{t(caseNotes[project.slug]?.titleZh ?? project.title1, `${project.title1} ${project.title2}`)}</span>
                  {current && <span className="case-bar-draft__check" aria-hidden="true">✓</span>}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      {showTop && (
        <button type="button" className="case-bar-draft__top" onClick={backToTop}
          aria-label={t("回到顶部", "Back to top")} title={t("回到顶部", "Back to top")}>
          <span aria-hidden="true">↑</span>
        </button>
      )}
    </>
  );
}

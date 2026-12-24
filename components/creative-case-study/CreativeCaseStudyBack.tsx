"use client";

import { LogoMark } from "../LogoMark";
import { useCaseText } from "./useCaseText";
import Link from "next/link";
import { useLayoutEffect, useRef, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { canReturn, mountCase, onCasePop, returnToGrid } from "../folderMotion";

type CreativeCaseStudyBackProps = {
  href?: string;
};

export function CreativeCaseStudyBack({
  href = "/#portfolio-folders",
}: CreativeCaseStudyBackProps) {
  const t = useCaseText();
  const back = useRef<HTMLAnchorElement>(null);
  const router = useRouter();
  const pathname = usePathname();
  const [origin, setOrigin] = useState<string | null>(null);
  const fromAbout = !!origin;
  useLayoutEffect(() => {
    const params = new URLSearchParams(location.search);
    const candidate = params.get("from") === "about" ? params.get("case") : null;
    setOrigin(candidate && /^[a-z0-9-]+$/.test(candidate) ? candidate : null);
    mountCase();
    const escape = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey ||
          document.querySelector("dialog[open], [aria-modal=true], :fullscreen") ||
          (e.target instanceof Element && e.target.closest("input,textarea,select,video,[contenteditable=true],[role=slider]"))) return;
      back.current?.click();
    };
    window.addEventListener("keydown", escape);
    window.addEventListener("popstate", onCasePop, true);
    return () => {
      window.removeEventListener("keydown", escape);
      window.removeEventListener("popstate", onCasePop, true);
    };
  }, [pathname]);
  const aboutHref = "/about#case-" + origin;
  const label = fromAbout ? t("返回简历", "Back to About") : t("返回", "Back");
  return (
    <Link ref={back} href={fromAbout ? aboutHref : href} className="creative-case-study__back" aria-label={label} onNavigate={e => {
      if (fromAbout) return;
      if (canReturn() && !location.hash) {
        e.preventDefault();
        returnToGrid(() => router.back());
      }
    }}>
      <LogoMark className="case-bar-draft__brand" />
      <span className="creative-case-study__back-arrow" aria-hidden="true">
        ←
      </span>
      <span className="creative-case-study__back-label">{label}</span>
    </Link>
  );
}

"use client";

import { useCaseText } from "./useCaseText";
import Link from "next/link";
import { useLayoutEffect, useRef } from "react";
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
  useLayoutEffect(() => {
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
  return (
    <Link ref={back} href={href} className="creative-case-study__back" onNavigate={e => {
      if (canReturn() && !location.hash) {
        e.preventDefault();
        returnToGrid(() => router.back());
      }
    }}>
      <span className="creative-case-study__back-arrow" aria-hidden="true">
        ←
      </span>
      {t("返回", "Back")}
    </Link>
  );
}

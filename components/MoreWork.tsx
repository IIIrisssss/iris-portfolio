"use client";

import { motion, useInView, useReducedMotion } from "framer-motion";
import { useRef, useState } from "react";
import { moreWorkGridLayout as items } from "@/lib/data";
import { moreWorkSection } from "@/lib/i18n";
import { useLanguage } from "./LanguageProvider";
import { RevealMask } from "./RevealMask";
import { SectionTitleMark } from "./SectionTitleMark";
import { ArtworkViewer } from "./ArtworkViewer";
import { moreWorkImageMotion } from "@/lib/motion";
import "./MoreWork.css";

function GridCell({ index, label, onOpen }: {index: number; label: string; onOpen: () => void}) {
  const { size, asset, image, bg, fit = "cover" } = items[index];
  const ref = useRef<HTMLButtonElement>(null);
  const near = useInView(ref, { once: true, margin: "420px 0px" });
  const reduced = useReducedMotion();
  return (
    <motion.button type="button" ref={ref} onClick={onOpen}
      aria-label={`${label} ${index + 1}`} aria-haspopup="dialog"
      className={`group relative w-full cursor-zoom-in grid-item-${size === "big" ? "large" : "small"}`}
      data-asset={asset} style={{ order: index + 1 }}
      {...(reduced ? {} : moreWorkImageMotion)}>
      <span className="grid-item-card relative block h-full w-full" style={{ backgroundColor: bg }}>
        {near && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={image} alt="" decoding="async"
            className={`grid-item-image absolute left-0 top-0 grid-item-image--${fit}`} />
        )}
      </span>
    </motion.button>
  );
}

export function MoreWork() {
  const { locale } = useLanguage();
  const copy = moreWorkSection[locale];
  const [selected, setSelected] = useState<number | null>(null);
  return (
    <section className="more-work relative z-0 flex flex-col gap-12 pt-4 md:gap-14 md:pt-8"
      aria-label={copy.ariaLabel}>
      <RevealMask className="reveal-mask--title" delay={0.12}>
        <header className="flex w-full flex-col items-center gap-8 px-[var(--padding)] text-center">
          <h2 className="more-work-title">
            <span className="section-title-mark-more-work">
              <SectionTitleMark title="moreWorks" alt={copy.title} />
            </span>
          </h2>
          <p className="section-subtitle section-subtitle--more-work max-w-[24em] leading-[1.3] text-[var(--color-on-primary)]/70">
            {copy.subtitle}
          </p>
        </header>
      </RevealMask>
      <div className="more-work-grid w-full gap-6 px-6 pb-6 lg:gap-10 lg:px-10">
        {items.map(({ asset }, i) => (
          <GridCell key={asset} index={i} label={locale === "zh" ? "查看作品" : "View artwork"}
            onOpen={() => setSelected(i)} />
        ))}
      </div>
      {selected !== null && <ArtworkViewer items={items} title={copy.title} initial={selected}
        onClose={() => setSelected(null)} />}
    </section>
  );
}

"use client";

import Image from "next/image";
import { Fragment, useState } from "react";
import { boardSets, type BoardSet } from "@/lib/creativeCaseStudies/boardSets";
import { ArtworkViewer } from "@/components/ArtworkViewer";
import { useLanguage } from "@/components/LanguageProvider";
import { CaseStudyIntro } from "./CaseStudyIntro";
import { CaseSummary } from "./CaseSummary";
import { CreativeCaseStudyBack } from "./CreativeCaseStudyBack";
import { CreativeCaseStudyNav } from "./CreativeCaseStudyNav";
import "./CreativeCaseStudy.css";
import styles from "./BoardCaseStudy.module.css";

type BoardCaseStudyProps = { slug: string; series: BoardSet; title: string };

export function BoardCaseStudy({ slug, series, title }: BoardCaseStudyProps) {
  const { locale } = useLanguage();
  const [selected, setSelected] = useState<{
    index: number;
    zoom?: { x: number; y: number };
  } | null>(null);
  const boards = boardSets[series].map(board => ({
    ...board,
    image: `/creative/${series}/frame-${board.frame}.jpg`,
  }));

  return (
    <main className={`creative-case-study ${styles.study}`}>
      <CreativeCaseStudyBack />
      <CreativeCaseStudyNav slug={slug} />
      <h1 className="sr-only">{title}</h1>
      <div className={`creative-case-study__shell ${styles.boards}`}>
        {boards.map(({ frame, image, alt }, index) => {
          const artwork = (
            <button
              key={frame}
              type="button"
              data-frame={frame}
              className={styles.board}
              aria-label={`${locale === "zh" ? "放大查看" : "Enlarge"} · ${index + 1} / ${boards.length} · ${alt}`}
              aria-haspopup="dialog"
              onClick={event => {
                const box = event.currentTarget.getBoundingClientRect();
                // A fit-to-screen lightbox alone would shrink the board on a phone.
                const zoom = box.width < 768 && event.detail ? {
                  x: (event.clientX - box.left) / box.width,
                  y: (event.clientY - box.top) / box.height,
                } : undefined;
                setSelected({ index, zoom });
              }}
            >
              <Image
                src={image}
                alt={alt}
                fill
                unoptimized
                loading={index ? "lazy" : "eager"}
                fetchPriority={index ? "auto" : "high"}
              />
            </button>
          );
          if (index !== 0) return artwork;

          return (
            <Fragment key={frame}>
              <div className={styles.cover}>
                {artwork}
                <div hidden={selected !== null}>
                  <CaseStudyIntro src={`/creative/${series}/intro`} compact />
                </div>
              </div>
              <CaseSummary id={slug} zoom />
            </Fragment>
          );
        })}
      </div>
      {selected !== null && (
        <ArtworkViewer
          items={boards}
          title={title}
          initial={selected.index}
          initialZoom={selected.zoom}
          wide
          onClose={() => setSelected(null)}
        />
      )}
    </main>
  );
}

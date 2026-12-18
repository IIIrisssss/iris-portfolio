"use client";

import { motion, useInView, useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import Link, { useLinkStatus } from "next/link";
import { FolderImage } from "./FolderImage";
import type { CSSProperties } from "react";

import { foldersData, type FolderData } from "@/lib/data";
import { creativeProjectsSection } from "@/lib/i18n";
import { useLanguage } from "./LanguageProvider";
import { RevealMask } from "./RevealMask";
import { SectionTitleMark } from "./SectionTitleMark";
import "./PortfolioFolders.css";
import "./PortfolioFolders.worldcup.css";
import "./PortfolioFolders.osechi.css";
import "./PortfolioFolders.mava.css";
import "./PortfolioFolders.early-creations.css";
import "./PortfolioFolders.manekineko-meme.css";
import "./PortfolioFolders.mobile.css";

/** Panel-Folder-Back — Figma 441.472 × 333.559 (path normalized to viewBox origin) */
const FOLDER_BACK_PATH =
  "M441.472 31.969C441.472 14.313 427.159 0 409.503 0H295.956C291.038 0 286.186 1.135 281.777 3.316L221.348 33.219C216.94 35.401 212.088 36.536 207.169 36.536H32.969C15.313 36.536 1 50.849 1 68.505V301.59C1 319.246 15.313 333.558 32.969 333.558H409.503C427.159 333.558 441.472 319.246 441.472 301.59V31.969Z";

const FolderLink = motion.create(Link);

function NavigationFeedback() {
  const { pending } = useLinkStatus();
  return pending ? <span className="folder-progress" aria-hidden="true" /> : null;
}

export function PortfolioFolders() {
  const { locale } = useLanguage();
  const copy = creativeProjectsSection[locale];

  const reducedMotion = useReducedMotion();
  const [hoveredId, setHoveredId] = useState<FolderData["id"] | null>(null);

  return (
    <section
      id="portfolio-folders"
      className="portfolio-folders-section"
      aria-label={copy.ariaLabel}
    >
      <header className="portfolio-folders-header">
        <RevealMask className="reveal-mask--title" delay={0.12}>
          <h2 className="portfolio-folders-title">
            <span className="section-title-mark-creative">
              <SectionTitleMark title="creativeProjects" alt={copy.title} />
            </span>
          </h2>
        </RevealMask>
        <RevealMask delay={0.18}>
          <p className="portfolio-folders-subtitle section-subtitle section-subtitle--creative">
            {copy.subtitle}
          </p>
        </RevealMask>
      </header>

      <div className="portfolio-folders-grid" onMouseLeave={() => setHoveredId(null)}>
        {foldersData.map((folder, index) => (
          <FolderCard
            key={folder.id}
            data={folder}
            shiftUp={index < 3}
            isHovered={hoveredId === folder.id}
            isDimmed={hoveredId !== null && hoveredId !== folder.id}
            reducedMotion={!!reducedMotion}
            onHoverStart={() => setHoveredId(folder.id)}
            onHoverEnd={() => setHoveredId((current) => (current === folder.id ? null : current))}
          />
        ))}
      </div>
    </section>
  );
}

function FolderCard({
  data,
  shiftUp,
  isHovered,
  isDimmed,
  reducedMotion,
  onHoverStart,
  onHoverEnd,
}: {
  data: FolderData;
  shiftUp: boolean;
  isHovered: boolean;
  isDimmed: boolean;
  reducedMotion: boolean;
  onHoverStart: () => void;
  onHoverEnd: () => void;
}) {
  const card = useRef<HTMLSpanElement>(null);
  const nearby = useInView(card, { once: true, margin: "110px 0px" });
  const [width, setWidth] = useState(0);
  useEffect(() => {
    if (!nearby || !card.current) return;
    const element = card.current;
    const observer = new ResizeObserver(([entry]) => {
      setWidth(Math.ceil(entry.contentRect.width));
    });
    // Small screens show several cards at once. Let the hero fetch first.
    const cover = document.querySelector<HTMLImageElement>(".hero-cover-stage > picture > img");
    const start = () => observer.observe(element);
    if (cover && !cover.complete && window.scrollY === 0 && !location.hash) {
      cover.addEventListener("load", start);
      cover.addEventListener("error", start);
      window.addEventListener("scroll", start, { once: true });
    } else start();
    return () => {
      observer.disconnect();
      cover?.removeEventListener("load", start);
      cover?.removeEventListener("error", start);
      window.removeEventListener("scroll", start);
    };
  }, [nearby]);

  const scale = isHovered ? 1.045 : isDimmed ? 0.98 : 1;
  const style = {
    ...(data.frontColor
      ? ({
          "--folder-front-color": data.frontColor,
          "--folder-back-color": data.backColor ?? data.frontColor,
        } as CSSProperties)
      : {}),
  } as CSSProperties;

  const isWorldcup = data.id === "worldcup-campaign";
  const isOsechi = data.id === "new-year-osechi";
  const isMava = data.id === "mava-social-media";
  const isEarlyCreations = data.id === "early-creations";
  const isManekinekoMeme = data.id === "manekineko-meme";
  const assetBase = isWorldcup
    ? "/folders/worldcup"
    : isOsechi
      ? "/folders/osechi"
      : isMava
        ? "/folders/mava"
        : isEarlyCreations
          ? "/folders/early-creations"
          : isManekinekoMeme
            ? "/folders/manekineko-meme"
            : "/folders/figma-assets";

  return (
    <FolderLink
      href={`/creative/${data.slug}`}
      prefetch={isHovered ? null : false}
      className={[
        "portfolio-folder-button",
        shiftUp ? "portfolio-folder-button--shift-up" : "",
      ]
        .filter(Boolean)
        .join(" ")}
      aria-label={`Open ${data.title1} ${data.title2}`}
      onMouseEnter={onHoverStart}
      onMouseLeave={onHoverEnd}
      onFocus={onHoverStart}
      onBlur={onHoverEnd}
      whileTap={reducedMotion ? undefined : { scale: 0.97 }}
      animate={{ scale: reducedMotion ? 1 : scale, y: isHovered && !reducedMotion ? -4 : 0 }}
      transition={{ type: "spring", stiffness: 330, damping: 32, mass: 0.8 }}
      style={{ ...style, zIndex: isHovered ? 20 : isDimmed ? 1 : 2 }}
    >
      <span className="sr-only">{`${data.title1} ${data.title2}`}</span>

      <span
        ref={card}
        className={[
          "portfolio-folder-wrapper",
          isWorldcup ? "portfolio-folder-wrapper--worldcup" : "",
          isOsechi ? "portfolio-folder-wrapper--osechi" : "",
          data.id === "spring-dango-points" ? "portfolio-folder-wrapper--spring-dango" : "",
          isMava ? "portfolio-folder-wrapper--mava" : "",
          data.id === "mava-social-media" ? "portfolio-folder-wrapper--mava-social-media" : "",
          data.id === "early-creations" ? "portfolio-folder-wrapper--early-creations" : "",
          isManekinekoMeme ? "portfolio-folder-wrapper--manekineko-meme" : "",
        ]
          .filter(Boolean)
          .join(" ")}
      >
        <span className="portfolio-folder-hover-area" />

        <span className="portfolio-folder-container">
          <span className="folder-underlay">
            <span className="folder-layer folder-back">
              <svg
                className="folder-back-svg"
                viewBox="0 0 441.472 333.559"
                fill="none"
                aria-hidden="true"
              >
                <path d={FOLDER_BACK_PATH} fill="var(--folder-back-color, #0D41CF)" />
              </svg>
            </span>

            <span className="folder-layer folder-asset-kong">
              <FolderImage cardWidth={width} src={`${assetBase}/kong.png`} />
            </span>

            {isOsechi ? (
              <span className="folder-layer folder-asset-paperclip folder-asset-paperclip--osechi-back">
                <FolderImage cardWidth={width} src={`${assetBase}/paperclip.png`} />
              </span>
            ) : null}

            <span className="folder-layer folder-asset-horse">
              <FolderImage cardWidth={width} src={`${assetBase}/horse-rider.png`} />
            </span>

            <span className="folder-layer folder-asset-cats">
              <FolderImage cardWidth={width} src={`${assetBase}/cat-stickers.png`} />
            </span>
          </span>

          <span className="folder-layer portfolio-folder-front-frost" aria-hidden="true">
            <span className="portfolio-folder-front-frost__block" aria-hidden="true" />
            <span className="portfolio-folder-front-frost__scene">
              <span className="folder-layer folder-asset-cats folder-asset-cats--frost">
                <FolderImage cardWidth={width} src={`${assetBase}/cat-stickers.png`} />
              </span>
              <span className="folder-layer folder-asset-horse folder-asset-horse--frost">
                <FolderImage cardWidth={width} src={`${assetBase}/horse-rider.png`} />
              </span>
            </span>
            <span className="portfolio-folder-front-frost__tint" aria-hidden="true" />
          </span>

          <span className="folder-layer portfolio-folder-front-glass">
            <span className="portfolio-folder-titles">
              <span className="folder-text-subtitle1">{data.subtitle1 ?? "#2026"}</span>
              <span className="folder-text-title1">{data.title1}</span>
              <span className="folder-text-title2">{data.title2}</span>
              <span className="folder-text-subtitle2">{data.subtitle2 ?? "#TikTok Lite"}</span>
            </span>

            <span className="portfolio-folder-logo">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/folders/figma-assets/folder-logo.svg" alt="" aria-hidden="true" />
            </span>

            {data.id !== "mava-social-media" && !isOsechi ? (
              <span className="folder-asset-paperclip">
                <FolderImage cardWidth={width}
                  src={
                    isWorldcup || isOsechi || isEarlyCreations
                      ? `${assetBase}/paperclip.png`
                      : isManekinekoMeme
                        ? "/folders/early-creations/paperclip.png"
                        : "/folders/paperclip.png?v=3"
                  }
                />
              </span>
            ) : null}

            {isEarlyCreations ? (
              <span className="folder-layer folder-asset-peanut folder-asset-peanut--front">
                <FolderImage cardWidth={width} src={`${assetBase}/peanut.png`} />
              </span>
            ) : null}
          </span>

          {isMava ? (
            <span className="folder-layer folder-sakura-branch" aria-hidden="true">
              <FolderImage cardWidth={width} className="folder-sakura-buds" src={`${assetBase}/crowned-cat-default.png`} />
              <FolderImage cardWidth={width} className="folder-sakura-upper-buds" src={`${assetBase}/crowned-cat-default.png`} />
              {["left", "middle", "right"].map((position) => (
                <span key={position} className={`folder-sakura-bloom folder-sakura-bloom--${position}`}>
                  <FolderImage cardWidth={width} src={`${assetBase}/crowned-cat-hover.png`} />
                </span>
              ))}
            </span>
          ) : !isEarlyCreations && !isManekinekoMeme ? (
            <span className="folder-layer folder-asset-crowned-cat">
              <FolderImage cardWidth={width}
                className="folder-crowned-cat-default"
                src={`${assetBase}/crowned-cat-default.png`}
              />
              {isOsechi ? (
                <span className="folder-gift-open" aria-hidden="true">
                  <FolderImage cardWidth={width} src={`${assetBase}/crowned-cat-hover.png`} />
                </span>
              ) : (
                <FolderImage cardWidth={width}
                  className="folder-crowned-cat-hover"
                  src={`${assetBase}/crowned-cat-hover.png`}
                />
              )}
            </span>
          ) : null}

          {!isEarlyCreations ? (
            <span className="folder-layer folder-asset-peanut">
              {isWorldcup || isManekinekoMeme ? (
                <>
                  <FolderImage cardWidth={width}
                    className="folder-peanut-default"
                    src={`${assetBase}/peanut-default.png`}
                  />
                  <FolderImage cardWidth={width}
                    className="folder-peanut-hover"
                    src={`${assetBase}/peanut-hover.png`}
                  />
                </>
              ) : (
                <FolderImage cardWidth={width} src={`${assetBase}/peanut.png`} />
              )}
            </span>
          ) : null}
        </span>
      </span>
      <NavigationFeedback />
    </FolderLink>
  );
}

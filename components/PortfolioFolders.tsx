"use client";

import { motion, useInView, useReducedMotion } from "framer-motion";
import { canWarmFolder, liftFolder, mountFolders, warmFolder } from "./folderMotion";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import Link, { useLinkStatus } from "next/link";
import { FolderImage } from "./FolderImage";
import Image from "next/image";
import type { CSSProperties } from "react";

import { foldersData, type FolderData } from "@/lib/data";
import { creativeProjectsSection } from "@/lib/i18n";
import { useLanguage } from "./LanguageProvider";
import { BoardCards, BoardSticker } from "./BoardFolderArt";
import { RevealMask } from "./RevealMask";
import { SectionTitleMark } from "./SectionTitleMark";
import "./PortfolioFolders.css";
import "./PortfolioFolders.worldcup.css";
import "./PortfolioFolders.osechi.css";
import "./PortfolioFolders.mava.css";
import "./PortfolioFolders.early-creations.css";
import "./PortfolioFolders.manekineko-meme.css";
import "./PortfolioFolders.upcoming.css";
import "./PortfolioFolders.mobile.css";

/** Panel-Folder-Back — Figma 441.472 × 333.559 (path normalized to viewBox origin) */
const FOLDER_BACK_PATH =
  "M441.472 31.969C441.472 14.313 427.159 0 409.503 0H295.956C291.038 0 286.186 1.135 281.777 3.316L221.348 33.219C216.94 35.401 212.088 36.536 207.169 36.536H32.969C15.313 36.536 1 50.849 1 68.505V301.59C1 319.246 15.313 333.558 32.969 333.558H409.503C427.159 333.558 441.472 319.246 441.472 301.59V31.969Z";

const FolderLink = motion.create(Link);

// Only the home grid borrows artwork. Navigation and detail pages use the original project.
const coverSources: Partial<Record<FolderData["id"], FolderData["id"]>> = {
  "manekineko-meme": "project-06",
  "project-06": "manekineko-meme",
};

const homeFolders = foldersData.map((project) => ({
  project,
  cover: foldersData.find(({ id }) => id === coverSources[project.id]) ?? project,
}));

function NavigationFeedback() {
  const { pending } = useLinkStatus();
  return pending ? <span className="folder-progress" aria-hidden="true" /> : null;
}

export function PortfolioFolders() {
  const { locale } = useLanguage();
  const copy = creativeProjectsSection[locale];

  useLayoutEffect(mountFolders, []);
  const grid = useRef<HTMLDivElement>(null);
  const inRange = useInView(grid, { once: true });
  useEffect(() => {
    if (!inRange || !canWarmFolder()) return;
    // Start the shared renderer alongside route discovery on cold connections.
    void import("./creative-case-study/renderers").catch(() => {});
  }, [inRange]);
  const reducedMotion = useReducedMotion();
  const [hoveredId, setHoveredId] = useState<FolderData["id"] | null>(null);

  useEffect(() => {
    // Returning to a cached home page can append its original fragment twice.
    if (/^(#portfolio-folders){2,}$/.test(window.location.hash)) {
      window.history.replaceState(null, "", "#portfolio-folders");
    }
  }, []);

  return (
    <section
      id="portfolio-folders"
      className="portfolio-folders-section"
      aria-label={copy.ariaLabel}
    >
      <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true">
        <defs>
          <filter id="folder-image-detail" colorInterpolationFilters="sRGB">
            <feConvolveMatrix order="3" kernelMatrix="0 -0.12 0 -0.12 1.48 -0.12 0 -0.12 0" preserveAlpha="true" />
          </filter>
        </defs>
      </svg>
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

      <div ref={grid} className="portfolio-folders-grid" onMouseLeave={() => setHoveredId(null)}>
        {homeFolders.map(({ project, cover }, index) => (
          <FolderCard
            key={project.id}
            project={project}
            cover={cover}
            position={index + 1}
            isHovered={hoveredId === project.id}
            isDimmed={hoveredId !== null && hoveredId !== project.id}
            reducedMotion={!!reducedMotion}
            onHoverStart={() => setHoveredId(project.id)}
            onHoverEnd={() => setHoveredId((current) => (current === project.id ? null : current))}
          />
        ))}
      </div>
    </section>
  );
}

// Keep the original screenshots intact. Each viewport follows the phone bezel.
const feedPhones = [
  { name: "scan", width: 220, height: 420, x: 24, y: 32, w: 166, h: 348 },
  { name: "wheel", width: 620, height: 1114, x: 54, y: 27, w: 500, h: 1055 },
  { name: "deals", width: 440, height: 782, x: 69, y: 40, w: 337, h: 710 },
];

function FeedPhones() {
  return feedPhones.map(({ name, width, height, x, y, w, h }) => (
    <span aria-hidden="true" key={name} className={`folder-layer feed-phone feed-phone--${name}`}
      style={{ aspectRatio: `${w} / ${h}` }}>
      <Image src={`/folders/feed-${name}.png`} alt="" draggable={false} unoptimized
        width={width} height={height} style={{
          width: `${100 * width / w}%`, height: "auto",
          left: `${-100 * x / w}%`, top: `${-100 * y / h}%`,
        }} />
    </span>
  ));
}

function LiveMimi() {
  const [enabled, setEnabled] = useState(false);
  useEffect(() => {
    const media = matchMedia("(hover: hover) and (pointer: fine)");
    const sync = () => setEnabled(media.matches);
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);
  return enabled ? (
    <iframe className="folder-mimi-live" src="/mimi.html?embed=1&cover=1"
      tabIndex={-1} aria-hidden="true" title="Mimi" />
  ) : null;
}

function FolderCard({
  project,
  cover,
  position,
  isHovered,
  isDimmed,
  reducedMotion,
  onHoverStart,
  onHoverEnd,
}: {
  project: FolderData;
  cover: FolderData;
  position: number;
  isHovered: boolean;
  isDimmed: boolean;
  reducedMotion: boolean;
  onHoverStart: () => void;
  onHoverEnd: () => void;
}) {
  const card = useRef<HTMLSpanElement>(null);
  const nearby = useInView(card, { once: true, margin: "110px 0px" });
  const visible = useInView(card, { amount: .5 });
  useEffect(() => {
    if ((!visible && !isHovered) || !canWarmFolder()) return;
    // Let the folder artwork finish first. A quick scroll skips the posters.
    const timer = window.setTimeout(() => warmFolder(project, isHovered), isHovered ? 70 : 360);
    return () => clearTimeout(timer);
  }, [isHovered, visible, project]);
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
    ...(cover.frontColor
      ? ({
          "--folder-front-color": cover.frontColor,
          "--folder-back-color": cover.backColor ?? cover.frontColor,
        } as CSSProperties)
      : {}),
  } as CSSProperties;

  const isWorldcup = cover.id === "worldcup-campaign";
  const isOsechi = cover.id === "new-year-osechi";
  const isMava = cover.id === "mava-social-media";
  const isEarlyCreations = cover.id === "early-creations";
  const isManekinekoMeme = cover.id === "manekineko-meme";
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
      href={`/creative/${project.slug}`}
      prefetch={nearby && canWarmFolder()}
      onNavigate={() => {
        const link = card.current?.closest("a");
        if (link) liftFolder(link, project);
      }}
      className={[
        "portfolio-folder-button",
        position <= 3 ? "portfolio-folder-button--shift-up" : "",
      ]
        .filter(Boolean)
        .join(" ")}
      aria-label={`Open ${project.title1} ${project.title2}`}
      onMouseEnter={onHoverStart}
      onMouseLeave={onHoverEnd}
      onFocus={onHoverStart}
      onBlur={onHoverEnd}
      whileTap={reducedMotion ? undefined : { scale: 0.97 }}
      animate={{ scale: reducedMotion ? 1 : scale, y: isHovered && !reducedMotion ? -4 : 0 }}
      transition={{ type: "spring", stiffness: 330, damping: 32, mass: 0.8 }}
      style={{ ...style, zIndex: isHovered ? 20 : isDimmed ? 1 : 2 }}
    >
      <span className="sr-only">{`${project.title1} ${project.title2}`}</span>

      <span
        ref={card}
        className={[
          "portfolio-folder-wrapper",
          cover.previewArt ? "portfolio-folder-wrapper--upcoming" : "",
          cover.boardSet ? "portfolio-folder-wrapper--boards" : "",
          cover.boardSet ? `portfolio-folder-wrapper--${cover.boardSet}` : "",
          isWorldcup ? "portfolio-folder-wrapper--worldcup" : "",
          isOsechi ? "portfolio-folder-wrapper--osechi" : "",
          cover.id === "spring-dango-points" ? "portfolio-folder-wrapper--spring-dango" : "",
          isMava ? "portfolio-folder-wrapper--mava" : "",
          isMava ? "portfolio-folder-wrapper--mava-social-media" : "",
          isEarlyCreations ? "portfolio-folder-wrapper--early-creations" : "",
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

            {cover.boardSet ? (
              nearby && <BoardCards series={cover.boardSet} />
            ) : cover.previewArt ? (
              <span className="folder-sheets" aria-hidden="true">
                <span className="folder-sheet folder-sheet--front">
                  <Image src="/folders/ai-workbench.png" width={1440} height={900} unoptimized alt="" draggable={false} />
                </span>
              </span>
            ) : isManekinekoMeme ? (
              <FeedPhones />
            ) : (
              <>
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
              </>
            )}
          </span>

          <span className="folder-layer portfolio-folder-front-frost" aria-hidden="true">
            <span className="portfolio-folder-front-frost__block" aria-hidden="true" />
            {isManekinekoMeme ? (
              <span className="portfolio-folder-front-frost__scene">
                <FeedPhones />
              </span>
            ) : !cover.previewArt && !cover.boardSet && (
              <span className="portfolio-folder-front-frost__scene">
                <span className="folder-layer folder-asset-cats folder-asset-cats--frost">
                  <FolderImage cardWidth={width} src={`${assetBase}/cat-stickers.png`} />
                </span>
                <span className="folder-layer folder-asset-horse folder-asset-horse--frost">
                  <FolderImage cardWidth={width} src={`${assetBase}/horse-rider.png`} />
                </span>
              </span>
            )}
            <span className="portfolio-folder-front-frost__tint" aria-hidden="true" />
          </span>

          <span className="folder-layer portfolio-folder-front-glass">
            <span className="portfolio-folder-titles">
              <span className="folder-text-subtitle1">{project.subtitle1 ?? "#2026"}</span>
              <span className="folder-text-title1">{project.title1}</span>
              <span className="folder-text-title2">{project.title2}</span>
              <span className="folder-text-subtitle2">{project.subtitle2 ?? "#TikTok Lite"}</span>
            </span>

            <span className="portfolio-folder-logo">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/folders/figma-assets/folder-logo.svg" alt="" aria-hidden="true" />
            </span>

            {!isMava && !isOsechi && cover.boardSet !== "looppp" ? (
              <span className="folder-asset-paperclip">
                <FolderImage cardWidth={width}
                  src={
                    isWorldcup || isOsechi || isEarlyCreations
                      ? `${assetBase}/paperclip.png`
                      : isManekinekoMeme || cover.previewArt || cover.boardSet === "appliance-monsters"
                        ? "/folders/early-creations/paperclip.png"
                        : "/folders/paperclip.png?v=3"
                  }
                />
              </span>
            ) : null}

            {nearby && cover.boardSet && <BoardSticker series={cover.boardSet} />}

            {isEarlyCreations ? (
              <span className="folder-layer folder-asset-peanut folder-asset-peanut--front">
                <FolderImage cardWidth={width} src={`${assetBase}/peanut.png`} />
              </span>
            ) : null}
          </span>

          {cover.previewArt ? (
            <span className="folder-layer folder-preview-mark">
              <Image src={cover.previewArt} width={180} height={180} unoptimized alt="" draggable={false} />
              {visible && !reducedMotion && <LiveMimi />}
            </span>
          ) : isMava ? (
            <span className="folder-layer folder-sakura-branch" aria-hidden="true">
              <FolderImage cardWidth={width} className="folder-sakura-buds" src={`${assetBase}/crowned-cat-default.png`} />
              <FolderImage cardWidth={width} className="folder-sakura-upper-buds" src={`${assetBase}/crowned-cat-default.png`} />
              {["left", "middle", "right"].map((position) => (
                <span key={position} className={`folder-sakura-bloom folder-sakura-bloom--${position}`}>
                  <FolderImage cardWidth={width} src={`${assetBase}/crowned-cat-hover.png`} />
                </span>
              ))}
            </span>
          ) : !isEarlyCreations && !isManekinekoMeme && !cover.boardSet ? (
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

          {isManekinekoMeme ? (
            <span className="folder-layer workflow-duo">
              <Image src="/folders/workflow-duo.png" width={328} height={297} alt="" draggable={false} unoptimized />
            </span>
          ) : !isEarlyCreations && !cover.previewArt && !cover.boardSet ? (
            <span className="folder-layer folder-asset-peanut">
              {isWorldcup ? (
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

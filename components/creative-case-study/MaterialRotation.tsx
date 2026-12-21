"use client";

import { useCaseText } from "./useCaseText";
import Image from "next/image";
import { MaterialDots } from "./MaterialDots";
import { useInView, useReducedMotion } from "framer-motion";
import { useCallback, useEffect, type CSSProperties, useRef, useState, type PointerEvent, type RefObject } from "react";
import { createSlottedPhoneLayers } from "@/public/creative/project-06/feed-banner-studio/banner.js";
import { parseBackground } from "@/public/creative/project-06/feed-banner-studio/background-css.js";
import { defaultPalette } from "@/public/creative/project-06/feed-banner-studio/palette.js";
import styles from "./MaterialRotation.module.css";

const folder = "/creative/project-06/rotation/";
const fixed = "br-rock-06";
const slides = [
  { wheel: "br-rock-08", label: "第 1 次刷到转盘", english: "First appearance" },
  { clip: "feed-1545", author: "vida.de.gato", caption: "Só mais cinco minutinhos 😸", likes: "32,4 mil", comments: "352", shares: "967" },
  { clip: "feed-51506", author: "mar.azul", caption: "Só o som das ondas. #mar", likes: "16,2 mil", comments: "104", shares: "531" },
  { wheel: "br-rock-05", label: "第 2 次刷到转盘", english: "Second appearance" },
  { clip: "feed-41865", author: "cafezinho", caption: "Pra começar bem o dia ☕", likes: "8.416", comments: "98", shares: "124" },
  { clip: "feed-49878", author: "luzes.da.rua", caption: "A cidade vista de cima.", likes: "51,8 mil", comments: "608", shares: "1.023" },
  { wheel: "br-rock-07", label: "第 3 次刷到转盘", english: "Third appearance" },
  { clip: "feed-12171", author: "na.cozinha", caption: "Capricha no queijo!", likes: "19,3 mil", comments: "237", shares: "560" },
  { clip: "feed-10428", author: "minha.rotina", caption: "Suco de laranja na hora.", likes: "7.219", comments: "86", shares: "107" },
] as const;

type Post = Extract<(typeof slides)[number], { clip: string }>;
type Layers = Awaited<ReturnType<typeof createSlottedPhoneLayers>>;
const slideTime = 560;
const wrap = (n: number) => (n + slides.length) % slides.length;

function loadPhone() {
  return createSlottedPhoneLayers({
    assetRoot: "/creative/project-06/feed-banner-studio/assets",
    backgroundURL: folder + "br-rock.webp",
    backgroundStyle: parseBackground("#10001e"),
    iconURL: folder + "br-coin.png",
    colors: defaultPalette("dark", "slotted", "#ff5e1c"),
    copy: {
      title: "Gire a roleta pra ganhar\nR$120",
      benefit: "Jogue agora mesmo",
      subtitle: "Oferta por tempo limitado",
      cancel: "Não tenho interesse",
      primary: "Jogar agora",
    },
  });
}

function Layer({ image }: { image: HTMLCanvasElement }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    ref.current?.getContext("2d")?.drawImage(image, 0, 0);
  }, [image]);
  return <canvas className={styles.layer} ref={ref} width={image.width} height={image.height} />;
}

// The Brazilian batch stores a square matte on the left and straight RGB
// on the right. Use the same luminance weights as the workbench.
function wheelDecoder(target: CanvasRenderingContext2D) {
  const { width, height } = target.canvas;
  const packed = Object.assign(document.createElement("canvas"), { width: width * 2, height });
  const source = packed.getContext("2d", { willReadFrequently: true, alpha: false })!;
  const pixels = target.createImageData(width, height);
  const out = pixels.data;
  const stride = width * 4;
  return (video: HTMLVideoElement) => {
    source.drawImage(video, 0, 0, packed.width, height);
    const data = source.getImageData(0, 0, packed.width, height).data;
    for (let y = 0; y < height; y++) {
      let dest = y * stride;
      for (let mask = 2 * dest, end = mask + stride; mask < end; mask += 4, dest += 4) {
        const rgb = mask + stride;
        out[dest] = data[rgb];
        out[dest + 1] = data[rgb + 1];
        out[dest + 2] = data[rgb + 2];
        out[dest + 3] = (54 * data[mask] + 183 * data[mask + 1] + 19 * data[mask + 2] + 128) >> 8;
      }
    }
    target.putImageData(pixels, 0, 0);
  };
}

// Ordinary posts use one media clock for both phones, so a late decode
// cannot introduce a different frame or a different swipe on one side.
function Stream({ name, region, playing, rewind, master, cue, advance, blocked }: {
  name: string;
  region: RefObject<HTMLElement | null>;
  playing: boolean;
  rewind: boolean;
  master: boolean;
  cue: () => void;
  advance: () => void;
  blocked: () => void;
}) {
  const player = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const video = player.current!;
    const surfaces = region.current!.querySelectorAll<HTMLCanvasElement>('canvas[data-clip="' + name + '"]');
    const targets = Array.from(surfaces, canvas => canvas.getContext("2d")!);
    const decode = name.startsWith("br-rock-") ? wheelDecoder(targets[0]) : null;
    function draw() {
      if (video.readyState < 2) return;
      if (decode) decode(video);
      else for (const target of targets) target.drawImage(video, 0, 0, target.canvas.width, target.canvas.height);
    }
    let handle = 0;
    let alive = true;
    const drawFrame = () => {
      if (!alive) return;
      draw();
      handle = video.requestVideoFrameCallback(drawFrame);
    };
    if (typeof video.requestVideoFrameCallback === "function") {
      handle = video.requestVideoFrameCallback(drawFrame);
    } else {
      video.addEventListener("timeupdate", draw);
    }
    video.addEventListener("loadeddata", draw);
    video.addEventListener("seeked", draw);
    draw();
    return () => {
      alive = false;
      if (handle) video.cancelVideoFrameCallback(handle);
      video.removeEventListener("loadeddata", draw);
      video.removeEventListener("seeked", draw);
      video.removeEventListener("timeupdate", draw);
      video.pause();
    };
  }, [name, region]);

  useEffect(() => {
    const video = player.current!;
    if (!playing) {
      video.pause();
      if (rewind && video.currentTime > 0) video.currentTime = 0;
      return;
    }
    let alive = true;
    video.muted = true;
    video.play().catch(error => {
      if (alive && error.name !== "AbortError") blocked();
    });
    return () => { alive = false; };
  }, [playing, rewind, blocked]);

  return (
    <video className={styles.stream} aria-hidden="true" muted playsInline preload="auto"
      ref={player} src={folder + name + ".mp4"}
      onTimeUpdate={event => {
        const v = event.currentTarget;
        if (master && playing && v.duration - v.currentTime <= .76) cue();
      }}
      onEnded={master && playing ? advance : undefined}
      onError={master ? blocked : undefined} />
  );
}

function PostOverlay({ post }: { post: Post }) {
  return (
    <div className={styles.post} lang="pt-BR">
      <div className={styles.rail}>
        <span className={styles.avatar}>{post.author[0]}</span>
        <svg viewBox="0 0 24 24"><path d="M12 22C9 19 1 14 1 7.8A5.9 5.9 0 0 1 12 5a5.9 5.9 0 0 1 11 2.8C23 14 15 19 12 22Z"/></svg>
        {post.likes}
        <svg viewBox="0 0 24 24"><path fillRule="evenodd" d="M22 10.5C22 17 14 22 10 23l1-4C5 19 1 15 1 10.5a10.5 9 0 0 1 21 0ZM5.3 10a1.3 1.3 0 1 0 2.6 0 1.3 1.3 0 1 0-2.6 0Zm5 0a1.3 1.3 0 1 0 2.6 0 1.3 1.3 0 1 0-2.6 0Zm5 0a1.3 1.3 0 1 0 2.6 0 1.3 1.3 0 1 0-2.6 0Z" /></svg>
        {post.comments}
        <svg viewBox="0 0 24 24"><path d="M12 7V2l11 9-11 9v-5C7 15 4 16 1 21 1 11 6 8 12 7Z"/></svg>
        {post.shares}
        <span className={styles.disc} />
      </div>
      <div className={styles.caption}>
        <b>@{post.author}</b>
        <span>{post.caption}</span>
        <span>♫　Som original · {post.author}</span>
      </div>
    </div>
  );
}

function SwipeHand({ active }: { active: boolean }) {
  return (
    <div className={styles.hand} aria-hidden="true" data-swiping={active}>
      <Image src={folder + "swipe-hand-filled.png"} alt="" width={64} height={64}
        loading="eager" draggable={false} />
    </div>
  );
}

export function MaterialRotation() {
  const t = useCaseText();
  const area = useRef<HTMLElement>(null);
  // Do not fetch four secondary videos in competition with the opening
  // film. Start decoding just before the comparison can start playing.
  const nearby = useInView(area, { once: true, amount: 0.22 });
  const inView = useInView(area, { amount: 0.35 });
  const reduced = useReducedMotion();
  const [layers, setLayers] = useState<Layers | null>(null);
  const [failed, setFailed] = useState(false);
  const [play, setPlay] = useState<boolean | null>(null);
  const [visible, setVisible] = useState(true);
  const [index, setIndex] = useState(0);
  const [step, setStep] = useState(0);
  const [hand, setHand] = useState(false);
  const [offset, setOffset] = useState<number | null>(null);
  const drag = useRef<{ y: number; pointer: number } | null>(null);
  const enabled = play ?? !reduced;
  const running = enabled && inView && visible && !!layers;
  const current = wrap(index + step);
  const slide = slides[current];
  const panels = [wrap(index - 1), index, wrap(index + 1)];
  const blocked = useCallback(() => setPlay(false), []);

  useEffect(() => {
    const update = () => setVisible(!document.hidden);
    update();
    document.addEventListener("visibilitychange", update);
    return () => document.removeEventListener("visibilitychange", update);
  }, []);

  useEffect(() => {
    if (!nearby) return;
    let valid = true;
    loadPhone().then(result => { if (valid) setLayers(result); })
      .catch(() => { if (valid) setFailed(true); });
    return () => { valid = false; };
  }, [nearby]);

  useEffect(() => {
    if (!step) return;
    const timer = window.setTimeout(() => {
      setIndex(wrap(index + step));
      setStep(0);
      setHand(false);
    }, slideTime);
    return () => window.clearTimeout(timer);
  }, [step, index]);

  function move(direction: 1 | -1, manual = false) {
    if (step || drag.current) return;
    if (manual) {
      setPlay(true);
      setHand(false);
    }
    if (reduced) setIndex(wrap(index + direction));
    else setStep(direction);
  }

  function startDrag(event: PointerEvent<HTMLDivElement>) {
    if (!event.isPrimary || event.button !== 0 || step || !layers) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { y: event.clientY, pointer: event.pointerId };
    setOffset(0);
    setHand(false);
  }
  function endDrag(event: PointerEvent<HTMLDivElement>) {
    if (drag.current?.pointer !== event.pointerId) return;
    const dy = event.clientY - drag.current.y;
    drag.current = null;
    setOffset(null);
    if (event.type === "pointerup" && Math.abs(dy) > 24) move(dy < 0 ? 1 : -1, true);
  }

  return (
    <figure className={styles.demo} ref={area} style={{ "--slide": slideTime + "ms" } as CSSProperties}>
      <MaterialDots />
      <div className={styles.pair}>
        {[t("单条重复投放", "Repeated creative"), t("多条轮换投放", "Rotating creative")].map((label, side) => (
          <div className={styles.column} key={label}>
            <h3>{label}</h3>
            <div className={styles.device}>
              <div className={styles.screen} tabIndex={0} role="group"
                aria-label={label + t("，上下滑动或使用方向键同步切换两台手机", ". Swipe or use arrow keys to move both phones together.")}
                onPointerDown={startDrag}
                onPointerMove={event => {
                  if (drag.current?.pointer !== event.pointerId) return;
                  const max = event.currentTarget.clientHeight;
                  setOffset(Math.max(-max, Math.min(max, event.clientY - drag.current.y)));
                }}
                onPointerUp={endDrag} onPointerCancel={endDrag} onLostPointerCapture={endDrag}
                onKeyDown={event => {
                  if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
                  event.preventDefault();
                  move(event.key === "ArrowUp" ? 1 : -1, true);
                }}>
                <div className={styles.track} aria-hidden="true"
                  style={{ transform: "translate3d(0,calc(" + (-(1 + step) * 100) + "% + " + (offset ?? 0) + "px),0)",
                    transition: offset !== null || !step ? "none" : undefined }}>
                  {panels.map(i => {
                    const item = slides[i];
                    return "wheel" in item ? (
                      <div className={styles.panel} key={i}>
                        {layers && <Layer image={layers.feed} />}
                        <canvas data-clip={side ? item.wheel : fixed} className={styles.wheel} width={480} height={480} />
                      </div>
                    ) : (
                      <div className={styles.panel} key={i}>
                        <canvas data-clip={item.clip} className={styles.footage} width={450} height={800} />
                        <PostOverlay post={item} />
                      </div>
                    );
                  })}
                </div>
                {layers && <Layer image={layers.navigation} />}
                {!layers && <span className={styles.loading}>{failed ? t("暂时无法加载预览", "Preview unavailable") : t("正在加载动效…", "Loading motion…")}</span>}
              </div>
              {nearby && !reduced && <SwipeHand active={hand && running && offset === null} />}
            </div>
          </div>
        ))}
      </div>
      {nearby && panels.flatMap(i => {
        const item = slides[i];
        const sources = "wheel" in item ? [item.wheel, fixed] : [item.clip];
        return sources.map((name, n) => (
          <Stream key={i + ":" + name} name={name} region={area}
            master={n === 0 && current === i} playing={running && current === i && offset === null}
            rewind={!step && i !== current} blocked={blocked}
            cue={() => setHand(true)} advance={() => move(1)} />
        ));
      })}
      <div className={styles.controls}>
        <button type="button" disabled={!layers} onClick={() => setPlay(!enabled)}
          aria-label={enabled ? t("暂停双机演示", "Pause both feeds") : t("播放双机演示", "Play both feeds")}>
          <svg viewBox="0 0 18 18" fill="currentColor" aria-hidden="true">
            <path d={enabled ? "M4 3h3.5v12H4zm6.5 0H14v12h-3.5z" : "M5 2.5L15 9 5 15.5Z"} />
          </svg>
        </button>
        <div className={styles.playhead} aria-live={enabled ? "off" : "polite"}>
          <span>{"wheel" in slide ? t(slide.label, slide.english) : t("日常视频", "Feed video ") + (current % 3) + " / 2"}</span>
          <div aria-hidden="true">
            {slides.map((post, i) => (
              <i key={i} data-wheel={"wheel" in post} data-current={i === current} />
            ))}
          </div>
        </div>
        <button type="button" disabled={!layers} onClick={() => move(1, true)} aria-label={t("两台手机同步上滑", "Swipe both feeds up")}>
          <svg viewBox="0 0 20 20" stroke="currentColor" strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M4 9l6-6 6 6M10 3v14" />
          </svg>
        </button>
      </div>
      <figcaption>{t("巴西摇滚节转盘 · 两次曝光之间穿插两条短视频，播放间隔和互动数据仅作示意。", "Brazil rock festival wheel · Two clips separate each appearance. Timing and engagement figures are illustrative.")}</figcaption>
    </figure>
  );
}

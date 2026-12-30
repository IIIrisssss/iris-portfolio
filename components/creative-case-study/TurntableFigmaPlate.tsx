"use client";

import { useEffect, useRef, useState } from "react";
import { Artwork, assetSource, assetUrl, type Asset } from "./TurntableWorkbenchAssets";
import type { ReviewScene } from "./TurntableReviewData";
import { colorChannels } from "./TurntableTrials";
import { paint } from "./TurntablePackageColors";

const cold: [string, string][] = [
  ["Banner01BgGradientStartColor", "#fc930b"], ["Banner01BgGradientEndColor", "#ed7709"],
  ["Banner02BgGradientStartColor", "#b80900"], ["Banner02BgGradientEndColor", "#f44922"],
];
const reflow: [string, string][] = [
  ["ReflowBigCardTextColorScheme", "#ffffff"], ["ReflowBigCardHighlightColor", "#f4e115"],
];

const imageCache = new Map<string, Promise<HTMLImageElement>>();

function loadImage(url: string): Promise<HTMLImageElement> {
  const existing = imageCache.get(url);
  if (existing) return existing;
  const pending = new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = url;
  });
  imageCache.set(url, pending);
  void pending.catch(() => imageCache.delete(url));
  return pending;
}

type PlateProps = { scene: ReviewScene; asset: Asset; part: number };

export function TurntableFigmaPlate(props: PlateProps) {
  const { scene, asset, part } = props;
  if (scene.id === "reflow" && part === 1) {
    return <>
      <div style={{position:"absolute",inset:0,clipPath:"polygon(0 0,100% 0,100% 100%,0 100%,0 57.2%,12% 57.2%,12% 60%,74% 60%,74% 57.2%,0 57.2%)"}}>
        <Artwork asset={{ ...asset, id: asset.id + "-clean" }}/>
      </div>
      {reflow.map(([key, fallback], index) => {
        const change = scene.changes?.[key];
        const color = change && paint(change.value, key);
        return <span key={key} aria-hidden="true" style={{
          position: "absolute", inset: 0, pointerEvents: "none",
          backgroundColor: color || fallback, opacity: color ? (change.opacity ?? 100) / 100 : 1,
          maskImage: `url("${assetUrl(`review-page-br-mask-reflow-1-${index}`)}")`,
          maskMode: "luminance", maskSize: "100% 100%", maskRepeat: "no-repeat",
        }}/>;
      })}
    </>;
  }
  if (!scene.id.startsWith("cold")) return <Artwork asset={asset}/>;
  return <ColdFigmaPlate {...props}/>;
}

const width = 780;
const height = 1688;

function ColdFigmaPlate({ scene, asset, part }: PlateProps) {
  const settings = JSON.stringify(cold.slice(part * 2, part * 2 + 2).map(([key, original]) => {
    const change = scene.changes?.[key];
    const next = change && colorChannels(paint(change.value,key));
    const from = colorChannels(original);
    return next && from ? next.slice(0,3).map((value,i) => (value - from[i]) * (change.opacity ?? 100) / 100) : null;
  }));
  const url = assetSource(asset);
  const canvas = useRef<HTMLCanvasElement>(null);
  const prepared = useRef<Promise<ColdPlatePixels> | undefined>(undefined);
  const [rendered, setRendered] = useState(false);

  useEffect(() => {
    prepared.current = undefined;
    setRendered(false);
  }, [url, scene.id, part]);

  useEffect(() => {
    const output = canvas.current;
    const deltas: (number[] | null)[] = JSON.parse(settings);
    if (!output || !deltas.some(Boolean)) return;
    let active = true;
    let frame = 0;
    prepared.current ??= prepareColdPlate(output, url, scene.id, part);
    void prepared.current.then(({ ctx, base, patch, weights, top }) => {
      if (!active) return;
      frame = requestAnimationFrame(() => {
        const [first, last] = deltas;
        for (let i = 0, pixel = 0; i < base.length; i += 4, pixel++) {
          const a = first ? weights[0][pixel] : 0;
          const b = last ? weights[1][pixel] : 0;
          for (let c = 0; c < 3; c++) {
            patch.data[i + c] = base[i + c] + a * (first?.[c] ?? 0) + b * (last?.[c] ?? 0);
          }
        }
        ctx.putImageData(patch, 0, top);
        setRendered(true);
      });
    }).catch(() => {});
    return () => { active = false; cancelAnimationFrame(frame); };
  }, [url, scene.id, part, settings]);

  const ready = settings !== "[null,null]" && rendered;
  return <>
    {!ready && <Artwork asset={asset}/>}
    <canvas ref={canvas} aria-hidden="true" style={{display:ready ? "block" : "none",width:"100%",height:"100%"}}/>
  </>;
}

type ColdPlatePixels = {
  ctx: CanvasRenderingContext2D;
  base: Uint8ClampedArray;
  patch: ImageData;
  weights: Float32Array[];
  top: number;
};

async function prepareColdPlate(output: HTMLCanvasElement, url: string, scene: string, part: number): Promise<ColdPlatePixels> {
  const [image, ...masks] = await Promise.all([
    loadImage(url),
    ...[0, 1].map(index => loadImage(assetUrl(`review-page-br-mask-${scene}-${part}-${part * 2 + index}`))),
  ]);
  // The two Figma plates place their ribbons in these fixed row ranges.
  const [top, bottom] = part === 0 ? [582, 887] : [780, 1039];
  const rows = bottom - top;
  output.width = width;
  output.height = height;
  const ctx = output.getContext("2d");
  const scratch = document.createElement("canvas");
  scratch.width = width;
  scratch.height = rows;
  const maskContext = scratch.getContext("2d", { willReadFrequently: true });
  if (!ctx || !maskContext) throw Error("Canvas unavailable");
  ctx.drawImage(image, 0, 0, width, height);
  const patch = ctx.getImageData(0, top, width, rows);
  const base = new Uint8ClampedArray(patch.data);
  const weights = masks.map(mask => {
    maskContext.clearRect(0, 0, width, rows);
    maskContext.drawImage(mask, 0, top, width, rows, 0, 0, width, rows);
    const source = maskContext.getImageData(0, 0, width, rows).data;
    return Float32Array.from({ length: width * rows }, (_, pixel) => {
      const i = pixel * 4;
      return base[i + 3] ? Math.min(1, source[i] / base[i + 3]) : 0;
    });
  });
  return { ctx, base, patch, weights, top };
}

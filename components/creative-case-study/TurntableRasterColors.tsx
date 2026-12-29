import { useEffect, useRef } from "react";
import { paint } from "./TurntablePackageColors";
import type { ReviewScene } from "./TurntableReviewData";
import { frame } from "./TurntableSceneLayout";
import { colorChannels } from "./TurntableTrials";
import { assetSource, type Asset } from "./TurntableWorkbenchAssets";

type Swatch = { box: [number, number, number, number]; from: number[]; to: number[]; surround: number[]; sampleX?: number; solid?: boolean };

function swatches(scene: ReviewScene, sourceBox?: Swatch["box"]): Swatch[] {
  const patches: Swatch[] = [];
  function add(key: string | undefined, box: Swatch["box"], source: string, background: string, options?: Pick<Swatch, "sampleX" | "solid">) {
    const change = key ? scene.changes?.[key] : undefined;
    if (!change?.value) return;
    const from = colorChannels(source);
    const surround = colorChannels(background);
    const color = colorChannels(paint(change.value, key, change.opacity));
    if (!from || !color || !surround) return;
    const opacity = (change.opacity ?? 100) / 100;
    patches.push({ box, from, surround, ...options, to: color.slice(0, 3).map((value, i) => surround[i] + opacity * (value - surround[i])) });
  }

  if (scene.id === "taskEntry" && scene.markedBrPreview) {
    const amount = scene.regions?.find(region => region.ink === "BannerCardTextColor");
    if (amount) {
      const [x,y,w,h] = amount.box;
      const [left,top,width,height] = sourceBox ?? [0,0,100,100];
      add("BannerCardTextColor", [(x-left)*100/width,(y-top)*100/height,w*100/width,h*100/height],
        "#fff61b", "#641813", { sampleX: (23/3.9-left)/width });
    }
    return patches;
  }

  if (scene.id === "reflow") {
    // The Figma card has baked text. Tint the glyphs without replacing its
    // typeface, copy, line breaks or surrounding illustration.
    const titleKey = "ReflowBigCardTextColorScheme";
    const titleBackground = { sampleX: 338 / 390 };
    add(titleKey, frame(48, 368, 292, 28), "#000000", "#ffd365", titleBackground);
    add(titleKey, frame(145, 396, 195, 26), "#000000", "#ffd365", titleBackground);
    add(titleKey, frame(102, 161, 109, 19), "#000000", "#ffce84", { sampleX: 211 / 390 });
    add(titleKey, frame(102, 183, 111, 17), "#806b49", "#ffd48d", { sampleX: 214 / 390 });
    add(titleKey, frame(55, 489, 270, 19), "#b38322", "#f8bb30", { sampleX: 330 / 390 });
    add("ReflowBigCardHighlightColor", frame(48, 398, 96, 25), "#d82e34", "#ffd365", titleBackground);
    return patches;
  }

  if (scene.id === "taskMulti" && scene.market === "jp") {
    const box = (key: string) => scene.regions?.find(region => region.bg === key)?.box;
    for (const [key, from, surround, solid] of [
      ["cardBgColor", "#efb01d", "#ffffff", true],
      ["cardRewardColor", "#d82e34", "#efb01d", false],
      ["cardBtnBgColor", "#ffffff", "#efb01d", false],
      ["cardBtnTextColor", "#b7820d", "#ffffff", false],
    ] as const) {
      const region = box(key);
      if (region) add(key, region, from, surround, { solid });
    }
    return patches;
  }

  for (const region of scene.regions ?? []) {
    const { box, bg, ink, accent } = region;
    const palette = (key?: string) => paint(scene.palette?.find(field => field.key === key)?.value ?? null, key);
    const paper = bg ? palette(bg) || region.base : "#fafafa";
    if (bg) add(bg, box, paper, "#fafafa");
    if (accent) add(accent, box, palette(accent), paper);
    if (ink) {
      const [x, y, w, h] = box;
      const textBox: Swatch["box"] = bg ? [x + w * .12, y + h * .15, w * .76, h * .7] : box;
      add(ink, textBox, palette(ink) || region.color || "#181818", paper);
    }
  }
  return patches;
}

export function TurntableRasterColors({ scene, className, asset, sourceBox }: {
  scene: ReviewScene; className: string; asset?: Asset; sourceBox?: Swatch["box"];
}) {
  const output = useRef<HTMLCanvasElement>(null);
  const originalRef = useRef<{ source: string; pixels: Promise<ImageData> } | undefined>(undefined);
  const source = assetSource(asset ?? scene.preview);
  const settings = JSON.stringify(swatches(scene, sourceBox));

  useEffect(() => {
    const canvas = output.current;
    const patches: Swatch[] = JSON.parse(settings);
    if (!canvas || !patches.length) return;
    if (originalRef.current?.source !== source) {
      const image = new Image();
      image.src = source;
      const pixels = image.decode().then(() => {
        const ratio = Math.min(1, 900 / image.naturalWidth);
        const originalCanvas = document.createElement("canvas");
        originalCanvas.width = Math.round(image.naturalWidth * ratio);
        originalCanvas.height = Math.round(image.naturalHeight * ratio);
        const context = originalCanvas.getContext("2d", { willReadFrequently: true });
        if (!context) throw new Error("Canvas unavailable");
        context.drawImage(image, 0, 0, originalCanvas.width, originalCanvas.height);
        return context.getImageData(0, 0, originalCanvas.width, originalCanvas.height);
      });
      originalRef.current = { source, pixels };
    }
    let cancelled = false;
    let frame = 0;
    void originalRef.current.pixels.then(original => {
      if (cancelled) return;
      frame = requestAnimationFrame(() => {
        if (canvas.width !== original.width) canvas.width = original.width;
        if (canvas.height !== original.height) canvas.height = original.height;
        const context = canvas.getContext("2d");
        if (!context) return;
        const overlay = context.createImageData(canvas.width, canvas.height);
        const weights = new Float32Array(canvas.width * canvas.height);
        for (const { box: [x, y, w, h], from, to, surround, sampleX, solid } of patches) {
          const x0 = Math.max(0, Math.floor(x * canvas.width / 100));
          const y0 = Math.max(0, Math.floor(y * canvas.height / 100));
          const x1 = Math.min(canvas.width, Math.ceil((x + w) * canvas.width / 100));
          const y1 = Math.min(canvas.height, Math.ceil((y + h) * canvas.height / 100));
          for (let row = y0; row < y1; row++) {
            const sampledOffset = (row * canvas.width + Math.floor((sampleX ?? 0) * canvas.width)) * 4;
            const background = sampleX === undefined ? surround : original.data.subarray(sampledOffset, sampledOffset + 3);
            const dr = from[0] - background[0], dg = from[1] - background[1], db = from[2] - background[2];
            const length = dr * dr + dg * dg + db * db;
            if (!length) continue;
            for (let column = x0; column < x1; column++) {
              const index = row * canvas.width + column;
              const offset = index * 4;
              const r = original.data[offset] - background[0];
              const g = original.data[offset + 1] - background[1];
              const b = original.data[offset + 2] - background[2];
              const alpha = solid ? 1 : Math.min(1, (r * dr + g * dg + b * db) / length);
              if (alpha < .07) continue;
              const distance = Math.hypot(r - alpha * dr, g - alpha * dg, b - alpha * db);
              const limit = sampleX !== undefined ? 26 : solid ? 35 : 56;
              if (distance >= limit) continue;
              const weight = sampleX === undefined ? alpha * Math.min(1, (limit - distance) / 14) : alpha;
              if (weight <= weights[index]) continue;
              weights[index] = weight;
              for (let channel = 0; channel < 3; channel++) {
                overlay.data[offset + channel] = original.data[offset + channel] + weight * (to[channel] - from[channel]);
              }
              overlay.data[offset + 3] = original.data[offset + 3];
            }
          }
        }
        context.putImageData(overlay, 0, 0);
      });
    }).catch(() => {
      if (!cancelled) canvas.getContext("2d")?.clearRect(0, 0, canvas.width, canvas.height);
    });
    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
    };
  }, [settings, source]);

  return <canvas key={source} ref={output} className={className} aria-hidden="true"
    style={{ display: settings === "[]" ? "none" : undefined, inset: 0, width: "100%", height: "100%", pointerEvents: "none" }} />;
}

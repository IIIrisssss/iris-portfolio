import Image from "next/image";
import { useRef } from "react";
import type { CSSProperties, KeyboardEvent, PointerEvent } from "react";
import { Artwork, assetSource, defaultEdit } from "./TurntableWorkbenchAssets";
import type { ArtworkEdit, Asset } from "./TurntableWorkbenchAssets";
import styles from "./TurntableSceneEdit.module.css";
import workbench from "./TurntableWorkbench.module.css";

export const reviewLanguages = [
  ["pt-BR", "巴西葡语"], ["en", "英语"], ["ja-JP", "日语"], ["ko-KR", "韩语"], ["zh-CN", "简体中文"],
] as const;
export type ReviewLanguage = typeof reviewLanguages[number][0];

const logoBrands = ["TikTok", "TikTok Lite", "TikTok Pro"] as const;
type LogoBrand = typeof logoBrands[number];
type LogoColor = "white" | "black";
export type LogoFiles = Partial<Record<`${LogoBrand}-${LogoColor}`, string>>;
type Point = { x: number; y: number };
export type LayerKind = "title" | "subtitle" | "body" | "footnote" | "action";
type Align = "left" | "center" | "right";
type Font = "system-ui" | "sans-serif" | "serif" | "monospace";
type TextLayer = Point & { kind: LayerKind; outline?: boolean; value: string; width: number; size: number; weight: number; font: Font; color: string; align: Align };
type Logo = Point & { brand: LogoBrand; color: LogoColor; width: number };

const logoPresets: Record<LogoBrand, { filename: string; width: number; height: number }> = {
  "TikTok": { filename: "tiktok", width: 74.1598, height: 17.334 },
  "TikTok Lite": { filename: "tiktok-lite", width: 89.4, height: 18 },
  "TikTok Pro": { filename: "tiktok-pro", width: 86.098, height: 17.3755 },
};

function logoAsset(logo: Logo, overrides?: LogoFiles) {
  const upload = overrides?.[`${logo.brand}-${logo.color}`];
  if (upload) return { src: upload, width: 220, height: 90 };
  const { filename, width, height } = logoPresets[logo.brand];
  return { src: `/turntable-logos/${filename}-${logo.color}.svg`, width, height };
}

type Composition = { language: ReviewLanguage; variants: Partial<Record<ReviewLanguage, TextLayer[]>>; logo?: Logo };
export type SceneEdit = ArtworkEdit & { rewardMode?:"points"|"cash"|"both"; showLayers?:boolean; states?: Record<string,string>; paletteChanges?: import("./TurntableReviewData").PaletteChanges; composition?: Composition; sources?: Record<string, ArtworkEdit & { composition?: Composition }>; colorChoices?: Record<string, number>; needsReview?: string[] };

const presets: Record<LayerKind, { label: string; y: number; width: number; size: number; weight: number }> = {
  title: { label: "主标题", y: 12, width: 78, size: 7, weight: 900 },
  subtitle: { label: "副标题", y: 29, width: 78, size: 5, weight: 700 },
  body: { label: "说明文字", y: 44, width: 76, size: 4, weight: 500 },
  footnote: { label: "底部小字", y: 82, width: 60, size: 3, weight: 500 },
  action: { label: "操作文字", y: 82, width: 25, size: 3, weight: 700 },
};

const shareLayers: Record<LayerKind, TextLayer> = {
  title: { kind:"title", value:"今話題の年末年始", x:4, y:21, width:50, size:5.9, weight:900, font:"system-ui", color:"#952015", align:"left", outline:true },
  subtitle: { kind:"subtitle", value:"期間限定キャンペーン！", x:4, y:35, width:50, size:4.45, weight:750, font:"system-ui", color:"#a84b08", align:"left", outline:true },
  body: { kind:"body", value:"動画を見るとポイントが貯まる。\n友達を誘うと、お年玉ポイントもたっぷり！\n換金もとてもかんたん。一緒にやってみない？", x:3.6, y:52, width:51, size:2.24, weight:700, font:"system-ui", color:"#371a12", align:"left" },
  footnote: { kind:"footnote", value:"①TikTok をダウンロード②友だちを招待する→ポイントGET\n③クーポンと交換！", x:4.5, y:82, width:68, size:2.18, weight:700, font:"system-ui", color:"#c12424", align:"left" },
  action: { kind:"action", value:"無料ダウンロード", x:74.7, y:84.7, width:22.8, size:2.32, weight:700, font:"system-ui", color:"#ffffff", align:"center" },
};
const logoDefault: Logo = { brand: "TikTok", color: "white", x: 7, y: 5, width: 24 };
export const defaultComposition: Composition = { language: "pt-BR", variants: {} };

export function visibleLayers(composition: Composition) {
  return composition.variants[composition.language] ?? [];
}

export function updateTextLayer(composition: Composition, kind: LayerKind, changes: Partial<TextLayer>) {
  const layers = visibleLayers(composition);
  return { ...composition, variants: { ...composition.variants, [composition.language]:
    layers.map((layer) => layer.kind === kind ? { ...layer, ...changes } : layer) } };
}

function clamp(value: number, low: number, high: number) {
  return Math.round(Math.max(low, Math.min(high, value)) * 10) / 10;
}

function useCanvasDrag(frame: React.RefObject<HTMLDivElement | null>) {
  const drag = useRef<{ pointer: number; left: number; top: number; width: number; height: number; update: (dx: number, dy: number) => void }>(undefined);
  return (update: (dx: number, dy: number) => void) => ({
    onPointerDown(event: PointerEvent<HTMLElement>) {
      if (event.button !== 0 || !frame.current) return;
      event.stopPropagation();
      const { width, height } = frame.current.getBoundingClientRect();
      drag.current = { pointer: event.pointerId, left: event.clientX, top: event.clientY, width, height, update };
      event.currentTarget.setPointerCapture(event.pointerId);
    },
    onPointerMove(event: PointerEvent<HTMLElement>) {
      const start = drag.current;
      if (!start || start.pointer !== event.pointerId || !event.currentTarget.hasPointerCapture(event.pointerId)) return;
      start.update((event.clientX - start.left) / start.width * 100, (event.clientY - start.top) / start.height * 100);
    },
    onLostPointerCapture() { drag.current = undefined; },
    onKeyDown(event: KeyboardEvent<HTMLElement>) {
      const delta: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
      const direction = delta[event.key];
      if (!direction) return;
      event.preventDefault();
      const step = event.shiftKey ? 5 : 1;
      update(direction[0] * step, direction[1] * step);
    },
  });
}

function positioned<T extends Point & { width: number }>(layer: T, dx: number, dy: number) {
  return { x: clamp(layer.x + dx, 0, 100 - layer.width), y: clamp(layer.y + dy, 0, 96) };
}

export function SceneArtwork({ asset, background, edit, logos, mode, selectedLayer, onLayer, onImageMove, onComposition, fillFrame, children }: {
  children?: React.ReactNode;
  asset: Asset;
  background?: string;
  fillFrame?: boolean;
  edit?: SceneEdit;
  logos?: LogoFiles;
  mode?: "image" | "layers";
  selectedLayer?: LayerKind | "logo";
  onLayer?: (layer: LayerKind | "logo") => void;
  onImageMove?: (point: Point) => void;
  onComposition?: (composition: Composition) => void;
}) {
  const frame = useRef<HTMLDivElement>(null);
  const bindDrag = useCanvasDrag(frame);
  const base = edit ?? defaultEdit;
  const composition = edit?.composition;
  const logo = composition?.logo;
  const logoImage = logo && logoAsset(logo, logos);
  const [width, height] = asset.size;
  const interactive = mode === "layers" && composition && onComposition;

  return (
    <div ref={frame} className={styles.art} data-fill={fillFrame} data-phone-art={fillFrame || undefined} style={{ "--art-ratio": width / height, background } as CSSProperties}>
      {asset.id==="review-image-spinwheelimage" && !edit?.replacement && !asset.src ? (
        <div className={styles.originalRim} style={{transform:`translate(${base.x}%, ${base.y}%) scale(${base.scale/100})`}}>
          <Artwork asset={asset}/>
          <span aria-hidden><i style={{backgroundImage:"url("+assetSource(asset)+")"}}/></span>
        </div>
      ) : children && !edit?.replacement ? <div style={{width:"100%",height:"100%",transform:`translate(${base.x}%, ${base.y}%) scale(${base.scale/100})`}}>
        {children}
      </div> : <Artwork asset={asset} edit={edit} />}
      {mode === "image" && onImageMove && (
        <button type="button" className={styles.imageHit} aria-label="移动图片（也可使用方向键）"
          {...bindDrag((dx, dy) => onImageMove({ x: clamp(base.x + dx, -50, 50), y: clamp(base.y + dy, -50, 50) }))} />
      )}
      {composition && visibleLayers(composition).map((layer) => {
        const label = presets[layer.kind].label;
        const layout = { left: `${layer.x}%`, top: `${layer.y}%`, width: `${layer.width}%`,
          WebkitTextStroke: layer.outline ? ".14em white" : undefined, paintOrder: "stroke fill", color: layer.color, fontSize: `${layer.size}cqw`, textAlign: layer.align, fontWeight: layer.weight, fontFamily: layer.font } as const;
        const move = (dx: number, dy: number) => onComposition?.(updateTextLayer(composition, layer.kind, positioned(layer, dx, dy)));
        return (
          <div key={layer.kind} className={styles.artLayer} data-kind={layer.kind} data-selected={interactive && selectedLayer === layer.kind}
            style={layout} lang={composition.language}>
            {interactive ? <>
              <button type="button" className={styles.layerContent} aria-label={`移动${label}图层`} onFocus={() => onLayer?.(layer.kind)}
                onPointerDownCapture={() => onLayer?.(layer.kind)} {...bindDrag(move)}>{layer.value || label}</button>
              {selectedLayer === layer.kind && <button type="button" className={styles.widthHandle} aria-label={`拖动调整${label}宽度`}
                {...bindDrag((dx) => onComposition(updateTextLayer(composition, layer.kind, { width: clamp(layer.width + dx, 12, 100 - layer.x) })))} />}
            </> : layer.value}
          </div>
        );
      })}
      {logo && logoImage && (
        <div className={styles.artLogo} data-selected={interactive && selectedLayer === "logo"}
          style={{ left: `${logo.x}%`, top: `${logo.y}%`, width: `${logo.width}%` }}>
          {interactive ? (
            <button type="button" aria-label="移动 Logo 图层" onFocus={() => onLayer?.("logo")} onPointerDownCapture={() => onLayer?.("logo")}
              {...bindDrag((dx, dy) => onComposition({ ...composition, logo: { ...logo, ...positioned(logo, dx, dy) } }))}>
              <Image {...logoImage} unoptimized alt={logo.brand} />
            </button>
           ) : <Image {...logoImage} unoptimized alt={logo.brand} />}
        </div>
      )}
    </div>
  );
}

const fallbackCopy: Record<ReviewLanguage, [string, string, string]> = {
  "pt-BR": ["Gire e ganhe", "Convide amigos e ganhe mais giros.", "Girar agora"],
  en: ["Spin and win", "Invite friends to earn extra spins.", "Spin now"],
  "ja-JP": ["回してゲット", "友達を招待して回転回数を増やそう。", "今すぐ回す"],
  "ko-KR": ["돌리고 받기", "친구를 초대하고 기회를 더 받으세요.", "지금 돌리기"],
  "zh-CN": ["转盘赢奖励", "邀请好友，获得更多转盘机会。", "立即转动"],
};

const scanCopy: typeof fallbackCopy = {
  "pt-BR":["Escaneie e ganhe","Convide amigos para participar.","Convidar"],
  en:["Scan for rewards","Invite a friend to join.","Invite friends"],
  "ja-JP":["スキャンで特典をゲット","友だちを招待しよう。","友だちを招待"],
  "ko-KR":["스캔하고 보상 받기","친구를 초대하세요.","친구 초대"],
  "zh-CN":["扫码赢奖励","邀请好友扫码助力。","邀请好友"],
};

export function CompositionControls({ jpShare, scan, value, active, logos, savedCopy, onSelect, onChange, onLogoFile, report }: {
  value: Composition;
  active: LayerKind | "logo";
  logos: LogoFiles;
  scan?:boolean;
  jpShare?:boolean;
  savedCopy: string[];
  onSelect: (layer: LayerKind | "logo") => void;
  onChange: (value: Composition) => void;
  onLogoFile: (key: keyof LogoFiles, image: string) => void;
  report: (text: string) => void;
}) {
  const layers = visibleLayers(value);
  const layer = layers.find(({ kind }) => kind === active);
  const logo = value.logo;

  const japanese = jpShare && value.language === "ja-JP";
  function presetLayer(kind: LayerKind): TextLayer {
    if (japanese) return shareLayers[kind];
    const { y, width, size, weight } = presets[kind];
    const [title, body, action] = (scan ? scanCopy : fallbackCopy)[value.language];
    const copy = { title, subtitle: body, body, footnote: savedCopy.at(-1) ?? body, action };
    return { kind, value: copy[kind], x: kind === "action" ? 72 : kind === "footnote" ? 4 : (100-width)/2,
      y, width, size, weight, font:"system-ui", color:"#ffffff", align:"center" };
  }

  function chooseLayer(kind: LayerKind) {
    onSelect(kind);
    if (layers.some((item) => item.kind === kind)) return;
    onChange({ ...value, variants: { ...value.variants, [value.language]: [...layers, presetLayer(kind)] } });
  }

  return (
    <div className={styles.fields}>
      <label>语言<select value={value.language} onChange={(event) => onChange({ ...value, language: event.target.value as ReviewLanguage })}>
        {reviewLanguages.map(([id, label]) => <option key={id} value={id}>{label} · {id}</option>)}
      </select></label>
      <div className={styles.presets} role="group" aria-label="合成图层">
        {Object.entries(presets).map(([kind, preset]) => <button key={kind} type="button" className={workbench.utility}
          aria-pressed={active === kind && layers.some((item) => item.kind === kind)} onClick={() => chooseLayer(kind as LayerKind)}>{preset.label}</button>)}
        <button type="button" className={workbench.utility} aria-pressed={active === "logo" && !!logo}
          onClick={() => { onSelect("logo"); if (!logo) onChange({ ...value, logo: jpShare ? { brand:"TikTok Lite", color:"black", x:3.5, y:7, width:25 } : logoDefault }); }}>Logo</button>
      </div>
      {layer && <>
        <label>套用文案<select value="" onChange={(event) => {
          if (event.target.value !== "") onChange(updateTextLayer(value, layer.kind, event.target.value === "demo"
            ? { value: presetLayer(layer.kind).value }
            : { value: savedCopy[Number(event.target.value)] }));
        }}>
          <option value="">选择文案</option><option value="demo">套用示例文案</option>
          {savedCopy.map((text, index) => <option key={index} value={index}>{text}</option>)}
        </select></label>
        <label>文案<textarea rows={3} value={layer.value} onChange={(event) => onChange(updateTextLayer(value, layer.kind, { value: event.target.value }))} /></label>
        <div className={styles.formGrid}>
          <label>字体<select value={layer.font} onChange={(event) => onChange(updateTextLayer(value, layer.kind, { font: event.target.value as Font }))}>
            <option value="system-ui">系统字体</option><option value="sans-serif">无衬线</option><option value="serif">衬线</option><option value="monospace">等宽</option>
          </select></label>
          <label>文字布局<select value={layer.align} onChange={(event) => onChange(updateTextLayer(value, layer.kind, { align: event.target.value as Align }))}>
            <option value="left">左对齐</option><option value="center">居中</option><option value="right">右对齐</option>
          </select></label>
          <label>文字颜色<input type="color" value={layer.color} onChange={(event) => onChange(updateTextLayer(value, layer.kind, { color: event.target.value }))} /></label>
          <label>字重<select value={layer.weight} onChange={(event) => onChange(updateTextLayer(value, layer.kind, { weight: Number(event.target.value) }))}>
            <option value={500}>常规</option><option value={700}>粗体</option><option value={750}>特粗</option><option value={900}>超粗</option>
          </select></label>
        </div>
        <button type="button" className={workbench.utility} aria-pressed={!!layer.outline}
          onClick={() => onChange(updateTextLayer(value, layer.kind, { outline: !layer.outline }))}>
          {layer.outline ? "✓ " : ""}白色描边
        </button>
        <Range label="字号" min={2} max={16} value={layer.size} onChange={(size) => onChange(updateTextLayer(value, layer.kind, { size }))} />
        <Range label="文字框宽度" min={12} max={100 - layer.x} value={layer.width} onChange={(width) => onChange(updateTextLayer(value, layer.kind, { width }))} />
        <button type="button" className={workbench.utility} onClick={() => onChange({ ...value, variants: { ...value.variants,
          [value.language]: layers.filter(({ kind }) => kind !== layer.kind) } })}>移除当前图层</button>
      </>}
      {active === "logo" && logo && <>
        <div className={styles.formGrid}>
          <label>品牌<select value={logo.brand} onChange={(event) => onChange({ ...value, logo: { ...logo, brand: event.target.value as LogoBrand } })}>
            {logoBrands.map((brand) => <option key={brand}>{brand}</option>)}
          </select></label>
          <label>Logo 颜色<select value={logo.color} onChange={(event) => onChange({ ...value, logo: { ...logo, color: event.target.value as LogoColor } })}>
            <option value="white">白色</option><option value="black">黑色</option>
          </select></label>
        </div>
        <label>替换此版本 Logo（可选）
          <input key={`${logo.brand}-${logo.color}`} type="file" accept="image/png,image/webp,image/svg+xml,image/jpeg"
            onChange={async (event) => {
              const file = event.currentTarget.files?.[0];
              if (!file) return;
              try {
                onLogoFile(`${logo.brand}-${logo.color}`, await normalizedFile(file, 1000));
                report("Logo 已载入。");
              } catch {
                report("无法读取 Logo，请选择有效的 PNG、WebP、JPEG 或 SVG。");
              }
            }} />
        </label>
        <Range label="Logo 宽度" min={8} max={Math.min(65, 100 - logo.x)} value={logo.width} onChange={(width) => onChange({ ...value, logo: { ...logo, width } })} />
        <button type="button" className={workbench.utility} onClick={() => onChange({ ...value, logo: undefined })}>移除 Logo 图层</button>
      </>}
    </div>
  );
}

export function Range({ label, min, max, value, disabled, onChange }: { label: string; min: number; max: number; value: number; disabled?: boolean; onChange: (value: number) => void }) {
  return <label className={styles.range}><span>{label}<output>{value}%</output></span>
    <input aria-label={label} type="range" disabled={disabled} min={min} max={max} step={0.1} value={value} onChange={(event) => onChange(Number(event.target.value))} /></label>;
}

export async function normalizedFile(file: File, maxDimension = 2400) {
  if (!["image/png", "image/jpeg", "image/webp", "image/svg+xml"].includes(file.type) || file.size > 20 * 1024 * 1024) throw new Error("Unsupported image");
  const url = URL.createObjectURL(file);
  try {
    const image = new window.Image();
    image.src = url;
    await image.decode();
    const scale = Math.min(1, maxDimension / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Canvas unavailable");
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL();
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function expandLocalImage(asset: Asset, edit: ArtworkEdit, ratio: number) {
  const image = new window.Image();
  image.src = edit.replacement ?? assetSource(asset);
  await image.decode();
  const [originalWidth, originalHeight] = asset.size;
  const scale = Math.min(1, 2000 / Math.max(originalWidth, originalHeight));
  const canvas = document.createElement("canvas");
  const width = canvas.width = Math.max(1, Math.round(originalWidth * scale));
  const height = canvas.height = Math.max(1, Math.round(originalHeight * scale));
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas unavailable");
  const cover = Math.max(width / image.naturalWidth, height / image.naturalHeight) * 1.18;
  const draw = (zoom: number, x = 0, y = 0) => {
    const w = image.naturalWidth * zoom;
    const h = image.naturalHeight * zoom;
    context.drawImage(image, (width - w) / 2 + x, (height - h) / 2 + y, w, h);
  };
  // Extend an opaque backdrop only. A cutout needs transparent space around it.
  context.drawImage(image, 0, 0, width, height);
  const pixels = context.getImageData(0, 0, width, height).data;
  const transparent = pixels.some((channel, i) => i % 4 === 3 && channel < 255);
  context.clearRect(0, 0, width, height);
  if (!transparent) {
    context.filter = `blur(${Math.max(10, width / 20)}px)`;
    draw(cover);
    context.filter = "none";
  }
  draw(Math.min(width / image.naturalWidth, height / image.naturalHeight) * edit.scale / 100 / ratio,
    width * edit.x / 100 / ratio, height * edit.y / 100 / ratio);
  return transparent ? canvas.toDataURL("image/png") : canvas.toDataURL("image/webp", .9);
}

export async function paintComposition(context: CanvasRenderingContext2D, composition: Composition, logos: LogoFiles) {
  const { width, height } = context.canvas;
  for (const layer of visibleLayers(composition)) {
    const x = layer.x * width / 100;
    const y = layer.y * height / 100;
    const box = layer.width * width / 100;
    const fontSize = layer.size * width / 100;
    const bound = box;
    context.font = `${layer.weight} ${fontSize}px ${layer.font}`;
    const lines: string[] = [];
    const segmenter = new Intl.Segmenter(composition.language, { granularity: "grapheme" });
    for (const paragraph of layer.value.split("\n")) {
      let line = "";
      for (const { segment } of segmenter.segment(paragraph)) {
        if (line && context.measureText(line + segment).width > bound) {
          lines.push(line);
          line = "";
        }
        line += segment;
      }
      lines.push(line);
    }
    const leading = fontSize * 1.15;
    context.save();
    context.fillStyle = layer.color;
    context.textAlign = layer.align;
    context.textBaseline = "middle";
    const textX = layer.align === "center" ? x + box / 2 : layer.align === "right" ? x + box : x;
    context.lineJoin = "round";
    context.strokeStyle = "#fff";
    context.lineWidth = fontSize * .14;
    lines.forEach((line, index) => {
      const center = y + (index + .5) * leading;
      if (layer.outline) context.strokeText(line, textX, center);
      context.fillText(line, textX, center);
    });
    context.restore();
  }
  const logo = composition.logo;
  if (logo) {
    const image = new window.Image();
    image.src = logoAsset(logo, logos).src;
    await image.decode();
    const w = width * logo.width / 100;
    context.drawImage(image, logo.x * width / 100, logo.y * height / 100, w, w * image.naturalHeight / image.naturalWidth);
  }
}

import { normalizedSlotKey } from "./TurntableSchema";
import type { Country, Source, Workflow, WorkflowItem } from "./TurntableSchema";

const halloweenReference = "review-image-br-scan-ref-ruby.webp";
const halloweenIp = "halloween-reference-ip.webp";

export const visualTrials = [
  ["concept-2.webp", "BR 万圣节 · 采用方案 02"],
  ["concept-1.webp", "BR 万圣节 · 方案 01"],
  ["concept-3.webp", "BR 万圣节 · 方案 03"],
] as const;

export function previewUrl(file: string) {
  return `/api/turntable-preview/${encodeURIComponent(file)}`;
}

export function safeImage(url?: string) {
  return url && (/^https:\/\//i.test(url) || /^data:image\/(png|jpeg|webp);base64,/i.test(url)) ? url : undefined;
}

export function isVisualUpload(source: Source, item: WorkflowItem) {
  return item.key === "有参考图主视觉提示词" && (source.type === "style_reference" || source.type === "ip_reference" ||
    (source.type === "region_preset" && source.reference_role === "ip_anchor"));
}

export function resolveSource(source: Source, item: WorkflowItem, workflow: Workflow, country: Country, visual: string, demo = false) {
  if (source.type === "main_visual") return workflow.gameplay === "turn_table" && country === "BR" ? previewUrl(visual) : undefined;
  if (source.type === "gameplay_home") return safeImage(workflow.home[country]);
  if (isVisualUpload(source, item)) {
    return demo ? previewUrl(source.type === "style_reference" ? halloweenReference : halloweenIp) : safeImage(source.url);
  }
  if (source.type === "region_preset") {
    const role = source.reference_role?.includes("coin") || source.dimension?.includes("coin") ? "coin" : "ip";
    return safeImage(workflow.anchors[country]?.[role]);
  }
  if (source.type === "reference_image") {
    const role = source.reference_role || "original";
    return safeImage(role === "original" ? item.original[country] ?? item.references[role] : item.references[role]);
  }
  if (source.type === "slot") {
    const result = workflow.items.find(({ slotKey }) => normalizedSlotKey(slotKey) === normalizedSlotKey(source.target_key))?.result;
    return country === "BR" && result?.type === "image" ? previewUrl(result.file) : undefined;
  }
  return safeImage(source.url);
}

export function colorChannels(text: string): number[] | null {
  const hex = /^#([0-9a-f]{6}|[0-9a-f]{8})$/i.exec(text.trim())?.[1];
  if (hex) return [0, 2, 4, 6].map((i) => i >= hex.length ? 255 : Number.parseInt(hex.slice(i, i + 2), 16));
  const match = /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)(?:\s*,\s*(\d*\.?\d+))?\s*\)$/i.exec(text.trim());
  if (!match) return null;
  const rgb = match.slice(1, 4).map(Number);
  const alpha = match[4] === undefined ? 1 : Number(match[4]);
  return rgb.some((n) => n > 255) || alpha > 1 ? null : [...rgb, Math.round(alpha * 255)];
}

export function candidateIssue(candidates: string[]) {
  if (candidates.length < 2 || candidates.length > 32) return "候选色需要 2–32 项。";
  const comparable = candidates.map((value) => colorChannels(value)?.join(","));
  if (comparable.some((value) => !value)) return "候选色请用 #RRGGBB、#RRGGBBAA 或 rgba(r,g,b,a)。";
  if (new Set(comparable).size !== comparable.length) return "候选色不能重复。";
  return "";
}

export function luminance(channels: number[]) {
  return channels.slice(0, 3).reduce((value, channel, i) => {
    const scaled = channel / 255;
    return value + [0.2126, 0.7152, 0.0722][i] * (scaled <= 0.04045 ? scaled / 12.92 : ((scaled + 0.055) / 1.055) ** 2.4);
  }, 0);
}

export function nearestColor(candidates: string[], rgb: number[], paired?: string) {
  const fill = paired && colorChannels(paired);
  const ranks = candidates.map((color) => {
    const candidate = colorChannels(color) ?? [0, 0, 0, 255];
    const alpha = candidate[3] / 255;
    const composite = candidate.slice(0, 3).map((value, i) => value * alpha + (1 - alpha) * (fill ? fill[i] : rgb[i]));
    if (fill) {
      const values = [luminance(composite), luminance(fill)];
      return -(Math.max(...values) + 0.05) / (Math.min(...values) + 0.05);
    }
    return candidate.slice(0, 3).reduce((sum, value, i) => sum + (value - rgb[i]) ** 2, 0);
  });
  return candidates[ranks.indexOf(Math.min(...ranks))];
}

export function pixelSample(image: HTMLImageElement, x: number, y: number) {
  if (!image.complete || !image.naturalWidth) throw new Error("取样图还没有载入。");
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 5;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("当前浏览器无法取色。");
  const left = Math.max(0, Math.min(image.naturalWidth - 5, Math.round(x * image.naturalWidth) - 2));
  const top = Math.max(0, Math.min(image.naturalHeight - 5, Math.round(y * image.naturalHeight) - 2));
  context.drawImage(image, left, top, 5, 5, 0, 0, 5, 5);
  const bytes = context.getImageData(0, 0, 5, 5).data;
  const opaque = Array.from({ length: 25 }, (_, i) => i * 4).filter((i) => bytes[i + 3] >= 128);
  if (!opaque.length) throw new Error("取样区域是透明的，请换一个位置。");
  return [0, 1, 2].map((channel) => Math.round(opaque.reduce((sum, i) => sum + bytes[i + channel], 0) / opaque.length));
}

import { feedPrefix, stateGroup } from "./TurntableSceneLayout";
import type { Asset } from "./TurntableWorkbenchAssets";

export type ReviewColor = {
  key: string;
  label: string;
  value: string | null;
  mode: string;
  prompt: string | null;
};

export type ReviewScene = {
  id: string;
  title: string;
  preview: Asset;
  figmaNode?: string;
  designPreview?: boolean;
  markedBrPreview?: boolean;
  markedLayers?: { plates: string[]; imageKeys: string[] };
  japaneseWheelLayout?: boolean;
  market?: "br"|"jp"|"us";
  scan?: boolean;
  currentEdit?: SceneEdit;
  home?: ReviewScene;
  logos?: import("./TurntableSceneEdit").LogoFiles;
  regions?: Region[];
  changes?: PaletteChanges;
  palette?: PackageColor[];
  images: (Asset & {
    key: string;
    unavailable?: boolean;
    fixed?: boolean;
    slot?: [number, number, number, number];
    placement?: "instance" | "region" | "example";
  })[];
  contextImages?: ReviewScene["images"];
  taskCardContext?: Pick<ReviewScene, "regions" | "palette">;
  colors: string[];
  baseOnly?: boolean;
  illustrative?: boolean;
  motion: { title: string; file: string; note: string; archive?: string; unavailable?: boolean; stale?: boolean } | null;
};

export type ReviewPackage = {
  onlineCompleted?: { images: number; colors: number };
  /** Scene IDs declared by the recorded workflow, if available. */
  motionSlots?: string[];
  project?: string;
  colorsPending?: boolean;
  recordedId?: string;
  reward?: Asset;
  concepts?: Asset[];
  references?: Asset[];
  split?: Asset[];
  directions?: { name: string; detail: string }[];
  groups: { id: string; title: string; scenes: ReviewScene[] }[];
  colors: ReviewColor[];
};

export type PackageColor = {
  key: string;
  field: string;
  label: string;
  value: string | null;
  opacity?: number;
  options?: string[];
  linked?: string;
  readonly?: boolean;
  generated?: boolean;
  gradient?: boolean;
};
export type PaletteChanges = Record<string, Pick<PackageColor, "value" | "opacity">>;

// BR scan uses the wheel's two secondary button presets. Alpha is applied once.
export function brScanFeedRules(lightButton = false, lightCard = false) {
  const rules: Record<string, Omit<PackageColor, "key" | "field" | "label">> = {};
  const ink = (light: boolean, opacity: number) => ({
    value: light ? "#000000" : "#ffffff", opacity, readonly: true,
  });
  const style = (light: boolean, linked: string) => ({
    value: light ? "浅色样式" : "深色样式", opacity: undefined, options: ["深色样式", "浅色样式"], linked,
  });
  for (const role of ["title_color", "button_content_color"]) {
    rules[feedPrefix + role] = { value: role === "button_content_color" ? "黑色" : "白色", options: ["黑色", "白色"], opacity: undefined };
  }
  rules[feedPrefix + "not_interest_button_background_color"] = style(lightButton, "联动次按钮文字与透明度");
  rules[feedPrefix + "not_interest_button_content_color"] = ink(lightButton, lightButton ? 70 : 80);
  rules[feedPrefix + "selling_point_background_color"] = style(lightCard, "联动卖点标题、副标题与描边");
  rules[feedPrefix + "selling_point_title_color"] = ink(lightCard, 100);
  rules[feedPrefix + "selling_point_subtitle_color"] = ink(lightCard, lightCard ? 48 : 60);
  rules[feedPrefix + "selling_point_border_color"] = ink(false, lightCard ? 20 : 9);
  return rules;
}

export function updatePalette(changes: PaletteChanges, key: string, next: PaletteChanges[string] | undefined, brScan: boolean) {
  if (next) changes[key] = next;
  else delete changes[key];
  if (!brScan) return;
  const button = key === feedPrefix + "not_interest_button_background_color";
  if (!button && key !== feedPrefix + "selling_point_background_color") return;
  const light = next?.value === "浅色样式";
  const group = feedPrefix + (button ? "not_interest_button_" : "selling_point_");
  for (const [name, rule] of Object.entries(brScanFeedRules(light, light))) {
    if (!name.startsWith(group) || !rule.readonly) continue;
    if (next) changes[name] = { value: rule.value, opacity: rule.opacity };
    else delete changes[name];
  }
}

// Template boxes use percentages of the original frame, type sizes use frame width.
export type Region = {
  box: [number,number,number,number];
  field?: string; label?: string; index?: string; copy?: string;
  bg?: string; end?: string; ink?: string; accent?: string; edge?: string; parent?: string;
  base: string; color?: string; under?: string; text?: string; font?: number;
  weight?: number; popupRole?: "title" | "description" | "amount" | "confirmation"; angle?: number; radius?: number; kind?: "card"; align?: "left";
  value?: string;
  recordedCopy?: string;
};

type SceneEdit = import("./TurntableSceneEdit").SceneEdit;
type Drafts = Record<string, SceneEdit>;

// Reusing an image field across screens should not create competing uploads.
// Position and zoom belong to the shared image. Text composition stays local.
export function updateSceneDraft(drafts: Drafts, saved: Drafts, scenes: ReviewScene[] | undefined, id: string,
  update: SceneEdit | ((current: SceneEdit | undefined) => SceneEdit)): Drafts {
  const previous = drafts[id] ?? saved[id];
  const next = typeof update === "function" ? update(drafts[id]) : update;
  const result = { ...drafts, [id]: next };
  for (const [key, source] of Object.entries(next.sources ?? {})) {
    const prior=previous?.sources?.[key];
    const scene=scenes?.find(s=>s.preview.id===id);
    const original=scene?.images.find(i=>i.id===key);
    if (!original || !scene || source===prior) continue;
    const group=stateGroup(scene.id,original.key);
    result[id]={...result[id],states:{...result[id].states,[group]:key}};
    if (prior && source.replacement===prior.replacement && source.x===prior.x && source.y===prior.y && source.scale===prior.scale) continue;
    for (const scene of scenes ?? []) {
      const other = scene.preview.id;
      if (other === id || !scene.images.some(i => i.id === key)) continue;
      const base = result[other] ?? saved[other] ?? { x: 0, y: 0, scale: 100 };
      const image = base.sources?.[key] ?? { x: 0, y: 0, scale: 100 };
      const shared={ ...image, x:source.x,y:source.y,scale:source.scale,replacement:source.replacement };
      result[other] = { ...base, sources: { ...base.sources, [key]:shared } };
    }
  }
  return result;
}

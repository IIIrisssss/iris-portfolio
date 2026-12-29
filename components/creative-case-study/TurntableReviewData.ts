import { stateGroup } from "./TurntableSceneLayout";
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

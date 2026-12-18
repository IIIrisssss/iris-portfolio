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
  palette?: PackageColor[];
  images: (Asset & { key: string; unavailable?: boolean })[];
  colors: string[];
  baseOnly?: boolean;
  illustrative?: boolean;
  motion: { title: string; file: string; note: string; unavailable?: boolean } | null;
};

export type ReviewPackage = {
  onlineCompleted?: { images: number; colors: number };
  project?: string;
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

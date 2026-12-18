export const workbenchPath = "/creative/manekineko-meme/workbench";
export const promptConfigPath = `${workbenchPath}/config`;
export const gameplays = { turn_table: "转盘", scan_code_support: "扫码助力" } as const;
export type Gameplay = keyof typeof gameplays;

export function gameplayConfigPath(gameplay: Gameplay, options: Record<string, string> = {}) {
  return `${promptConfigPath}?${new URLSearchParams({ gameplay, ...options })}`;
}

export function gameplayStorageKey(key: string, gameplay: Gameplay) {
  return gameplay === "turn_table" ? key : `${key}:${gameplay}`;
}

export const promptGroups = [
  { id: "theme", label: "主题方向" },
  { id: "visual", label: "主视觉" },
  { id: "slice", label: "拆图" },
  { id: "extension", label: "延展素材" },
  { id: "color", label: "颜色" },
  { id: "motion", label: "动效" },
  { id: "translation", label: "多语言翻译" },
] as const;

export type PromptGroup = typeof promptGroups[number]["id"] | "template";

export type TurntablePrompt = {
  key: string;
  label: string;
  prompt: string;
  group: PromptGroup;
  source: string;
};

export function groupsForMoment(index: number): PromptGroup[] {
  if (index <= 1) return ["theme"];
  if (index === 2) return ["visual"];
  if (index === 3) return ["slice"];
  if (index === 4) return ["extension", "color", "motion"];
  if (index === 5) return ["translation"];
  return [];
}

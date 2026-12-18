import type { Gameplay, TurntablePrompt } from "./TurntablePromptData";

export const countries = { BR: "巴西", JP: "日本", KR: "韩国", US: "美国" } as const;
export type Country = keyof typeof countries;
export const sourceTypes = {
  reference_image: "本国原图 / 配置参考图",
  main_visual: "新生成主视觉",
  region_preset: "国家参考",
  slot: "其他素材输出",
  step_result: "前序步骤结果",
  upload: "上传图片",
  gameplay_home: "本国玩法主页",
  style_reference: "主视觉风格参考图",
  ip_reference: "IP 参考图",
} as const;

export type Source = {
  type: string;
  target_key?: string;
  reference_role?: string;
  step_id?: string;
  dimension?: string;
  url?: string;
};
export type Input = { id: string; name: string; usage: string; source: Source };
export type FixedRegion = { id: string; name: string; x: number; y: number; w: number; h: number; fill?: string; radius?: number };
export type Step = {
  id: string;
  inputs: Input[];
  checkedOrder: string;
  mode: "auto" | "custom";
  prompt: string;
  supplement: string;
  automaticPrompt?: string;
  countryModels?: Partial<Record<Country, string>>;
  countryPrompts: Partial<Record<Country, string>>;
  template: string;
  model: string;
  position: string;
  layout: string;
  contour: string;
  secondary: boolean;
  composition?: object;
  regions: FixedRegion[];
  width?: number;
  height?: number;
};

export type ColorRule = {
  mode: "sample" | "palette" | "keep";
  candidates: string[];
  baseline: Partial<Record<Country, string>>;
  source: Source;
  position: string;
  purpose: string;
  prompt: string;
  supplement: string;
  template: string;
  groupKey: string;
  paletteKey: string;
  paired: string;
};

export type WorkflowItem = TurntablePrompt & {
  slotKey: string;
  kind: "image" | "color" | "motion" | "theme";
  steps: Step[];
  color?: ColorRule;
  original: Partial<Record<Country, string>>;
  references: Record<string, string>;
  result?: { file: string; type: "image" | "video" };
  generatedColor?: string;
  settings?: Record<string, string | number | boolean>;
  followStyles?: string[];
  aliases?: string[];

};
export type Workflow = {
  gameplay: Gameplay;
  retiredKeys?: string[];
  items: WorkflowItem[];
  templates: Record<string, string>;
  home: Partial<Record<Country, string>>;
  anchors: Partial<Record<Country, Record<string, string>>>;
  regionHome?: Partial<Record<Country, string>>;
  sharedHome?: string;
};

export function inputOrder(inputs: Input[]) {
  return JSON.stringify(inputs.map(({ id, name, source }) => [id, name, source]));
}

export function newStep(id: string): Step {
  return { id, inputs: [], checkedOrder: "", mode: "custom", prompt: "", supplement: "", countryPrompts: {},
    template: "", model: "", position: "", layout: "auto", contour: "native", regions: [], secondary: false };
}

export function sourceName(source: Source) {
  if (source.type === "reference_image" && (!source.reference_role || source.reference_role === "original")) return "本国原图";
  if (source.type === "region_preset") return source.dimension?.includes("coin") || source.reference_role?.includes("coin")
    ? "激励物参考" : "IP 参考图";
  if (source.type === "slot" && /^ip_?character_?cutout$/i.test(source.target_key ?? "")) return "主题 IP";
  return sourceTypes[source.type as keyof typeof sourceTypes] ?? source.type;
}

export function describeSource(source: Source, items: WorkflowItem[], steps: Step[]) {
  if (source.type === "slot") {
    if (sourceName(source) === "主题 IP") return "主题 IP · 槽位输出";
    const slot = items.find(({ slotKey }) => normalizedSlotKey(slotKey) === normalizedSlotKey(source.target_key));
    return `${slot?.label ?? source.target_key ?? "未选择槽位"} · 槽位输出`;
  }
  if (source.type === "step_result") {
    const index = steps.findIndex(({ id }) => id === source.step_id);
    return index >= 0 ? `第 ${index + 1} 步输出` : "未选择前序步骤";
  }
  if (source.type === "reference_image" && source.reference_role && source.reference_role !== "original") {
    return source.reference_role;
  }
  return sourceName(source);
}

export function normalizedSlotKey(key = "") {
  return key.toLowerCase().replaceAll("_", "");
}

export function effectivePrompt(step: Step, country: Country, templates: Workflow["templates"], automatic = "") {
  const own = step.countryPrompts[country];
  if (step.mode === "custom") return own ?? (step.prompt.trim() || templates[step.template] || "");
  return [automatic || step.automaticPrompt, templates[step.template], step.supplement].filter(Boolean).join("\n\n");
}

export function imageDependencies(item: WorkflowItem) {
  return item.steps.flatMap((step) => step.inputs).map(({ source }) => source)
    .concat(item.color ? [item.color.source] : [])
    .filter(({ type, target_key }) => type === "slot" && target_key)
    .map(({ target_key }) => normalizedSlotKey(target_key))
    .concat((item.followStyles ?? []).map(normalizedSlotKey));
}

export function checkWorkflow(item: WorkflowItem, items: WorkflowItem[], templates: Workflow["templates"], country: Country, retiredKeys: string[] = []) {
  const messages: string[] = [];
  const slots = new Map(items.map((entry) => [normalizedSlotKey(entry.slotKey), entry]));
  slots.set(normalizedSlotKey(item.slotKey), item);
  if (item.color?.paired) {
    const paired = slots.get(normalizedSlotKey(item.color.paired));
    if (!paired || paired.kind !== "color") messages.push("找不到配对底色。");
  }
  const visited = new Set<string>();
  const visiting = new Set<string>();
  function hasCycle(key: string): boolean {
    if (visiting.has(key)) return true;
    if (visited.has(key)) return false;
    visiting.add(key);
    const entry = slots.get(key);
    const found = entry ? imageDependencies(entry).some(hasCycle) : false;
    visiting.delete(key);
    visited.add(key);
    return found;
  }
  if (hasCycle(normalizedSlotKey(item.slotKey))) messages.push("检测到循环引用，请调整槽位来源。");
  const retired = new Set(retiredKeys.map(normalizedSlotKey));
  for (const key of imageDependencies(item)) {
    if (!slots.has(key) && !retired.has(key)) messages.push(`找不到依赖槽位 ${key}。`);
  }
  item.steps.forEach((step, index) => {
    const prefix = `第 ${index + 1} 步`;
    for (const { source } of step.inputs) {
      if (source.type === "slot" && !source.target_key) messages.push(`${prefix}有一张图未选择来源槽位。`);
      if (source.type === "step_result" && !item.steps.slice(0, index).some(({ id }) => id === source.step_id)) {
        messages.push(`${prefix}只能引用本流程前面的步骤。`);
      }
    }
    if (step.template && !(step.template in templates)) messages.push(`${prefix}的备用模板已不存在。`);
    if (step.mode === "custom" && !effectivePrompt(step, country, templates)) messages.push(`${prefix}没有可用的提示词。`);
  });
  return [...new Set(messages)];
}

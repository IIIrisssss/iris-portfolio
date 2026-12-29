import type { Gameplay } from "@/components/creative-case-study/TurntablePromptData";
import type { ReviewPackage } from "@/components/creative-case-study/TurntableReviewData";
import {
  countries, inputOrder, newStep, normalizedSlotKey,
} from "@/components/creative-case-study/TurntableSchema";
import type {
  Country, FixedRegion, Input, Source, Step, Workflow, WorkflowItem,
} from "@/components/creative-case-study/TurntableSchema";

type Reference = { role: string; url: string };
type Artifact = { id?: string; name?: string; usage?: string; source: Source };
type PromptVersions = { common?: string; countries?: Partial<Record<Country, { text?: string } | string>> };
type SchemaStep = {
  id?: string;
  mode?: string;
  artifacts?: Artifact[];
  custom_prompt?: string;
  prompt_extra?: string;
  prompt_profile?: { text?: string };
  fallback_template_key?: string;
  custom_prompt_pe?: PromptVersions;
  checked_binding?: string;
};
type Dependencies = { artifacts?: Artifact[]; prompt?: { template_key?: string }; position_description?: string };
type Slot = SchemaStep & {
  key: string;
  desc?: string;
  kind: "image" | "color";
  generation_stage?: string;
  width?: number;
  height?: number;
  dependencies?: Dependencies;
  extra_steps?: SchemaStep[];
  reference_images?: Reference[];
  image_model?: string;
  layout_mode?: string;
  transparent_output?: boolean;
  transparent_method?: string;
  page_position?: string;
  keep_regions?: FixedRegion[];
  composition?: object;
  prompt_mode?: string;
  skin_strategy?: string;
  ai_generation?: boolean;
  fixed_asset?: boolean;
  paired_fill?: string;
  color_selection?: { mode?: string; colors?: string[]; group_key?: string; palette_key?: string };
  keep_color?: string;
  follow_styles?: string[];
  page_variant_of?: string;
  asset_anchor?: string;
  conform?: string;
  output_format?: string;
  render_scale?: number;
  modelhub_size?: string;
};
type Region = { originals?: Record<string, string>; layout_image_url?: string; reference_anchors?: Record<string, string> };
type Motion = {
  image_prompt?: string;
  motion_prompt?: string;
  system_prompt?: string;
  video_model?: string;
  generation_mode?: string;
  motion_profile?: Record<string, unknown>;
};
export type SchemaSnapshot = {
  gameplay_type?: Gameplay;
  slots: Slot[];
  countryColors?: Record<string, (string | null)[]>;
  prompt_templates: Workflow["templates"];
  policies: { region_baselines: Partial<Record<Country, Region>>; reference_anchors?: Record<string, string>; retired_slot_keys?: string[] };
  main_visual: { prompt_pe: Record<"text" | "reference", PromptVersions>; gameplay_home?: { url?: string }; width?: number; height?: number; modelhub_size?: string; image_model_by_region?: Partial<Record<Country, string>>; candidate_count?: number; prompt_template_key?: string };
  theme_prompts: { proposals: Record<"text" | "reference", string> };
  animation_prompts: Record<string, Motion>;
};

const countryKeys = Object.keys(countries) as Country[];

function countryRecord<T>(read: (country: Country, index: number) => T | null | undefined) {
  return Object.fromEntries(countryKeys.flatMap((country, index) => {
    const value = read(country, index);
    return value == null ? [] : [[country, value]];
  })) as Partial<Record<Country, T>>;
}

function toInputs(artifacts: Artifact[] = []): Input[] {
  return artifacts.map((artifact, index) => ({
    id: artifact.id || `input-${index + 1}`,
    name: artifact.name ?? "",
    source: artifact.source,
    usage: artifact.usage ?? "generation_input",
  }));
}

function checkedOrder(step: SchemaStep, inputs: Input[]) {
  // A checked binding can predate the current input order.
  try {
    const old: unknown = JSON.parse(step.checked_binding ?? "null");
    if (Array.isArray(old) && old.length && JSON.stringify(old.map((row) => row[0])) === JSON.stringify(inputs.map(({ id }) => id))) {
      return inputOrder(inputs);
    }
  } catch { /* An unverified legacy binding needs to be checked in the editor. */ }
  return "";
}

function buildStep(step: SchemaStep, slot: Slot, index: number): Step {
  const base = index === 0;
  const inputs = toInputs(base ? slot.dependencies?.artifacts : step.artifacts);
  const mode = (base ? slot.prompt_mode : step.mode) ?? (step.custom_prompt ? "custom" : "auto");
  return {
    ...newStep(step.id || `s${index + 1}`),
    inputs,
    checkedOrder: checkedOrder(step, inputs),
    mode: mode === "custom" ? "custom" : "auto",
    prompt: step.custom_prompt_pe?.common ?? step.custom_prompt ?? "",
    supplement: step.prompt_extra ?? "",
    automaticPrompt: step.prompt_profile?.text ?? "",
    countryPrompts: countryRecord((country) => {
      const entry = step.custom_prompt_pe?.countries?.[country];
      return typeof entry === "string" ? entry : entry?.text;
    }),
    template: step.fallback_template_key ?? (base ? slot.dependencies?.prompt?.template_key ?? "" : ""),
    model: slot.image_model ?? "",
    position: slot.page_position ?? slot.dependencies?.position_description ?? "",
    layout: slot.layout_mode ?? "auto",
    contour: slot.transparent_output ? slot.transparent_method ?? "native" : slot.transparent_output === false ? "opaque" : "auto",
    width: slot.width,
    height: slot.height,
    secondary: !!slot.composition,
    composition: slot.composition,
    regions: slot.keep_regions ?? [],
  };
}

const motionMap: Record<string, [string, string]> = {
  spinWheelIPZip: ["转盘底部 IP 动效", "main"],
  bannerAnim01Zip: ["冷启横幅动效 1", "cold1"],
  bannerAnim02Zip: ["冷启横幅动效 2", "cold2"],
  bannerAnim03Zip: ["冷启横幅动效 3", "cold3"],
  bannerShareAnimZip: ["冷启分享横幅动效", ""],
  ReflowBigCardMainVideo: ["回流页主视觉动效", "reflow"],
  "data.lynx_feed_banner_pictures.0.animation.lottie": ["Feed 横幅动效", "feed"],
};

export function normalizeSchema(snapshot: SchemaSnapshot, review?: ReviewPackage): Workflow {
  const { slots, policies, main_visual: visual } = snapshot;
  const gameplay = snapshot.gameplay_type ?? "turn_table";
  const isTurntable = gameplay === "turn_table";
  const retired = new Set(policies.retired_slot_keys ?? []);
  const retiredWheel = new Set(["ShareImageTitleColor", "ShareImageTextColor"].map(normalizedSlotKey));
  const region = policies.region_baselines;
  const references = new Map(review?.groups.flatMap(({ scenes }) =>
    scenes.flatMap(({ images }) => images.map(({ key, id }) => [normalizedSlotKey(key), `${id}.webp`] as const))));
  if (isTurntable) {
    references.set("mainframecutout", "split-visual.webp");
    references.set("ipcharactercutout", "split-ip.webp");
    references.set("cardbannerimg", "task-card.webp");
    references.set("highreachcardbannerimg", "task-high.webp");
    references.set("bannercardimage", "banner.webp");
  }
  const generated = new Map(review?.colors.map(({ key, value }) => [key, value]));
  const items: WorkflowItem[] = slots.filter(({ key }) =>
    normalizedSlotKey(key) !== normalizedSlotKey("ReflowBigCardColorScheme")
    && (isTurntable ? !retiredWheel.has(normalizedSlotKey(key)) : !retired.has(key))).map((slot) => {
    const group = slot.kind === "color" ? "color" : slot.generation_stage === "slice" ? "slice" : "extension";
    const steps = slot.kind === "image" ? [slot, ...slot.extra_steps ?? []].map((step, index) => buildStep(step, slot, index)) : [];
    const original = countryRecord((country) => region[country]?.originals?.[slot.key] ?? region[country]?.originals?.[slot.key.toLowerCase()]);
    const colorSelection = slot.color_selection;
    const file = references.get(normalizedSlotKey(slot.key));
    const key = `${slot.kind === "color" ? "color" : "slot"}.${slot.key}`;
    return {
      key,
      slotKey: slot.key,
      label: slot.desc || slot.key,
      kind: slot.kind,
      group,
      prompt: slot.custom_prompt || slot.prompt_extra || "",
      source: "线上配置",
      steps,
      followStyles: slot.follow_styles,
      settings: slot.kind === "image" ? Object.fromEntries(Object.entries({
        "换肤策略": slot.skin_strategy, "适配方式": slot.conform, "素材锚点": slot.asset_anchor,
        "页面变体": slot.page_variant_of, "输出格式": slot.output_format,
        "渲染倍率": slot.render_scale, "模型出图尺寸": slot.modelhub_size,
      }).filter((entry): entry is [string, string | number] => entry[1] !== undefined)) : undefined,
      original,
      references: Object.fromEntries((slot.reference_images ?? []).map(({ role, url }) => [role, url])),
      result: file ? { file, type: "image" } : undefined,
      generatedColor: generated.get(slot.key) ?? undefined,
      color: slot.kind === "color" ? {
        mode: colorSelection?.mode === "palette" ? "palette" : slot.fixed_asset || slot.ai_generation === false || slot.skin_strategy === "keep_original" ? "keep" : "sample",
        candidates: colorSelection?.colors ?? [],
        baseline: countryRecord((country, index) => snapshot.countryColors?.[slot.key]?.[index] ?? (country === "BR" ? slot.keep_color : undefined)),
        source: slot.dependencies?.artifacts?.[0]?.source ?? { type: "main_visual" },
        position: slot.dependencies?.position_description ?? "",
        purpose: slot.dependencies?.prompt?.template_key ?? "",
        template: slot.dependencies?.prompt?.template_key ?? "",
        groupKey: colorSelection?.group_key ?? "",
        paletteKey: colorSelection?.palette_key ?? "",
        paired: slot.paired_fill ?? "",
        prompt: slot.custom_prompt ?? "",
        supplement: slot.prompt_extra ?? "",
      } : undefined,
    };
  });

  for (const path of ["text", "reference"] as const) {
    const withReference = path === "reference";
    const theme = withReference ? "有参考图" : "无参考图";
    const themeKey = `${theme}方向要求`;
    const themePrompt = snapshot.theme_prompts.proposals[path];
    const versions = visual.prompt_pe[path];
    const visualKey = `${theme}主视觉提示词`;
    const ordered: Source[] = [{ type: "gameplay_home" }];
    if (withReference) ordered.push({ type: "style_reference" });
    ordered.push(withReference ? { type: "ip_reference" } : { type: "region_preset", reference_role: "ip_anchor" },
      { type: "region_preset", reference_role: "coin_anchor" });
    const inputs = toInputs(ordered.map((source) => ({
      source, name: !isTurntable && source.type === "gameplay_home" ? "本国扫码邀请面板" : undefined,
    })));
    items.push({
      key: themeKey, slotKey: themeKey, label: themeKey, prompt: themePrompt, kind: "theme", group: "theme",
      source: "线上配置", original: {}, references: {}, steps: [{
        ...newStep("s1"), prompt: themePrompt,
      }],
    }, {
      key: visualKey, slotKey: visualKey, label: visualKey, prompt: versions.common ?? "",
      kind: "image", group: "visual", source: "线上配置", original: {}, references: {},
      steps: [{ ...newStep("s1"), inputs, checkedOrder: inputOrder(inputs), prompt: versions.common ?? "",
        countryPrompts: countryRecord((country) => {
          const value = versions.countries?.[country];
          return typeof value === "string" ? value : value?.text;
        }),
        countryModels: visual.image_model_by_region,
        model: visual.image_model_by_region?.BR ?? "", template: visual.prompt_template_key ?? "",
        width: visual.width, height: visual.height,
      }],
      result: isTurntable ? { type: "image", file: "concept-2.webp" } : undefined,
      settings: { "模型出图尺寸": visual.modelhub_size ?? "", "候选数量": visual.candidate_count ?? 0 },
    });
  }

  const scenes = review?.groups.flatMap(({ scenes }) => scenes) ?? [];
  for (const [key, motion] of Object.entries(snapshot.animation_prompts)) {
    if (retired.has(key)) continue;
    const [label, sceneId] = motionMap[key] ?? [key, ""];
    const recorded = scenes.find(({ id }) => id === sceneId)?.motion;
    items.push({
      key: `motion.config.${key}`, slotKey: key, label, kind: "motion", group: "motion", source: "线上配置",
      prompt: motion.motion_prompt ?? motion.system_prompt ?? "",
      steps: [{ ...newStep("s1"), mode: motion.motion_prompt ? "custom" : "auto",
        prompt: motion.motion_prompt ?? "", supplement: motion.image_prompt ?? "", automaticPrompt: motion.system_prompt,
        model: motion.video_model ?? "", layout: motion.generation_mode ?? "auto" }],
      original: {}, references: {},
      result: recorded ? { type: "video", file: recorded.file } : undefined,
      settings: Object.fromEntries(Object.entries(motion.motion_profile ?? {}).map(([key, value]) =>
        [key, typeof value === "object" ? JSON.stringify(value) : String(value)])),
    });
  }

  return {
    gameplay,
    retiredKeys: retired.size ? [...retired] : undefined,
    items,
    templates: snapshot.prompt_templates,
    home: countryRecord((country) => region[country]?.layout_image_url || visual.gameplay_home?.url),
    regionHome: countryRecord((country) => region[country]?.layout_image_url),
    sharedHome: visual.gameplay_home?.url,
    anchors: countryRecord((country) => region[country]?.reference_anchors),
  };
}

import { isEmbeddedFeed } from "@/components/creative-case-study/TurntableSceneLayout";
import type { ReviewPackage } from "@/components/creative-case-study/TurntableReviewData";

const categories = [
  { id: "feed", title: "", scenes: ["feed"] },
  { id: "touchpoints", title: "In-app Push", scenes: ["instant", "support", "promo"] },
  { id: "task", title: "任务页", scenes: ["jpNewYearTask", "taskMulti", "taskVertical", "taskEntry"] },
  { id: "cold", title: "冷启", scenes: ["cold1", "cold2", "cold3", "cold4", "coldEnd", "welcome", "guide", "gift", "opened", "bonus", "payout"] },
  { id: "main", title: "主视觉", scenes: ["main"] },
  { id: "assist", title: "助力成功和失败弹窗", scenes: ["winning", "settlement", "success", "failure", "error", "toast", "scanReward", "prize"] },
  { id: "share", title: "分享面板", scenes: ["qr", "link", "firstShare", "progressShare", "tribute", "landing"] },
  { id: "og", title: "分享图", scenes: ["og"] },
  { id: "reflow", title: "回流页", scenes: ["reflow", "expired"] },
];

export function organizeReviewScenes(data: ReviewPackage, japanese?: ReviewPackage) {
  const original = data.groups;
  const scenes = original.flatMap(group => group.scenes);
  const references = japanese?.groups.flatMap(group => group.scenes) ?? [];
  const byId = new Map(scenes.map(scene => [scene.id, scene]));
  const imageNames = new Map(references.flatMap(scene => scene.images.map(image => [image.key, image.title] as const)));
  const colorNames = new Map(japanese?.colors.map(color => [color.key, color.label]));
  const copyNames = new Map(references.flatMap(scene => (scene.regions ?? []).flatMap(region =>
    region.field && region.label ? [[region.field, region.label] as const] : [])));
  for (const scene of scenes) {
    const reference = references.find(item => item.id === scene.id);
    if (reference) scene.title = reference.title;
    if (scene.id === "feed") {
      scene.title = isEmbeddedFeed(scene) ? "内嵌式异形卡" : "沉浸式异形卡";
      if (scene.motion) scene.motion.title = scene.title + "动效";
    }
    if (scene.id === "taskVertical" && !scene.scan && scene.market !== "us") scene.title = "纵向样式";
    if (scene.id === "failure" && scene.title === "助力结果") scene.title = "助力失败";
    scene.preview.title = scene.title;
    for (const image of [...scene.images, ...scene.contextImages ?? []]) {
      const label = reference?.images.find(item => item.key === image.key)?.title ?? imageNames.get(image.key);
      if (label) image.title = label;
    }
    for (const region of scene.regions ?? []) {
      if (region.field) region.label = copyNames.get(region.field) ?? region.label;
    }
    for (const color of scene.palette ?? []) color.label = color.key === "FinishPopupHighlightTextColor" && color.label === "结算完成按钮背景色"
      ? color.label : colorNames.get(color.key) ?? color.label;
  }
  for (const color of data.colors) color.label = color.key === "FinishPopupHighlightTextColor" && color.label === "结算完成按钮背景色"
      ? color.label : colorNames.get(color.key) ?? color.label;

  const assigned = new Set(categories.flatMap(category => category.scenes));
  data.groups = categories.flatMap(({ id, title, scenes: ids }) => {
    const items = ids.flatMap(key => byId.get(key) ?? []);
    return items.length ? [{ id, title: title || items[0].title, scenes: items }] : [];
  });
  for (const group of original) {
    const remaining = group.scenes.filter(scene => !assigned.has(scene.id));
    if (!remaining.length) continue;
    const known = data.groups.find(item => item.id === group.id);
    if (known) known.scenes.push(...remaining);
    else data.groups.push({ ...group, scenes: remaining });
  }
}

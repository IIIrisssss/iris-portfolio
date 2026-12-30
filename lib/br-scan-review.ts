import { brFeedBackground, feedRole, frame } from "@/components/creative-case-study/TurntableSceneLayout";
import { brScanFeedRules } from "@/components/creative-case-study/TurntableReviewData";
import type { ReviewPackage } from "@/components/creative-case-study/TurntableReviewData";

const feedArtwork = {
  background_image: brFeedBackground,
  animation_picture: frame(-2, 107, 393, 387),
  animation_cover_image: frame(-2, 107, 393, 387),
  selling_point_image: frame(32, 543, 80, 80),
};

const feedFields = {
  title_color: frame(24, 443, 342, 78),
  selling_point_title_color: frame(128, 550, 230, 23),
  selling_point_subtitle_color: frame(128, 580, 230, 36),
  selling_point_background_color: frame(16, 526, 358, 100),
  not_interest_button_content_color: frame(16, 649, 174, 52),
  button_content_color: frame(200, 649, 174, 52),
};

export function applyBrScanLayouts(data: ReviewPackage, japanese?: ReviewPackage) {
  const recorded = data.concepts?.find(asset => asset.id === data.recordedId);
  if (recorded?.id === "review-image-br-scan-concept-7") {
    data.concepts = [
      { ...recorded, id: "review-image-br-scan-concept-candle", title: "方案 01" },
      { ...recorded, id: "review-image-br-scan-concept-moon", title: "方案 02" },
      { ...recorded, title: "方案 03" },
    ];
  }
  const style = data.references?.find(asset => asset.id === "review-image-br-scan-ref-style");
  if (style) {
    style.id = "review-image-br-scan-ref-ruby";
    style.size = [2048, 1153];
  }
  if (data.directions?.[2] && data.recordedId === "review-image-br-scan-concept-7") {
    data.directions[2] = { name: "万圣红月古堡", detail: "酒红夜景与橙金高光｜红月、古堡与金色码框｜礼帽与吸血鬼披风" };
  }
  const palette: Record<string,string> = {
    lynx_feed_banner_pictures01_background_color: "#21060f",
    lynx_feed_banner_pictures01_highlight_title_color: "#ffb83d",
    lynx_feed_banner_pictures01_button_background_color: "#ffc400",
    lynx_feed_banner_pictures01_selling_point_highlight_title_color: "#ffd467",
    "support.按钮文案颜色.color": "#ffffff", "support.按钮背景色.background_color": "#fe2c55",
    cardBgColor: "#c5222e", cardBtnTextColor: "#c5222e", SharePanelTitleColor: "#ffffff",
    ProgressBarUnfinishColor: "#56121c", ProgressBarFinishColor: "#ffa32a", ProgressBarFinishEndColor: "#ffda66",
    buttonBgColor: "#db1627", buttonSubBgColor: "#f23421", buttonSubTextColor: "#56121c",
    buttonFixBgColor: "linear-gradient(180deg, rgba(255, 218, 180, 0) 3.4%, #ffdab4 55.95%)",
    textHighLightColor: "#e52610", supportDialogButtonBgColor: "#c5222e",
    supportDialogHighlightColor: "#ce2821", TributeSharePanelHighlightColor: "#ffc6b3",
    ReflowBigCardHighlightColor: "#ffd35b", ReflowBigCardTextColorScheme: "白色（white）",
  };
  const rules = brScanFeedRules();
  for (const field of data.colors) {
    if (palette[field.key]) field.value = palette[field.key];
    const rule = rules[field.key];
    if (rule) {
      field.value = rule.value;
      field.mode = rule.readonly ? "跟随样式" : "AI 从候选色里选";
    }
  }
  const references = new Map(japanese?.groups.flatMap(group =>
    group.scenes.map(scene => [scene.id, scene] as const)));
  const retained = new Set(["feed", "taskMulti", "taskVertical", "expired"]);
  data.groups = data.groups.flatMap(group => {
    const scenes = group.scenes.filter(scene =>
      retained.has(scene.id) || (japanese ? references.has(scene.id) : !["instant", "landing"].includes(scene.id)));
    return scenes.length ? [{ ...group, scenes }] : [];
  });
  for (const scene of data.groups.flatMap(group => group.scenes)) {
    for (const field of scene.palette ?? []) if (palette[field.key]) field.value = palette[field.key];
    if (scene.id === "taskVertical") {
      scene.images = [{ id: "review-image-br-scan-vertical-hero", key: "verticalCardBannerImg",
        title: "纵向进度条配图", size: [440, 560], placement: "instance", slot: frame(30, 694, 88, 112) }];
      for (const region of scene.regions ?? []) {
        if (region.bg === "ProgressBarUnfinishColor") region.box = [35,92,37,1.35];
        if (region.bg === "ProgressBarFinishColor") region.box = [35,92,28,1.35];
      }
      const button = scene.regions?.find(r => r.field === "btnText");
      if (button) Object.assign(button, {box:[75,90,18,4.3],base:"#fff",color:"#b31919",weight:600});
    }
    if (scene.id === "feed") {
      // With a selling point, no standalone subtitle is rendered. This copy has no subtitle accent.
      const unused = new Set(["subtitle_color", "highlight_subtitle_color", "selling_point_highlight_subtitle_color"]
        .map(role => "lynx_feed_banner_pictures01_" + role));
      scene.colors = scene.colors.filter(key => !unused.has(key));
      scene.palette = scene.palette?.filter(field => !unused.has(field.key));
      data.colors = data.colors.filter(field => !unused.has(field.key));
      for (const region of scene.regions ?? []) if (region.accent && unused.has(region.accent)) delete region.accent;
      for (const field of scene.palette ?? []) {
        if (rules[field.key]) Object.assign(field, rules[field.key]);
      }
      for (const image of scene.images) {
        image.slot = feedArtwork[feedRole(image.key) as keyof typeof feedArtwork] ?? image.slot;
      }
      for (const region of scene.regions ?? []) {
        const role = feedRole(region.ink ?? region.bg ?? "");
        region.box = feedFields[role as keyof typeof feedFields] ?? region.box;
      }
    }
    if (scene.id === "tribute") {
      const header = scene.images.find(image => image.key === "TributeSharePanelHeaderImage");
      if (header) Object.assign(header, { slot: frame(39, 383, 311, 100), placement: "instance" });
      scene.regions = [0, 1, 2].map(index => ({
        box: frame(63, 514 + index * 35, 19, 19), bg: "TributeSharePanelHighlightColor",
        base: "#ffc6b3", color: "#61440c", radius: 10 / 3.9, text: String(index + 1), font: 12 / 3.9,
      }));
      continue;
    }
    if (retained.has(scene.id)) continue;
    const reference = references.get(scene.id);
    if (!reference) continue;
    if (scene.id === "qr") {
      scene.images = scene.images.filter(image => image.key !== "saveSheetBgImg" && image.key !== "saveQrCodeImg");
    }
    for (const image of scene.images) {
      const match = reference.images.find(item => item.key === image.key);
      if (match?.slot) Object.assign(image, { slot: match.slot, placement: match.placement });
    }
    for (const region of scene.regions ?? []) {
      const match = reference.regions?.find(item =>
        (region.field && region.field === item.field) ||
        (region.ink && region.ink === item.ink) ||
        (region.bg && region.bg === item.bg));
      if (match) {
        const { box, font, weight, align, radius } = match;
        Object.assign(region, { box, font: font ?? region.font, weight: weight ?? region.weight, align, radius });
      }
    }
    for (const region of scene.regions ?? []) {
      if (scene.id === "og") {
        region.copy = region.field === "ogShareTitle" ? "Não perca as recompensas!" : "Leia o código QR para desbloquear suas recompensas.";
        const title = region.field === "ogShareTitle";
        Object.assign(region, { box: title ? frame(23, 447, 345, 42) : frame(23, 489, 345, 36),
          font: (title ? 15 : 12) / 3.9, weight: title ? 600 : 400, align: "left", color: "#fff" });
      }
      if (scene.id === "qr" && region.field === "sharePanelPic") Object.assign(region,{ink:"SharePanelTitleColor",box:frame(65,211,260,43),copy:"Convide um amigo pelo QR e ganhe até {Symbol}{num}!"});
      if (scene.id === "qr" && region.field === "sharePanelPicTitle") Object.assign(region, {copy:"Escaneie e ganhe", font: 24 / 3.9, weight: 700});
    }
  }
}

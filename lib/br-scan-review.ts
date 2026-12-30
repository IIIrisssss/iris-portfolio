import { feedRole, frame } from "@/components/creative-case-study/TurntableSceneLayout";
import type { ReviewPackage } from "@/components/creative-case-study/TurntableReviewData";

const feedArtwork = {
  background_image: frame(0, 0, 390, 844),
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
  if (data.directions?.[2] && data.recordedId === "review-image-br-scan-concept-7") {
    data.directions[2] = { name: "万圣红月古堡", detail: "酒红夜景与橙金高光｜红月、古堡与金色码框｜礼帽与吸血鬼披风" };
  }
  const palette: Record<string,string> = {
    lynx_feed_banner_pictures01_background_color: "#21060f",
    lynx_feed_banner_pictures01_title_color: "#fff9ed",
    lynx_feed_banner_pictures01_highlight_title_color: "#ffd467",
    lynx_feed_banner_pictures01_button_background_color: "#ffc400",
    lynx_feed_banner_pictures01_button_content_color: "#230b0a",
    lynx_feed_banner_pictures01_not_interest_button_content_color: "#fff9ed",
    lynx_feed_banner_pictures01_not_interest_button_background_color: "#54202a",
    lynx_feed_banner_pictures01_selling_point_background_color: "#50202b",
    lynx_feed_banner_pictures01_selling_point_title_color: "#fff9ed",
    lynx_feed_banner_pictures01_selling_point_highlight_title_color: "#ffd467",
    lynx_feed_banner_pictures01_selling_point_subtitle_color: "#ffdfce",
    lynx_feed_banner_pictures01_selling_point_highlight_subtitle_color: "#ffd467",
    lynx_feed_banner_pictures01_subtitle_color: "#ffdfce",
    lynx_feed_banner_pictures01_highlight_subtitle_color: "#ffd467",
    "support.按钮文案颜色.color": "#ffffff", "support.按钮背景色.background_color": "#c5222e",
    ProgressBarUnfinishColor: "#56121c", ProgressBarFinishColor: "#ffa32a", ProgressBarFinishEndColor: "#ffda66",
    buttonBgColor: "#c5222e", buttonSubBgColor: "#c5222e", buttonSubTextColor: "#56121c",
    buttonFixBgColor: "linear-gradient(180deg, rgba(255, 218, 180, 0) 3.4%, #ffdab4 55.95%)",
    textHighLightColor: "#ce2821", supportDialogButtonBgColor: "#c5222e",
    supportDialogHighlightColor: "#ce2821", TributeSharePanelHighlightColor: "#ffdd85",
    ReflowBigCardHighlightColor: "#ffd35b", ReflowBigCardTextColorScheme: "白色（white）",
  };
  for (const field of data.colors) if (palette[field.key]) field.value = palette[field.key];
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
      const button = scene.regions?.find(r => r.field === "btnText");
      if (button) Object.assign(button, {base:"#ffce52",color:"#471118",weight:600});
    }
    if (scene.id === "feed") {
      for (const image of scene.images) {
        image.slot = feedArtwork[feedRole(image.key) as keyof typeof feedArtwork] ?? image.slot;
      }
      for (const region of scene.regions ?? []) {
        const role = feedRole(region.ink ?? region.bg ?? "");
        region.box = feedFields[role as keyof typeof feedFields] ?? region.box;
      }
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
    if (scene.id === "tribute") {
      const reward = scene.regions?.find(region => region.ink === "TributeSharePanelHighlightColor");
      if (reward) Object.assign(reward, { box: frame(235, 484, 95, 24), font: 16/3.9, weight: 700 });
      continue;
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
      if (scene.id === "qr" && region.field === "sharePanelPic") Object.assign(region,{box:frame(65,211,260,43),copy:"Convide um amigo pelo QR e ganhe até {Symbol}{num}!"});
      if (scene.id === "qr" && region.field === "sharePanelPicTitle") Object.assign(region, {copy:"Escaneie e ganhe", font: 24 / 3.9, weight: 700});
    }
  }
}

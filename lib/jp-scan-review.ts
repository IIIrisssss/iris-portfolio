import { feedPrefix, frame } from "@/components/creative-case-study/TurntableSceneLayout";
import type { ReviewPackage, ReviewScene } from "@/components/creative-case-study/TurntableReviewData";

const removedImages = new Set([
  "iap_instant_scan_code_support.icon", "saveSheetBgImg", "saveQrCodeImg", "TributeHalfModalHeaderImage",
  "TributeLandingPageIcon02", "TributeLandingPageImage", "TributeLandingPageIcon01", "TributeLandingPageIcon03",
  "TributeTodayIconImage", "TributeNonTodayIconImage",
]);

const previews = [
  { id: "support", node: "55:63039", key: "iap_aggregation_scan_code_support.icon", slot: frame(32,60,33,33), size: [128,128] },
  { id: "tribute", node: "232:106976", key: "TributeSharePanelHeaderImage", slot: frame(39,383,311,100), size: [1244,400] },
  { id: "error", node: "232:110397", key: "SupportErrorImage", slot: frame(45,248.5,300,116), size: [1200,464] },
  { id: "success", node: "232:112313", key: "mentorRewardDialogImg", slot: frame(45,245,300,116), size: [1200,464] },
  { id: "failure", node: "232:113402", key: "menteeSupportFailedDialogImg", slot: frame(45,236,300,116), size: [1200,464] },
] as const;

function regionFor(scene: ReviewScene, key: string) {
  return scene.regions?.find(region => region.ink === key || region.bg === key);
}

export async function applyJpScanReview(data: ReviewPackage, exists: (id: string) => Promise<boolean>) {
  const scenes = data.groups.flatMap(group => group.scenes);
  const original = scenes.find(scene => scene.id === "main");
  const current = scenes.find(scene => scene.id === "scanReward");
  if (original && current) Object.assign(original, current, {
    id: "main", title: "扫码助力页", preview: { ...current.preview, title: "扫码助力页" },
  });
  const removedScenes = new Set(["instant", "landing", ...(original && current ? ["scanReward"] : [])]);
  data.groups = data.groups.flatMap(group => {
    const visible = group.scenes.filter(scene => !removedScenes.has(scene.id));
    return visible.length ? [{ ...group, scenes: visible }] : [];
  });
  for (const scene of data.groups.flatMap(group => group.scenes)) {
    scene.images = scene.images.filter(image => !removedImages.has(image.key)).map(image =>
      image.key === "rewardIcon" ? { ...image, fixed: true } : image);
  }

  const feed = scenes.find(scene => scene.id === "feed");
  if (feed) {
    const copy = {
      title_color: "ポイントゲッター参加で\n4,800円ゲット！",
      selling_point_title_color: "4,800円獲得",
      selling_point_subtitle_color: "ポイントチャレンジに参加して2000円を獲得しよう。",
      not_interest_button_content_color: "興味なし",
      button_content_color: "参加する",
    };
    for (const [role, text] of Object.entries(copy)) {
      const region = regionFor(feed, feedPrefix + role);
      if (region) {
        region.text = text;
        if (role === "title_color") region.font = 27 / 3.9;
        if (role === "selling_point_title_color") region.box = frame(128,552,234,22);
        if (role === "selling_point_subtitle_color") region.box = frame(128,580,234,34);
      }
    }
    const colors = {
      highlight_title_color: "#da2f35",
      selling_point_title_color: "#000000",
      selling_point_highlight_title_color: "#000000",
      selling_point_subtitle_color: "#856b56",
      selling_point_highlight_subtitle_color: "#856b56",
      not_interest_button_content_color: "#65574c",
      button_background_color: "#da2f35",
      button_content_color: "白色",
    };
    for (const [role, value] of Object.entries(colors)) {
      const key = feedPrefix + role;
      const field = feed.palette?.find(color => color.key === key);
      if (field) Object.assign(field, { value, opacity: 100 });
      const row = data.colors.find(color => color.key === key);
      if (row) row.value = value;
    }
  }

  await Promise.all(previews.map(async ({ id, node, key, size, slot }) => {
    const scene = scenes.find(item => item.id === id);
    const preview = "review-page-jp-scan-figma-" + id;
    const art = "review-image-jp-scan-figma-" + id;
    if (!scene || !await exists(preview) || !await exists(art)) return;
    scene.figmaNode = node;
    scene.preview = { ...scene.preview, id: preview, size: [390,844] };
    const image = scene.images.find(asset => asset.key === key);
    if (image) Object.assign(image, { id: art, size: [...size], slot, unavailable: false, placement: "instance" });

    const setDefault = (field: string, value: string) => {
      const palette = scene.palette?.find(entry => entry.key === field);
      if (palette) palette.value = value;
    };
    if (id === "support") {
      const subject = regionFor(scene, "support.主体文案颜色.color");
      if (subject) Object.assign(subject, { box: frame(75,59,202,34), align: "left",
        text: "3人の友だちがあなたをサポート。合計で1000円分を獲得しました！", font: 13 / 3.9 });
      const button = regionFor(scene, "support.按钮文案颜色.color");
      if (button) Object.assign(button, { box: frame(287,60,72,32), radius: 5 / 3.9, font: 13 / 3.9 });
      setDefault("support.按钮文案颜色.color", "#ffffff");
      setDefault("support.按钮背景色.background_color", "#fe2c55");
    }
    if (id === "tribute") {
      scene.regions = Array.from({ length: 3 }, (_, index) => ({
        box: frame(63,487 + [0,33,88][index],19,19), bg: "TributeSharePanelHighlightColor",
        base: "#fff2ab", color: "#181818", radius: 10 / 3.9, text: String(index + 1), font: 12 / 3.9,
      }));
      setDefault("TributeSharePanelHighlightColor", "#fff2ab");
    }
    if (id === "success" || id === "failure") {
      const success = id === "success";
      const button = regionFor(scene, "supportDialogButtonTextColor");
      if (button) Object.assign(button, { box: frame(65,success ? 545 : 476,260,48), radius: 24 / 3.9,
        recordedCopy: button.copy, copy: success ? "マイ QR コードを表示" : "確認", font: 16 / 3.9 });
      const title = scene.regions?.find(region => region.field === (success ? "inviterDialogTitle" : "inviteeFailTitle"));
      if (title) Object.assign(title, { box: frame(65,success ? 381 : 368,260,50), font: 20 / 3.9, radius: .01,
        recordedCopy: title.copy, copy: success ? "友だち @TikTok user が\n受け取りました" : "友だちのサポートに\n失敗しました" });
      const amount = regionFor(scene, "supportDialogHighlightColor");
      if (amount) Object.assign(amount, { box: frame(65,431,260,38), radius: .01, text: "200,000 円分", font: 32 / 3.9 });
      if (!success) {
        scene.colors = scene.colors.filter(color => color !== "supportDialogHighlightColor");
        scene.palette = scene.palette?.filter(color => color.key !== "supportDialogHighlightColor");
      }
      setDefault("supportDialogButtonBgColor", success ? "#df262c" : "#fe2338");
      setDefault("supportDialogHighlightColor", "#ed4c3c");
    }
  }));

  const og = scenes.find(scene => scene.id === "og");
  const ogImage = og?.images.find(image => image.key === "ogImage");
  const ogArt = "review-image-jp-scan-figma-og";
  if (og && ogImage && await exists(ogArt)) {
    Object.assign(ogImage, { id: ogArt, size: [1440,756], unavailable: false });
    if (await exists("review-page-jp-scan-figma-og")) og.preview.id = "review-page-jp-scan-figma-og";
  }
  const qr = scenes.find(scene => scene.id === "qr");
  const qrImage = qr?.images.find(image => image.key === "SharePanelBgImage");
  const qrArt = "review-image-jp-scan-figma-qr";
  if (qr && qrImage && await exists(qrArt)) {
    qr.figmaNode = "55:67622";
    Object.assign(qrImage, { id: qrArt, size: [1200,1520], unavailable: false });
    for (const region of qr.regions ?? []) {
      if (region.field === "sharePanelPic") region.ink = "SharePanelTitleColor";
    }
  }
}

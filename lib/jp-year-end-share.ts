import { frame } from "@/components/creative-case-study/TurntableSceneLayout";
import type { ReviewPackage, ReviewScene } from "@/components/creative-case-study/TurntableReviewData";

type Picture = ReviewScene["images"][number];

export async function applyJpYearEndShare(
  data: ReviewPackage, scan: boolean, exists: (id: string) => Promise<boolean>,
) {
  const scenes = data.groups.flatMap(group => group.scenes);
  const market = scan ? "scan" : "wheel";
  const expired = scenes.find(scene => scene.id === "expired");
  if (expired) {
    expired.images = expired.images.filter(image => ![
      "ReflowBigCardBgImage", "ReflowBigCardMainImage", "ReflowBigCardVideoPoster",
    ].includes(image.key));
  }
  const corrections = scan ? ["qr", "og", "reflow"] : ["link", "qr", "og", "firstShare", "reflow"];
  const replaceImage = async (scene: ReviewScene, key: string, file: string, size: Picture["size"], slot: Picture["slot"]) => {
    const image = scene.images.find(item => item.key === key);
    const id = "review-image-jp-eoy-" + file;
    if (image && await exists(id)) Object.assign(image, { id, size, slot, unavailable: false, placement: "instance" });
  };
  await Promise.all(corrections.map(async id => {
    const scene = scenes.find(item => item.id === id);
    if (!scene) return;
    const preview = "review-page-jp-eoy-" + market + "-" + id.toLowerCase() +
      (!scan && ["link", "qr", "firstShare"].includes(id) ? "-4x" : "");
    if (await exists(preview)) {
      scene.preview = { ...scene.preview, id: preview, size: id === "og" ? [375, 812] : [390, 844] };
      scene.designPreview = true;
    }
    if (id === "reflow") {
      scene.figmaNode = scan ? "64:100669" : "74:76182";
      scene.images = scene.images.filter(image => image.key === "ReflowBigCardVideoPoster");
      await replaceImage(scene, "ReflowBigCardVideoPoster", market + "-reflow-poster", [334,390], frame(28,137,334,390));
    }
    if (id === "firstShare") {
      scene.figmaNode = "1:24327";
      const wheelIcon = scene.images.find(image => image.key === "AssetIcon07Image");
      if (wheelIcon) wheelIcon.slot = frame(234, 544, 28, 28);
      const art = scene.images.find(image => image.key === "FirstShareImage");
      if (art) art.slot = frame(43, 266, 306, 342);
      const title = scene.regions?.find(region => region.field === "shareActivityTitle");
      if (title) Object.assign(title, { box: frame(82, 301, 226, 50), font: 20 / 3.9, base: "transparent", radius: undefined });
      const action = scene.regions?.find(region => region.field === "shareActivitySpins");
      if (action) Object.assign(action, { box: frame(85, 539, 143, 39), font: 14 / 3.9 });
    }
    if (id === "link") {
      scene.figmaNode = "1:24640";
      await Promise.all([
        replaceImage(scene, "SharePanel02BGImage", "wheel-link-bg-4x", [1200, 1408], frame(45, 262, 300, 352)),
        replaceImage(scene, "SharePanel02BG02Image", "wheel-link-footer-4x", [1200, 472], frame(45, 496, 300, 118)),
      ]);
      const title = scene.regions?.find(region => region.field === "sharePanelSpinToWinTitle");
      if (title) Object.assign(title, { copy: "回してゲット", box: frame(69, 286, 252, 30), font: 24 / 3.9 });
      (scene.regions ??= []).push({
        box: frame(57, 316, 276, 25), text: "新規ユーザーをTikTok Liteに招待しよう",
        ink: "SharePanelTitleTextColor", base: "transparent", color: "#252421", font: 14 / 3.9,
      });
    }
    if (id === "qr") {
      scene.figmaNode = scan ? "55:63967" : "1:25888";
      if (!scan) await replaceImage(scene, "SharePanel01BGImage", "wheel-qr-bg-4x", [1200, 1520], frame(45,154,300,380));
      if (scan) await Promise.all([
        replaceImage(scene, "SharePanelBgImage", "scan-qr-bg", [300, 380], frame(45, 154, 300, 380)),
        replaceImage(scene, "SharePanelFooterImage", "scan-qr-footer", [300, 118], frame(45, 416, 300, 118)),
      ]);
      const title = scene.regions?.find(region => region.field === (scan ? "sharePanelPicTitle" : "qrInviteFriendsTitle"));
      if (title) Object.assign(title, { copy: "友達を招待しよう", index: scan ? "4/4" : "32/0", box: frame(69, 178, 252, 30), font: 24 / 3.9 });
      const subtitle = scene.regions?.find(region => region.field === "sharePanelPic");
      const copy = scan ? "友達最大 2,000円分がもらえます" : "友だちにマイQRコードをスキャンしてもらうと、最大2,000円分がもらえます";
      const box = frame(69, 212, 252, scan ? 18 : 36);
      if (subtitle) Object.assign(subtitle, { copy, box, index: scan ? "4/5" : "32/1", font: 14 / 3.9 });
      else (scene.regions ??= []).push({ copy, box, index: "32/1", font: 14 / 3.9, base: "transparent", color: "#252421", ink: "SharePanelTitleTextColor" });
    }
    if (id === "og") {
      scene.figmaNode = scan ? "225:141248" : "225:142728";
      await replaceImage(scene, scan ? "ogImage" : "ShareImage", market + (scan ? "-og" : "-og-4x"), scan ? [360, 190] : [1440,760],
        frame(8 * 390 / 375, (scan ? 218 : 216) * 844 / 812, 360 * 390 / 375, 190 * 844 / 812));
    }
  }));
  if (scan) return;
  const guide = scenes.find(scene => scene.id === "guide");
  if (guide) {
    guide.figmaNode = "1:32558";
    await replaceImage(guide, "GuideBubbleImage", "guide-bubble-clean", [1560,432], frame(0,535,390,108));
    const hand = "review-image-jp-eoy-guide-hand";
    if (await exists(hand)) {
      guide.images = guide.images.filter(image => image.key !== "FingerImage");
      guide.images.push({ id: hand, key: "FingerImage", title: "引导手势",
        size: [480,528], slot: frame(247,633,66,60), placement: "instance" });
    }
    const titleColor = "BubbleTitleCopywritingColor";
    for (const field of [guide.palette?.find(color => color.key === titleColor), data.colors.find(color => color.key === titleColor)]) {
      if (field) field.value = "#ffffff";
    }
    guide.regions = [
      { box: frame(90,537,210,28), text: "チュートリアル", ink: titleColor, base: "transparent", color: "#fff", font: 14 / 3.9 },
      { box: frame(47,568,296,51), text: "[回す]をタップしてルーレットを回してください", base: "transparent", color: "#151515", font: 16 / 3.9 },
    ];
  }
  const progress = scenes.find(scene => scene.id === "progressShare");
  if (progress) {
    progress.figmaNode = "1:24556";
    const id = "review-page-jp-eoy-wheel-progressshare-4x";
    if (await exists(id)) {
      progress.preview = { ...progress.preview, id, size: [390, 844] };
      progress.images = [];
      const reward = "SharePanelRewardColor";
      const card = "SharePanelProgressCardBgColor";
      const subtitle = "SharePanelProgressCardSubtitleColor";
      const allowed = [reward, card, subtitle];
      const removed = progress.colors.filter(key => !allowed.includes(key));
      progress.colors = allowed;
      progress.palette = progress.palette?.filter(color => allowed.includes(color.key)).map(color => ({
        ...color, value: color.key === reward ? "#ff6900" : color.key === card ? "#fffdeb" : color.value,
      }));
      data.colors = data.colors.filter(color => !removed.includes(color.key) ||
        scenes.some(scene => scene.colors.includes(color.key)));
      progress.regions = [
        { box: frame(24,477,342,141), bg: card, base: "#fffdeb", radius: 32 / 3.9, kind: "card" },
        { box: frame(48,495,292,25), text: "友だち1人招待でゲット", ink: subtitle,
          base: "transparent", align: "left", font: 18 / 3.9 },
        { box: frame(48,523,292,25), text: "スピン 1 回", ink: reward,
          base: "transparent", align: "left", font: 20 / 3.9 },
        { box: frame(48,562,240,19), text: "あと少しでゲットできるよ〜！", ink: subtitle,
          field: "jpProgressRemainingDescription", base: "transparent", align: "left", font: 12 / 3.9 },
      ];
    }
  }

  const failure = scenes.find(scene => scene.id === "failure");
  if (failure) await replaceImage(failure, "ModalBgImageImage", "reward-coins", [390, 844], frame(0, 0, 390, 844));

  await Promise.all(["winning", "settlement"].map(async id => {
    const scene = scenes.find(item => item.id === id);
    if (!scene) return;
    const winning = id === "winning";
    scene.figmaNode = winning ? "1:32265" : "1:32433";
    await replaceImage(scene, "ModalBgImageImage", "reward-coins", [390, 844], frame(0, 0, 390, 844));
    if (winning) await replaceImage(scene, "Popupimage", "winning-icon", [300, 200], frame(45, 277, 300, 200));
    else await replaceImage(scene, "ModalHeaderImage03Image", "settlement-header", [300, 116], frame(45, 186, 300, 116));
    for (const region of scene.regions ?? []) {
      if (region.field === "gotRewardCongratsTitle" || region.field === "finishPopupCongratsTitle") {
        Object.assign(region, {
          box: winning ? frame(45, 185, 300, 63) : frame(63, 314, 264, 35),
          base: "transparent", radius: undefined, font: 24 / 3.9,
          copy: winning ? "おめでとうございます！\n8,000円分獲得しました。" : "おめでとうございます",
        });
      }
      if (region.ink === "ModalRewardAmountTextColor" || region.ink === "FinishPopupHighlightTextColor") {
        Object.assign(region, { box: winning ? frame(45, 464, 300, 54) : frame(69, 391, 252, 50),
          text: "8,000円分", font: (winning ? 40 : 36) / 3.9, color: "#ffbb2b", ink: winning ? "ModalRewardAmountTextColor" : "FinishPopupHighlightTextColor" });
      }
      if (region.field === "gotRewardClaimBtn" || region.field === "finishPopupOkBtn") {
        Object.assign(region, { box: winning ? frame(95, 548, 200, 56) : frame(69, 469, 252, 48),
          font: (winning ? 20 : 16) / 3.9, radius: 14, base: "#dc272d" });
      }
    }
    const highlight = !winning && scene.palette?.find(color => color.key === "FinishPopupHighlightTextColor");
    if (highlight) highlight.value = "#f7ba2e";
    if (!winning) (scene.regions ??= []).push({
      box: frame(63, 352, 264, 24), base: "transparent", field: "finishPopupDesc",
      copy: "アカウントに報酬が出金されました", index: "21/7", font: 14 / 3.9, color: "#565656",
    });
  }));
}

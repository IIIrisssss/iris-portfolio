import { frame } from "@/components/creative-case-study/TurntableSceneLayout";
import type { Region, ReviewPackage, ReviewScene } from "@/components/creative-case-study/TurntableReviewData";

const imageSizes: Record<string, [number, number]> = {
  AssetIcon03Image: [120, 120],
  AssetIcon07Image: [120, 120],
  BannerAnim01Image: [800, 960],
  BannerAnim02Image: [800, 960],
  BannerAnim03Image: [800, 960],
  BannerCardImage: [1456, 720],
  ButtonIcon01Image: [264, 264],
  ButtonIcon02Image: [264, 264],
  ButtonImage01Image: [488, 232],
  ButtonImage02Image: [488, 232],
  ButtonImage03Image: [872, 480],
  FeatureAreaImage: [1200, 472],
  FirstShareImage: [1200, 1408],
  GuideBubbleImage: [1560, 432],
  IPImage: [536, 560],
  ModalBgImageImage: [1560, 3376],
  ModalHeaderImage03Image: [1200, 464],
  PageBg01Image: [1920, 3376],
  PageTitleImage: [1304, 190],
  ShareImage: [1440, 760],
  SharePanel01BG02Image: [1200, 472],
  SharePanel01BGImage: [1200, 1520],
  SharePanel02BG02Image: [1200, 472],
  SharePanel02BGImage: [1200, 1408],
  SpinWheelBaseImage: [1560, 1728],
  SpinWheelCenterImage: [224, 224],
  SpinWheelImage: [1560, 1560],
  SpinWheelPointerImage: [184, 200],
  SupportErrorImage: [1200, 464],
};

// Full-bleed images use Figma's direct PNG export. Transparent artwork comes from the original SVG artwork groups.
const opaqueImages = new Set(["PageBg01Image", "ShareImage"]);

const colors = {
  SpinWheelTextColor: ["积分色", "#551900", 100],
  ProfileWithdrawBgOffColor: ["不可领取 · 按钮背景", "浅色", 100],
  ProfileThresholdBgGradientStartColor: ["资产进度条 · 渐变起始", "#ff5324", 100],
  ProfileThresholdBg: ["金额标签背景", "#fff8b8", 100],
  BubbleTitleCopywritingColor: ["引导气泡标题文字色", "#ffffff", 100],
} as const;

const assetAliases: Record<string, keyof typeof colors> = {
  AssetAreaProgressFillStartColor: "ProfileThresholdBgGradientStartColor",
  AssetAreaThresholdLabelBgColor: "ProfileThresholdBg",
};

const preservedScenes = new Set(["feed", "taskMulti", "taskVertical", "jpNewYearTask", "reflow"]);

export async function applyBrWheelReview(data: ReviewPackage, assetExists: (file: string) => Promise<boolean>, reference?: ReviewPackage) {
  const scenes = data.groups.flatMap(group => group.scenes).filter(scene => !preservedScenes.has(scene.id));
  data.colors = data.colors.filter(color => color.key !== "MainTitleTextColor");
  for (const scene of scenes) {
    scene.colors = scene.colors.filter(key => key !== "MainTitleTextColor");
    scene.palette = scene.palette?.filter(color => color.key !== "MainTitleTextColor");
  }
  await Promise.all(scenes.flatMap(scene => scene.images.map(async image => {
    const size = imageSizes[image.key];
    if (!size) return;
    const suffix = opaqueImages.has(image.key) ? "" : "-source";
    const file = "review-image-br-wheel-figma-" + image.key.toLowerCase() + suffix + ".webp";
    if (!await assetExists(file)) return;
    Object.assign(image, { src: "/api/turntable-preview/" + file, size, unavailable: false });
  })));

  for (const scene of scenes) {
    const keys = scene.id === "main" ? Object.keys(colors).filter(key => key !== "BubbleTitleCopywritingColor")
      : scene.id === "guide" ? ["BubbleTitleCopywritingColor"] : [];
    for (const key of keys as (keyof typeof colors)[]) {
      const [label, value, opacity] = colors[key];
      const alias = Object.keys(assetAliases).find(candidate => assetAliases[candidate] === key);
      const previous = scene.palette?.find(color => color.key === (alias ?? key));
      scene.colors = [...scene.colors.filter(color => color !== key && color !== alias), key];
      scene.palette = [...scene.palette?.filter(color => color.key !== key && color.key !== alias) ?? [],
        { ...previous, key, label, value, opacity: key === "ProfileWithdrawBgOffColor" ? undefined : opacity,
          options: key === "ProfileWithdrawBgOffColor" ? ["浅色", "深色"] : previous?.options,
          field: key, readonly: false }];
      const entry = data.colors.find(color => color.key === key);
      if (entry) entry.value = value;
      else data.colors.push({ key, label, value, mode: "color", prompt: null });

      for (const region of scene.regions ?? []) {
        if (alias && region.bg === alias) region.bg = key;
        if (region.ink === key) region.color = value;
        if (region.bg === key) region.base = value;
      }
    }

    const layout = reference?.groups.flatMap(group => group.scenes)
      .find(candidate => candidate.id === (scene.id === "success" ? "settlement" : scene.id));
    if (layout) matchLayout(scene, layout);
    if (scene.id === "progressShare") {
      const defaults: Record<string, string> = {
        SharePanelRewardColor: "#ff6900",
        SharePanelProgressFillStartColor: "#ff542c",
        SharePanelProgressFillEndColor: "#ffd72a",
      };
      for (const field of [...scene.palette ?? [], ...data.colors]) {
        if (defaults[field.key]) field.value = defaults[field.key];
      }
    }
  }
}

function matchLayout(scene: ReviewScene, reference: ReviewScene) {
  scene.japaneseWheelLayout = true;
  for (const image of scene.images) {
    // The Brazilian wheel has a different reward order and angle.
    if (scene.id === "main" && image.key === "AssetIcon03Image") continue;
    const slot = reference.images.find(candidate => candidate.key === image.key)?.slot;
    if (slot) image.slot = slot;
  }

  for (const region of scene.regions ?? []) {
    const layout = referenceRegion(scene, reference, region);
    if (layout) {
      if (region.ink !== "SpinWheelTextColor") {
        region.box = layout.box;
        region.angle = layout.angle;
      }
      region.font = layout.font;
      region.radius = layout.radius;
      region.align = layout.align;
    }
    if (scene.id === "success" && region.field === "gotRewardClaimBtn") region.popupRole = "confirmation";
    if (scene.id === "link" && region.field === "sharePanelSpinToWinTitle") {
      region.box = frame(61,280,268,52);
    }
    if (scene.id === "qr" && region.field === "qrInviteFriendsTitle") {
      // Portuguese wraps at the reference size. The BR component has no separate subtitle.
      region.box = frame(63,171,264,64);
    }
    if (scene.id === "firstShare" && region.field === "shareActivityTitle") {
      region.base = "transparent";
    }
    if (scene.id === "progressShare") {
      if (region.field === "sharePanelProgressTitle") Object.assign(region, { box: frame(35,360,320,36), font: 24 / 3.9 });
      if (region.field === "sharePanelProgressDesc") Object.assign(region, { box: frame(42,404,306,45), font: 15 / 3.9, weight: 400 });
      if (region.bg === "SharePanelProgressFillStartColor") region.box = frame(48,584,180,14);
      if (region.ink === "SharePanelProgressEndLabelTextColor") Object.assign(region, { box: frame(290,587,61,18), font: 10 / 3.9 });
    }
  }
  if (scene.id === "success") {
    const title = reference.regions?.find(region => region.field === "finishPopupCongratsTitle");
    const amount = reference.regions?.find(region => region.ink === "FinishPopupHighlightTextColor");
    (scene.regions ??= []).push(
      { box: title?.box ?? frame(63,314,264,35), font: title?.font ?? 24/3.9,
        popupRole: "title", field: "brSuccessTitle", base: "transparent", color: "#191919", text: "Parabéns!" },
      { box: amount?.box ?? frame(69,391,252,50), font: amount?.font ?? 36/3.9,
        popupRole: "amount", ink: "FinishPopupHighlightTextColor", base: "transparent", color: "#bc2421", text: "100.000 P" },
    );
  }
  if (scene.id === "failure") {
    (scene.regions ??= []).push(
      { box: frame(63,366,264,44), font: 21/3.9, popupRole: "title", field: "brFailureTitle",
        base: "transparent", color: "#191919", text: "Não foi possível ajudar" },
      { box: frame(69,418,252,48), font: 16/3.9, popupRole: "confirmation", radius: 14,
        field: "brFailureBtn", base: "#bc2421", color: "#fff", text: "Tentar de novo" },
    );
  }
  if (scene.id === "link") {
    (scene.regions ??= []).push({
      box: frame(57,329,276,24), field: "sharePanelLinkSubtitle", ink: "SharePanelTitleTextColor",
      text: "Compartilhar", base: "transparent", color: "#fff", font: 14/3.9, weight: 400,
    });
  }
  if (scene.id === "firstShare") {
    (scene.regions ??= []).push({
      box: frame(266,541,40,33), font: 7.6, weight: 700, base: "transparent",
      field: "shareActivityExtraSpin", ink: "FeatureAreaTextColor", color: "#fff", text: "+1",
    });
  }
  if (scene.id === "progressShare") {
    (scene.regions ??= []).push({
      box: frame(48,560,240,21), font: 12/3.9, weight: 400, base: "transparent",
      field: "sharePanelProgressRemaining", ink: "SharePanelProgressCardSubtitleColor",
      color: "#181818", align: "left", text: "Só mais um pouquinho e é seu!",
    });
    const icon = scene.images.find(image => image.key === "AssetAreaEndAssetIcon");
    if (icon) icon.slot = frame(298,551,45,45);
  }
}

function referenceRegion(scene: ReviewScene, reference: ReviewScene, region: Region) {
  const alias = Object.keys(assetAliases).find(key => assetAliases[key] === region.bg);
  if (scene.id === "guide") {
    return reference.regions?.find(candidate => region.field === "tutorialTitle"
      ? candidate.ink === "BubbleTitleCopywritingColor" : !candidate.ink);
  }
  const field = scene.id === "success" && region.field === "gotRewardClaimBtn"
    ? "finishPopupOkBtn" : region.field;
  return reference.regions?.find(candidate => field ? candidate.field === field
    : region.ink ? candidate.ink === region.ink : region.bg && candidate.bg === (alias ?? region.bg));
}

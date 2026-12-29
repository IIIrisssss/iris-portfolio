import { frame } from "@/components/creative-case-study/TurntableSceneLayout";
import type { ReviewPackage, ReviewScene } from "@/components/creative-case-study/TurntableReviewData";

const artwork = [
  ["main", "FingerImage", "引导手势", "finger", 231, 684, 60, 66],
  ["main", "AssetIcon01Image", "盘面奖励金币", "coin", 137, 363, 30, 30],
  ["main", "TributeEntryIconImage", "进贡入口图标", "tribute", 324, 666, 66, 66],
  ["winning", "Popupimage", "中奖奖励图标", "popup", 45, 269, 300, 200],
  ["gift", "GiftOpeningGiftCoverBeforeOpenImage", "未开启礼盒", "gift", -1, 295, 390, 320],
  ["opened", "GiftOpeningGiftCoverAfterOpenImage", "已开启礼盒", "opened", 0, 295, 390, 320],
  ["bonus", "GiftOpeningRewardBannerBackgroundImage", "奖励横幅背景", "giftbanner", 40, 557, 350, 96],
] as const;

export async function completeBrWheel(data: ReviewPackage, exists: (file: string) => Promise<boolean>) {
  const scenes = data.groups.flatMap(group => group.scenes);
  const find = (id: string) => scenes.find(scene => scene.id === id);
  const main = find("main");
  if (!main) return;

  const available = new Set(await Promise.all(artwork.map(async ([, , , slug]) =>
    await exists("review-image-br-completion-" + slug + ".webp") ? slug : "")));
  const addScene = (groupId: string, id: string, title: string, figmaNode: string) => {
    const group = data.groups.find(item => item.id === groupId);
    if (!group) return;
    const current = find(id);
    if (current) return current;
    const scene: ReviewScene = {
      id, title, figmaNode, market: "br", scan: false, images: [], colors: [], regions: [], motion: null,
      preview: { ...main.preview, id: "review-page-br-completion-" + id, title },
    };
    group.scenes.push(scene);
    scenes.push(scene);
    return scene;
  };

  const gift = available.has("gift") && addScene("cold", "gift", "开启礼盒", "29:38180");
  const opened = available.has("opened") && addScene("cold", "opened", "礼盒已开启", "29:38290");
  const bonus = opened && available.has("giftbanner") && addScene("cold", "bonus", "限时加奖", "29:38313");
  const winning = available.has("popup") && addScene("assist", "winning", "过程中中奖", "1:25846");

  for (const [sceneId, key, title, slug, x, y, w, h] of artwork) {
    const scene = find(sceneId);
    if (!scene || !available.has(slug) || scene.images.some(image => image.key === key)) continue;
    const id = "review-image-br-completion-" + slug;
    scene.images.push({ id, key, title, size: [w * 4, h * 4], slot: frame(x,y,w,h), placement: "instance",
      src: "/api/turntable-preview/" + id + ".webp" });
  }
  if (gift && !gift.motion) {
    gift.motion = { title: "礼盒打开动效", note: "GiftOpeningAnimation", file: "", unavailable: true };
  }
  if (bonus && opened) {
    const cover = opened.images.find(image => image.key === "GiftOpeningGiftCoverAfterOpenImage");
    if (cover && !bonus.images.some(image => image.key === cover.key)) bonus.images.unshift(cover);
  }

  const showColor = (scene: ReviewScene | undefined, key: string) => {
    if (!scene) return;
    const field = scene.palette?.find(color => color.key === key);
    if (!field) return;
    if (!scene.colors.includes(key)) scene.colors.push(key);
    if (!data.colors.some(color => color.key === key)) {
      data.colors.push({ key, label: field.label, value: field.value, mode: "素材包配置", prompt: null });
    }
  };
  for (const key of ["AssetAreaBalanceTextColor", "AssetAreaThresholdLabelTextColor", "AssetAreaActionEnabledTextColor",
    "AssetAreaActionEnabledBgColor", "AssetAreaActionDisabledTextColor", "wheelSurface"]) showColor(main, key);
  showColor(find("feed"), "lynx_feed_banner_pictures01_background_color");
  showColor(find("success"), "ModalButtonTextColor");
  showColor(find("progressShare"), "SharePanelRewardColor");
  showColor(find("progressShare"), "SharePanelProgressCardSubtitleColor");

  if (winning) {
    const amount = { key: "ModalRewardAmountTextColor", label: "奖励金额文字色", value: "#fff61b" };
    winning.palette = [{ ...amount, field: amount.key, opacity: 100 }];
    winning.regions = [
      { field: "gotRewardCongratsTitle", box: frame(45,189,300,60), base: "transparent", text: "Parabéns! Você ganhou", font: 24/3.9, color: "#f6f6f6" },
      { field: "gotRewardAmount", ink: amount.key, box: frame(45,469,300,48), base: "transparent", text: "8.000 P", font: 40/3.9, color: amount.value },
      { field: "gotRewardClaimBtn", bg: "ModalButtonBgColor", ink: "ModalButtonTextColor", box: frame(95,548,200,56),
        base: "#bc2421", text: "Resgatar", font: 20/3.9, radius: 14, color: "#fff" },
    ];
    showColor(winning, amount.key);
  }
}

import type { ColorBounds } from "./TurntableColorLocations";
import type { ReviewScene } from "./TurntableReviewData";

// Percentages within the original phone captures. These mark regions, not editable layers.
const areas: Record<string, ColorBounds> = {
  PageBg01Image: [2, 2, 96, 96], PageTitleImage: [15, 5, 70, 8],
  SpinWheelBaseImage: [9, 68, 82, 10], SpinWheelImage: [3, 32, 94, 44],
  SpinWheelCenterImage: [40, 49, 20, 10], SpinWheelPointerImage: [42, 29, 16, 12],
  IPImage: [0, 57, 34, 20], AssetAreaEndAssetIcon: [74, 19, 18, 8],
  AssetIcon03Image: [9, 36, 82, 35], ButtonImage03Image: [25, 78, 50, 13],
  ButtonImage04Image: [25, 78, 50, 13], FingerImage: [36, 76, 30, 18],
  ButtonImage01Image: [1, 80, 22, 12], ButtonIcon01Image: [2, 80, 17, 7],
  ButtonImage02Image: [77, 80, 22, 12], ButtonIcon02Image: [81, 79, 16, 7],
  TributeEntryIconImage: [77, 62, 21, 13], TributeEntryButtonImage: [77, 65, 21, 13],
  NaviBar1IconImage: [2, 3, 13, 8], NaviBar2IconImage: [62, 3, 12, 8],
  NaviBar3IconImage: [74, 3, 12, 8], NaviBar4IconImage: [86, 3, 12, 8],
  ShareImage: [5, 21, 90, 25], ogImage: [5, 16, 90, 25],
  GuideBubbleImage: [5, 34, 90, 31], ModalBgImageImage: [8, 28, 84, 48],
  ModalHeaderImage03Image: [15, 28, 70, 21], SupportErrorImage: [11, 28, 78, 21],
  ReflowBigCardMainImage: [6, 22, 88, 45], ReflowBigCardVideoPoster: [5, 20, 90, 47],
  ReflowBigCardBgImage: [1, 1, 98, 98], SharePanel01BGImage: [3, 35, 94, 48],
  SharePanel01BG02Image: [3, 65, 94, 22], SharePanel02BGImage: [2, 43, 96, 44],
  SharePanel02BG02Image: [3, 65, 94, 22], FirstShareImage: [3, 51, 94, 33],
  FeatureAreaImage: [5, 68, 90, 18], AssetIcon07Image: [8, 64, 24, 16],
  cardBannerImg: [64, 2, 34, 20], HighReachCardBannerImg: [1, 2, 30, 20],
  BannerCardImage: [61, 1, 37, 20], TributeSharePanelHeaderImage: [14, 38, 72, 14],
  TributeLandingPageIcon02: [34, 5, 32, 14], TributeLandingPageImage: [8, 19, 84, 29],
  mentorRewardDialogImg: [14, 29, 72, 19], menteeSupportFailedDialogImg: [10, 29, 80, 21],
  SharePanelBgImage: [3, 26, 94, 53], SharePanelFooterImage: [3, 53, 94, 26],
  saveSheetBgImg: [3, 26, 94, 52], saveQrCodeImg: [28, 40, 44, 25],
};
export function imageArea(scene: ReviewScene, id: string): ColorBounds | undefined {
  const image = scene.images.find((item) => item.id === id);
  if (!image) return;
  const key = image.key;
  if (!key) return image.title === "IP" ? [25, 80, 50, 15] : [3, 4, 94, 92];
  if (key.startsWith("lynx_")) return key.endsWith("background_image") ? [1, 1, 98, 98] : [2, 22, 96, 40];
  if (key.startsWith("iap_")) return [2, 5, 16, 9];
  if (key.startsWith("BannerAnim")) return [2, 32, 96, 34];
  if (key === "cardBannerImg" && scene.id === "taskVertical") return [1, 1, 30, 20];
  if (key === "ShareImage" && id.includes("jp-wheel")) return [4, 16, 92, 26];
  return areas[key];
}

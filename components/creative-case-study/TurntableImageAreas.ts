import type { ColorBounds } from "./TurntableColorLocations";
import type { ReviewScene } from "./TurntableReviewData";

// Percentages of the full capture. A per-instance rect takes precedence, so one
// field can appear at different coordinates in different states of a page.
const areas: Record<string, ColorBounds> = {
  PageBg01Image: [0, 0, 100, 100], PageTitleImage: [14, 6, 72, 6],
  SpinWheelBaseImage: [3, 30, 94, 51], SpinWheelImage: [3, 32, 94, 44],
  SpinWheelCenterImage: [43, 50, 14, 7], SpinWheelPointerImage: [44, 31, 12, 6],
  IPImage: [0, 62, 37, 18], AssetAreaEndAssetIcon: [73, 21, 14, 7],
  AssetIcon03Image: [24, 55, 10, 5], ButtonImage03Image: [22, 78, 56, 14],
  ButtonImage04Image: [22, 78, 56, 14], FingerImage: [63, 82, 17, 7],
  ButtonImage01Image: [0, 85, 21, 7], ButtonIcon01Image: [0, 79, 17, 8],
  ButtonImage02Image: [79, 85, 21, 7], ButtonIcon02Image: [83, 79, 17, 8],
  TributeEntryIconImage: [83, 79, 17, 8], TributeEntryButtonImage: [79, 85, 21, 7],
  NaviBar1IconImage: [3, 4, 10, 5], NaviBar2IconImage: [64, 4, 10, 5],
  NaviBar3IconImage: [76, 4, 10, 5], NaviBar4IconImage: [87, 4, 10, 5],
  ShareImage: [5, 21.5, 90, 24], ogImage: [3, 17, 94, 23],
  GuideBubbleImage: [0, 62, 100, 13], ModalBgImageImage: [0, 0, 100, 100],
  ModalHeaderImage03Image: [14, 19, 72, 14], SupportErrorImage: [12, 27, 76, 14],
  ReflowBigCardMainImage: [7, 22, 86, 46], ReflowBigCardVideoPoster: [7, 22, 86, 46],
  ReflowBigCardBgImage: [7, 22, 86, 46], SharePanel01BGImage: [12, 24, 78, 45],
  SharePanel01BG02Image: [12, 56, 78, 13], SharePanel02BGImage: [12, 38, 78, 42],
  SharePanel02BG02Image: [12, 66, 78, 14], FirstShareImage: [12, 38, 78, 42],
  FeatureAreaImage: [12, 66, 78, 14], AssetIcon07Image: [73, 68, 10, 5],
  cardBannerImg: [68, 2, 28, 19], HighReachCardBannerImg: [9, 10, 23, 14],
  BannerCardImage: [3, 4, 94, 21], TributeSharePanelHeaderImage: [12, 42, 76, 11],
  TributeLandingPageIcon02: [42, 9, 16, 8], TributeLandingPageImage: [9, 31, 82, 24],
  mentorRewardDialogImg: [12, 24, 76, 15], menteeSupportFailedDialogImg: [12, 28, 76, 15],
  SharePanelBgImage: [12, 26, 78, 46], SharePanelFooterImage: [12, 58, 78, 14],
  saveSheetBgImg: [12, 26, 78, 52], saveQrCodeImg: [34, 42, 32, 15],
};

export function imageArea(scene: ReviewScene, id: string): ColorBounds | undefined {
  const image = scene.images.find((item) => item.id === id);
  if (!image) return;
  if (image.slot) {
    // Backgrounds and side buttons sometimes bleed beyond the phone mask.
    const [x, y, width, height] = image.slot;
    const left = Math.max(0, x), top = Math.max(0, y);
    return [left, top, Math.min(100, x + width) - left, Math.min(100, y + height) - top];
  }
  const key = image.key;
  if (!key) return image.title === "IP" ? [6, 81, 41, 12] : [0, 0, 100, 100];
  if (key.startsWith("lynx_")) return key.endsWith("background_image") ? [0, 0, 100, 100] : [0, 19, 100, 38];
  if (key.startsWith("iap_")) return [5, 6, 12, 6];
  if (key.startsWith("BannerAnim")) return [49, scene.id === "coldEnd" ? 19 : 25, 51, 28];
  if (key === "cardBannerImg" && scene.id === "taskVertical") return areas.HighReachCardBannerImg;
  if (key === "ShareImage" && id.includes("jp-wheel")) return [4, 19, 92, 24];
  if (scene.id === "expired") return [6, 39, 88, 34];
  if (scene.id === "progressShare") return [6, 62, 88, 18];
  if (scene.id === "success" && key === "ModalHeaderImage03Image") return [12, 29, 76, 14];
  return areas[key];
}

import type { Asset } from "./TurntableWorkbenchAssets";

export type ColorBounds = [left: number, top: number, width: number, height: number];

type ColorLocation = { sceneId: string; bounds: ColorBounds; part: string };

const reference = (index: number, title: string): Asset => ({
  id: `translation-page-${index}`, title, size: [223, 485],
});

// These snapshots are from the matching scenes in the package. The guide reference is an isolated asset.
export const colorReferenceImages: Record<string, Asset> = {
  taskMulti: reference(1, "任务页 · 高触达卡 · 多卡样式"),
  taskVertical: reference(3, "任务页 · 高触达卡 · 纵向样式"),
  taskEntry: reference(4, "任务页 · 活动入口卡 · 有剩余次数"),
  settlement: reference(26, "结算完成弹窗"),
  guide: { id: "guide", title: "引导气泡素材", size: [1560, 432] },
};

const at = (sceneId: string, bounds: ColorBounds, part: string): ColorLocation => ({ sceneId, bounds, part });

function bannerGradient(banner: 1 | 2, end: boolean) {
  const left = end ? 54 : banner === 1 ? 4 : 15;
  const width = end ? 44 : 54 - left;
  const top = banner === 1 ? 43 : 55;
  return [
    ...["cold1", "cold2", "cold3"].map((sceneId) => at(sceneId, [left, top, width, 13], `横幅 ${banner} · 渐变${end ? "终点" : "起点"}`)),
    at("coldEnd", [left, top - 9, width, 13], `横幅 ${banner} · 渐变${end ? "终点" : "起点"}`),
    at("guide", [left, banner === 1 ? 1 : 28, width, banner === 1 ? 29 : 63], `气泡色块 ${banner} · 渐变${end ? "终点" : "起点"}`),
  ];
}

export const turntableColorLocations: Record<string, ColorLocation[] | undefined> = {
  lynx_feed_banner_pictures01_title_color: [at("feed", [10, 90, 87, 5], "底部主标题")],
  lynx_feed_banner_pictures01_subtitle_color: [at("feed", [10, 95, 68, 3], "主标题下方的副标题")],
  lynx_feed_banner_pictures01_highlight_title_color: [at("feed", [57, 90, 40, 5], "主标题内的强调文字")],
  lynx_feed_banner_pictures01_button_content_color: [at("feed", [62, 98, 30, 2], "开始按钮文字")],
  lynx_feed_banner_pictures01_button_background_color: [at("feed", [55, 97, 43, 3], "开始按钮底色")],
  lynx_feed_banner_pictures01_not_interest_button_content_color: [at("feed", [13, 98, 33, 2], "不感兴趣按钮文字")],
  lynx_feed_banner_pictures01_not_interest_button_background_color: [at("feed", [6, 97, 46, 3], "不感兴趣按钮底色")],
  SpinWheelTextColor: [at("main", [16, 51, 78, 34], "转盘扇区内的奖励数值")],
  ParticipationCountTextColor: [at("main", [32, 94, 46, 5], "抽奖按钮下方的剩余次数")],
  SharePanelTitleTextColor: [
    at("qr", [16, 28, 70, 14], "分享面板标题"),
    at("link", [17, 42, 70, 10], "分享面板标题"),
    at("firstShare", [16, 42, 72, 12], "分享面板标题"),
  ],
  ShareGetChanceTitleTextColor: [at("firstShare", [16, 42, 72, 12], "首次分享领次数的标题气泡")],
  FeatureAreaTextColor: [at("firstShare", [20, 72, 43, 8], "分享面板下方的特权区文字")],
  SharePanelProgressCardBgColor: [at("progressShare", [11, 64, 85, 18], "分享面板的奖励进度卡底色")],
  ModalButtonBgColor: [
    at("coldEnd", [23, 63, 62, 8], "分享按钮底色"),
    at("success", [19, 52, 68, 6], "助力成功弹窗按钮底色"),
    at("settlement", [18, 56, 64, 7], "结算完成弹窗按钮底色"),
  ],
  FinishPopupHighlightTextColor: [at("settlement", [25, 44, 50, 9], "结算完成弹窗的奖励数值")],
  Banner01BgGradientStartColor: bannerGradient(1, false),
  Banner01BgGradientEndColor: bannerGradient(1, true),
  Banner02BgGradientStartColor: bannerGradient(2, false),
  Banner02BgGradientEndColor: bannerGradient(2, true),
  BubbleTitleCopywritingColor: [at("guide", [20, 25, 60, 35], "引导气泡标题区域")],
  BannerCardTextColor: [at("taskEntry", [8, 8, 61, 9], "活动入口卡文字")],
  AssetAreaCardBgColor: [at("main", [12, 19, 82, 15], "主页上方的资产卡底色")],
  TimeTextColor: [at("main", [17, 15, 69, 4], "主标题下方的活动时间")],
  cardBgColor: [at("taskMulti", [5, 2, 91, 20], "高触达卡底色")],
  cardBtnBgColor: [at("taskMulti", [11, 15, 43, 5], "高触达卡按钮底色")],
  cardBtnTextColor: [at("taskMulti", [22, 16, 22, 3], "高触达卡按钮文字")],
  cardRewardColor: [at("taskMulti", [40, 6, 24, 6], "高触达卡的奖励数值")],
  ProgressBarFinishColor: [at("taskVertical", [31, 20, 15, 4], "进度条已完成段的起点")],
  ProgressBarFinishEndColor: [at("taskVertical", [46, 20, 13, 4], "进度条已完成段的终点")],
  ProgressBarUnfinishColor: [at("taskVertical", [53, 20, 17, 4], "进度条未完成段")],
  ReflowBigCardHighlightColor: [at("reflow", [14, 60, 50, 6], "回流页大卡片内的奖励强调文字")],
  ShareImageTitleColor: [at("og", [11, 26, 55, 8], "分享图内的主标题区域")],
  ShareImageTextColor: [at("og", [11, 34, 55, 8], "分享图内的说明文字区域")],
};

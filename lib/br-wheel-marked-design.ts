import { brFeedBackground, frame } from "@/components/creative-case-study/TurntableSceneLayout";
import type { ReviewPackage, ReviewScene } from "@/components/creative-case-study/TurntableReviewData";

const previews = [
  ["feed", "1:23246"], ["taskEntry", "1:23306"], ["main", "1:18216"], ["og", "1:22327"],
  ["cold1", "1:18454"], ["cold2", "1:18955"], ["cold3", "1:18942"], ["reflow", "1:23067"],
] as const;

type ImageField = ReviewScene["images"][number];
type MarkedImage = {
  scene: string;
  key: string;
  file: string;
  size: ImageField["size"];
  slot?: ImageField["slot"];
  title?: string;
};

const fields: MarkedImage[] = [
  { scene: "feed", key: "lynx_feed_banner_pictures01_background_image", file: "background", size: [2800,6064], slot: brFeedBackground },
  { scene: "feed", key: "lynx_feed_banner_pictures01_animation_cover_image", file: "cover", size: [1572,1548], slot: frame(-2,107,393,387) },
  { scene: "feed", key: "lynx_feed_banner_pictures01_animation_picture", file: "picture", size: [1572,1548], slot: frame(-2,107,393,387) },
  { scene: "feed", key: "lynx_feed_banner_pictures01_selling_point_image", file: "selling", size: [320,320], slot: frame(32,543,80,80), title: "卖点图标" },
  { scene: "taskEntry", key: "BannerCardImage", file: "banner-current", size: [2912,1440], slot: frame(13,226,364,180) },
  { scene: "taskMulti", key: "cardBannerImg", file: "multicard", size: [440,664] },
  { scene: "taskVertical", key: "HighReachCardBannerImg", file: "highreach", size: [528,672] },
  { scene: "og", key: "ShareImage", file: "share", size: [1440,760], slot: [8/3.75,217/8.12,360/3.75,190/8.12] },
];

const homeArt = [
  ["SpinWheelImage", "rim", 390, 390, 0, 254],
  ["SpinWheelBaseImage", "base", 390, 432, 0, 254],
  ["SpinWheelCenterImage", "center", 56, 56, 167, 421],
  ["SpinWheelPointerImage", "pointer", 46, 50, 175, 268],
  ["PageTitleImage", "title", 326, 48, 32, 68],
  ["IPImage", "ip", 134, 140, 0, 528],
  ["ButtonImage01Image", "left-figma-color-4x", 122, 58, -39, 717],
  ["ButtonImage02Image", "right-figma-color-4x", 122, 58, 309, 718],
  ["ButtonImage03Image", "spin", 218, 120, 86, 657],
  ["ButtonIcon01Image", "plus-figma-color-4x", 66, 66, 0, 666],
  ["ButtonIcon02Image", "qr-figma-color-4x", 66, 66, 324, 666],
  ["AssetIcon03Image", "chest-figma-color-4x", 30, 30, 104, 434],
] as const;

const additionalHomeArt = [
  { key: "ButtonImage04Image", title: "转盘按钮 · 禁用", file: "spin-disabled", size: [872,480], slot: frame(86,657,218,120) },
  { key: "NaviBar2IconImage", title: "导航 · 音效开启", file: "nav-sound", size: [128,128], slot: frame(302,53,32,32) },
  { key: "NaviBar3IconImage", title: "导航 · 音效关闭", file: "nav-muted", size: [128,128], slot: frame(302,53,32,32) },
  { key: "NaviBar4IconImage", title: "导航 · 规则", file: "nav-info", size: [128,128], slot: frame(342,53,32,32) },
  { key: "ButtonBGImage", title: "按钮区域底图", file: "button-background", size: [3840,1280], slot: frame(-45,684,480,160) },
  { key: "TributeEntryButtonImage", title: "连击奖励入口", file: "tribute-entry", size: [976,464], slot: frame(308,716,122,58) },
] satisfies Array<Pick<ImageField, "key" | "title" | "size" | "slot"> & { file: string }>;

const shareDesigns = [
  { id: "qr", node: "1:21925", top: 154, titleField: "qrInviteFriendsTitle", subtitleField: "qrInviteFriendsSubtitle",
    title: "Convide seus amigos", subtitle: "Peça aos seus amigos para escanearem seu código QR e baixarem o {$appName}." },
  { id: "link", node: "1:20607", top: 262, titleField: "sharePanelSpinToWinTitle", subtitleField: "sharePanelLinkSubtitle",
    title: "Gire pra ganhar", subtitle: "Convide gente nova para o TikTok Lite e ganhe mais giros!" },
] as const;

const homeColors: Record<string, string> = {
  wheelSurface: "橙色",
  SpinWheelTextColor: "#601b00",
  AssetAreaCardBgColor: "#970606",
  AssetAreaProgressTrackColor: "黑色",
  AssetAreaBalanceTextColor: "白色",
  AssetAreaActionEnabledBgColor: "#fbd82d",
  AssetAreaActionEnabledTextColor: "#c41c1d",
  ProfileThresholdBgGradientStartColor: "#ff5324",
  AssetAreaProgressFillEndColor: "#fff429",
  ProfileThresholdBg: "#e6471c",
  AssetAreaThresholdLabelTextColor: "#ffffff",
};

async function applyHomeDesign(scene: ReviewScene, data: ReviewPackage, exists: (file: string) => Promise<boolean>) {
  // Render the localised screen and selectable wheel layers instead of the Figma sample copy.
  scene.designPreview = false;
  scene.images = scene.images.filter(image => image.key !== "SpinWheelBgImage");
  await Promise.all(homeArt.map(async ([key, name, width, height, x, y]) => {
    const image = scene.images.find(pic => pic.key === key);
    const file = "review-image-br-home-" + name + ".webp";
    if (!image || !await exists(file)) return;
    Object.assign(image, { src: "/api/turntable-preview/" + file, size: [width * 4, height * 4],
      slot: frame(x, y, width, height), unavailable: false });
  }));

  for (const {file, ...asset} of additionalHomeArt) {
    const id = "review-image-br-home-" + file;
    if (!await exists(id + ".webp")) continue;
    const artwork = { ...asset, src: "/api/turntable-preview/" + id + ".webp", unavailable: false };
    const current = scene.images.find(image => image.key === asset.key);
    if (current) Object.assign(current, artwork);
    else scene.images.push({ id, placement: "instance", ...artwork });
  }

  for (const field of [...scene.palette ?? [], ...data.colors]) {
    if (homeColors[field.key]) field.value = homeColors[field.key];
  }
  const progressKeys = ["AssetAreaProgressTrackColor", "ProfileThresholdBgGradientStartColor", "AssetAreaProgressFillEndColor"];
  for (const key of [...progressKeys, "wheelSurface"]) {
    if (!scene.colors.includes(key)) scene.colors.push(key);
  }
  for (const key of progressKeys) {
    const field = scene.palette?.find(color => color.key === key);
    if (field && !data.colors.some(color => color.key === key)) {
      data.colors.push({key, label: field.label, value: field.value, mode: "素材包配置", prompt: null});
    }
  }
  for (const region of scene.regions ?? []) {
    if (region.bg === "AssetAreaCardBgColor") region.box = frame(32,140,326,120);
    if (region.field === "balanceWithdrawButton") region.box = frame(264,156,78,28);
    if (region.ink === "ParticipationCountTextColor") region.box = frame(112,766,166,22);
    if (region.ink === "AssetAreaBalanceTextColor") {
      region.align = "left";
      region.box = region.field === "balanceAmountLeftDesc"
        ? frame(60,198,200,22) : frame(60,155,184,30);
    }
    if (region.bg === "AssetAreaProgressTrackColor") region.box = frame(60,223,230,12);
    if (region.bg === "ProfileThresholdBgGradientStartColor") region.box = frame(61,224,166,10);
    if (region.bg === "ProfileThresholdBg") region.box = frame(272,226,62,17);
  }
  const threshold = scene.images.find(image => image.key === "AssetAreaEndAssetIcon");
  if (threshold) threshold.slot = frame(283,197,42,43);
}

export async function applyBrWheelMarkedDesign(data: ReviewPackage, exists: (file: string) => Promise<boolean>) {
  const scenes = new Map(data.groups.flatMap(group => group.scenes).map(scene => [scene.id, scene]));

  await Promise.all(previews.map(async ([id, node]) => {
    const scene = scenes.get(id);
    const file = "review-page-br-marked-" + id.toLowerCase() + ".webp";
    if (!scene || !await exists(file)) return;
    scene.preview.src = "/api/turntable-preview/" + file;
    scene.preview.size = id === "og" ? [1500,3248] : [1560,3376];
    scene.figmaNode = node;
    scene.designPreview = true;
    scene.markedBrPreview = true;
  }));

  for (const design of shareDesigns) {
    const scene = scenes.get(design.id);
    const file = "review-page-br-marked-" + design.id + ".webp";
    if (!scene || !await exists(file)) continue;

    scene.preview.src = "/api/turntable-preview/" + file;
    scene.preview.size = [1560,3376];
    scene.figmaNode = design.node;
    scene.markedBrPreview = true;
    scene.designPreview = false;

    const regions = scene.regions ??= [];
    const title = regions.find(region => region.field === design.titleField);
    if (title) Object.assign(title, {
      box: design.id === "qr" ? frame(57,174,276,34) : frame(69,design.top + 24,252,30),
      font: 24/3.9, base: "transparent",
      recordedCopy: title.copy, copy: design.title, text: design.title, color: "#fff",
    });
    const subtitle = {
      field: design.subtitleField, ink: "SharePanelTitleTextColor", base: "transparent", color: "#fff",
      box: frame(69,design.top + 58,252,design.id === "qr" ? 54 : 36), font: 14/3.9, text: design.subtitle,
    };
    const current = regions.find(region => region.field === design.subtitleField);
    if (current) Object.assign(current, subtitle);
    else regions.push(subtitle);
  }

  for (const field of fields) {
    const scene = scenes.get(field.scene);
    const id = "review-image-br-marked-" + field.file;
    if (!scene || !await exists(id + ".webp")) continue;
    const exported = { src: "/api/turntable-preview/" + id + ".webp", size: field.size, unavailable: false };
    const existing = scene.images.find(image => image.key === field.key);
    if (existing) Object.assign(existing, exported, { slot: field.slot ?? existing.slot });
    else if (field.title) {
      scene.images.push({ id, key: field.key, title: field.title, slot: field.slot, placement: "instance", ...exported });
    }
  }

  const reflow = scenes.get("reflow");
  if (reflow) reflow.images = reflow.images.filter(image => image.key !== "ReflowBigCardMainImage" && image.key !== "ReflowBigCardBgImage");

  const layeredPreviews = [
    ["cold1", ["BannerAnim01Image"]],
    ["cold2", ["BannerAnim02Image"]],
    ["cold3", ["BannerAnim03Image"]],
    ["feed", ["lynx_feed_banner_pictures01_background_image", "lynx_feed_banner_pictures01_animation_cover_image", "lynx_feed_banner_pictures01_selling_point_image"]],
    ["reflow", ["ReflowBigCardVideoPoster"]],
  ] as const;
  await Promise.all(layeredPreviews.map(async ([id, keys]) => {
    const scene = scenes.get(id);
    if (!scene?.markedBrPreview || !keys.every(key => scene.images.some(image => image.key === key))) return;
    const plates = Array.from({ length: keys.length + 1 }, (_, index) => "review-page-br-strata-" + id + "-" + index);
    if (!(await Promise.all(plates.map(plate => exists(plate + ".webp")))).every(Boolean)) return;
    if (id.startsWith("cold")) {
      const art = "review-image-br-strata-" + id + "-art.webp";
      const image = scene.images.find(pic => pic.key === keys[0]);
      if (!image || !await exists(art)) return;
      image.src = "/api/turntable-preview/" + art;
      image.size = [800,960];
      image.slot = frame(190,186,200,240);
    }
    if (id === "cold3") {
      const buttonless = "review-page-br-strata-cold3-0-buttonless";
      const final = scenes.get("coldEnd");
      const button = final?.regions?.find(region => region.field === "coldStartGoToShare");
      if (button && await exists(buttonless + ".webp")) {
        plates[0] = buttonless;
        (scene.regions ??= []).push({ ...button, box: frame(80,558,230,52),
          font: 16/3.9, weight: 600, radius: 26/3.9 });
        for (const key of ["ModalButtonBgColor", "ModalButtonTextColor"]) {
          if (!scene.colors.includes(key)) scene.colors.push(key);
          const config = final?.palette?.find(color => color.key === key);
          if (config && !scene.palette?.some(color => color.key === key)) (scene.palette ??= []).push(config);
        }
      }
    }
    scene.markedLayers = { plates, imageKeys: [...keys] };
  }));

  const main = scenes.get("main");
  if (main?.markedBrPreview) await applyHomeDesign(main, data, exists);

  const entry = scenes.get("taskEntry");
  if (entry?.markedBrPreview) {
    const amount = (entry.regions ??= []).find(region => region.ink === "BannerCardTextColor");
    if (amount) Object.assign(amount, {
      box: frame(28,296,160,40), label: "奖励金额", field: "bannerCardRewardAmount",
      copy: "R$110", index: "1001/1", text: "R$110", color: "#fff61b", font: 32/3.9, weight: 700, align: "left",
    });
    for (const color of [...entry.palette ?? [], ...data.colors]) {
      if (color.key === "BannerCardTextColor") {
        color.label = "奖励金额文字色";
        color.value = "#fff61b";
      }
    }
  }

  const setColor = (key: string, value: string) => {
    for (const field of data.colors) if (field.key === key) field.value = value;
    for (const scene of scenes.values()) {
      for (const field of scene.palette ?? []) if (field.key === key) field.value = value;
      for (const region of scene.regions ?? []) {
        if (region.bg === key) region.base = value;
        if (region.ink === key) region.color = value;
      }
    }
  };
  setColor("ProgressBarUnfinishColor", "#561013");
  setColor("cardBgColor", "#be2727");
  setColor("ReflowBigCardHighlightColor", "#f4e115");
  setColor("AssetAreaActionDisabledTextColor", "浅色");
  for (const [key, value] of Object.entries({
    Banner01BgGradientStartColor: "#fc930b", Banner01BgGradientEndColor: "#ed7709",
    Banner02BgGradientStartColor: "#b80900", Banner02BgGradientEndColor: "#f44922",
  })) {
    for (const field of data.colors) if (field.key === key) field.value = value;
    for (const scene of scenes.values()) {
      if (!scene.markedLayers || !scene.id.startsWith("cold")) continue;
      for (const field of scene.palette ?? []) if (field.key === key) field.value = value;
    }
  }

  const feed = scenes.get("feed");
  if (feed?.markedBrPreview) {
    const prefix = "lynx_feed_banner_pictures01_";
    setColor(prefix + "background_color", "#2e0712");
    setColor(prefix + "subtitle_color", "白色");
    setColor(prefix + "button_background_color", "#ffc400");
    setColor(prefix + "button_content_color", "黑色");
    setColor(prefix + "not_interest_button_content_color", "#d7cdd0");
    const area = (x: number, y: number, width: number, height: number) => frame(x,y,width,height);
    const key = prefix + "selling_point_background_color";
    const label = "FeedBanner 卡片 1 卖点背景色";
    const value = "深色样式";
    if (!feed.colors.includes(key)) feed.colors.push(key);
    if (!data.colors.some(item => item.key === key)) data.colors.push({key, label, value, mode: "AI 从候选色里选", prompt: null});
    if (!feed.palette?.some(item => item.key === key)) (feed.palette ??= []).push({
      key, field: key, label, value, options: ["深色样式", "浅色样式"],
    });
    feed.regions = [
      { box: area(16,526,358,100), kind: "card", bg: key, radius: 18/3.9, base: "#ffffff14" },
      { box: area(24,443,342,78), field: "brFeedTitle", ink: prefix + "title_color",
        accent: prefix + "highlight_title_color", base: "transparent", color: "#fff", font: 27/3.9,
        text: "Gire a roleta e ganhe\naté R$100 no Halloween!", align: "left", weight: 700 },
      { box: area(128,550,230,23), field: "brFeedReward", text: "Ganhe até R$100", base: "transparent",
        color: "#fff", font: 17/3.9, weight: 700, align: "left" },
      { box: area(128,580,230,36), field: "brFeedSubtitle", ink: prefix + "subtitle_color",
        text: "Convide amigos para girar a roleta\ne ganhar recompensas.", base: "transparent",
        color: "#fff", font: 13/3.9, align: "left", weight: 400 },
      { box: area(16,649,174,52), field: "brFeedCancelButton", text: "Não tenho interesse",
        ink: prefix + "not_interest_button_content_color", bg: prefix + "not_interest_button_background_color",
        base: "#ffffff1f", font: 16/3.9, radius: 8, color: "#ffffffcf", weight: 600 },
      { box: area(200,649,174,52), field: "brFeedStartButton", text: "Começar",
        ink: prefix + "button_content_color", bg: prefix + "button_background_color",
        base: "#ffc400", font: 16/3.9, radius: 8, color: "#171717", weight: 600 },
    ];
  }

  const success = scenes.get("success");
  if (success) {
    success.figmaNode = "1:25794";
    const header = success.images.find(image => image.key === "ModalHeaderImage03Image");
    const file = "review-image-br-marked-success-header.webp";
    if (header) {
      header.slot = frame(45,186,300,116);
      if (await exists(file)) Object.assign(header, { src: "/api/turntable-preview/" + file, size: [1200,464] });
    }
    success.regions = [
      { box: frame(69,318,252,30), field: "brSuccessTitle", popupRole: "title", base: "transparent",
        color: "#000", font: 24/3.9, text: "Parabéns!" },
      { box: frame(69,356,252,36), field: "brSuccessDescription", popupRole: "description", base: "transparent",
        color: "#555", font: 14/3.9, weight: 600, text: "Suas recompensas foram transferidas pra sua conta." },
      { box: frame(69,412,252,43), field: "brSuccessAmount", popupRole: "amount", base: "transparent",
        color: "#ffc300", font: 36/3.9, text: "77P" },
      { box: frame(69,487,252,48), field: "brSuccessButton", popupRole: "confirmation", bg: "FinishPopupHighlightTextColor", ink: "ModalButtonTextColor",
        base: "#cb1a29", color: "#fff", font: 16/3.9, radius: 8, text: "OK" },
    ];
    const buttonColorKey = "FinishPopupHighlightTextColor";
    if (!success.colors.includes(buttonColorKey)) success.colors.push(buttonColorKey);
    setColor(buttonColorKey, "#cb1a29");
    for (const field of [...data.colors, ...success.palette ?? []]) {
      if (field.key === "FinishPopupHighlightTextColor") field.label = "结算完成按钮背景色";
    }
  }
}

import type { ReviewPackage, ReviewScene, Region } from "./TurntableReviewData";
import { imageArea } from "./TurntableImageAreas";

type Box = NonNullable<ReviewScene["images"][number]["slot"]>;
type Pic = ReviewScene["images"][number];

// Figma uses a 390 × 844 artboard. Keep the unclipped rectangle, even when the
// asset bleeds beyond the edges. Only the location marker is clipped.
export function frame(x: number, y: number, w: number, h: number): Box {
  return [x / 3.9, y / 8.44, w / 3.9, h / 8.44];
}

// Both Brazilian feeds use the same oversized, top-aligned Figma background.
export const brFeedBackground = frame(-149, -1, 700, 1516);
export const reflowCard = frame(28,136,334,390);
export const coldSkip = frame(306,59,56,31);
export const coldShare = frame(80,559,230,48);

// Long QR pages use the JP design sheet inside one 390 × 844 viewport.
export const scanSheetHeight = 1320;
export function scanRect(x:number,y:number,w:number,h:number):Box {
  return [x/3.9,y*100/scanSheetHeight,w/3.9,h*100/scanSheetHeight];
}

function layoutScanReward(scene: ReviewScene) {
  for (const image of scene.images) {
    if (image.key === "bgImg") {
      // Both sources fade to transparent, but the BR header is taller.
      image.slot=scanRect(0,0,390,390*image.size[1]/image.size[0]);
    }
    if (image.key === "bgCenterImg") image.slot=scanRect(0,632,390,72);
    if (image.key === "bgBottomImg") image.slot=scanRect(0,632,390,747);
  }
}

export function isScanReward(scene?:ReviewScene) {
  return (scene?.market==="jp" && scene.id==="scanReward") ||
    (scene?.scan && scene.id==="main" && (scene.market==="jp" || scene.market==="br"));
}

export function layeredTemplate(scene?:ReviewScene) {
  return scene?.id==="feed" || scene?.japaneseWheelLayout || (scene?.market==="br" && scene.scan) || isScanReward(scene) || (scene?.market==="jp" && (
    scene.id==="og" || (!scene.scan && ["gift","opened","bonus","qr","link","firstShare","progressShare","settlement"].includes(scene.id))
  ));
}

export function fieldName(key: string) {
  return key.replace(/^lynx_feed_banner_pictures01_/, "lynx_feed_banner_pictures.0.")
    .replace(/\.animation_/, ".animation.").replace(/^iap_instant_scan_code_support.icon$/, "icon");
}

// Mutually exclusive runtime states must never be drawn on top of each other.
export function stateGroup(scene: string, key: string) {
  if (scene === "main") {

    if (["NaviBar2IconImage","NaviBar3IconImage"].includes(key)) return "sound";
    if (["ButtonImage03Image","ButtonImage04Image"].includes(key)) return "spin";
    if (["ButtonImage02Image","TributeEntryButtonImage"].includes(key)) return "entry";
    if (["ButtonIcon02Image","TributeEntryIconImage"].includes(key)) return "entryIcon";
  }
  if (scene === "reflow" && key.startsWith("ReflowBigCard")) return "reflow";
  if (scene === "feed" && ["animation_cover_image", "animation_picture"].includes(feedRole(key))) return "feed";
  if (scene === "tribute" && ["TributeSharePanelHeaderImage","TributeHalfModalHeaderImage"].includes(key)) return "header";
  if (scene === "taskVertical") return "task";
  if (scene === "qr" && /^(SharePanelBgImage|saveSheetBgImg|SharePanelFooterImage|saveQrCodeImg)$/.test(key)) return "sheet";
  return key;
}

const standalone=new Set(["main","feed","instant","support","promo","taskMulti","taskEntry","taskVertical","og","reflow","expired","tribute","landing"]);

export function hasHomeLayer(scene: ReviewScene) {
  return !!scene.home && !isScanReward(scene) && (!standalone.has(scene.id) || (scene.scan && scene.market === "br" && scene.id === "tribute"));
}

// Modal scenes inherit the home screen except where they provide their own layer.
export function includesHomeImage(scene: ReviewScene, pic: Pic) {
  const slot = stateGroup("main", pic.key);
  return !scene.images.some(local => local.id === pic.id || stateGroup("main", local.key) === slot);
}

export function linkedImageScenes(data: ReviewPackage, id: string) {
  return data.groups.flatMap(group => group.scenes.flatMap(scene => {
    const local = scene.images.some(pic => pic.id === id);
    const home = hasHomeLayer(scene) && scene.home?.images.find(pic => pic.id === id);
    const inherited = home && (home.key !== "FingerImage" || scene.id === "guide") && includesHomeImage(scene, home);
    if (!local && !inherited) return [];
    return [group.title === scene.title ? scene.title : group.title + " · " + scene.title];
  }));
}

export function activeImages(scene: ReviewScene, selectedId?: string) {
  // The preview and the saved poster are pairs of layers, never four stacked images.
  if (scene.id==="qr" && scene.scan && scene.images.some(i=>i.key==="SharePanelBgImage")) {
    const choice=scene.images.find(i=>i.id===selectedId) ??
      scene.images.find(i=>i.id===scene.currentEdit?.states?.sheet);
    const saved=choice?.key.startsWith("save")??false;
    return scene.images.filter(i=>stateGroup(scene.id,i.key)!=="sheet" || i.key.startsWith("save")===saved);
  }
  const byGroup = new Map<string, Pic>();
  const ordered = [...scene.images].sort((a,b) => Number(feedRole(b.key) === "animation_cover_image") - Number(feedRole(a.key) === "animation_cover_image"));
  for (const image of ordered) {
    const group = stateGroup(scene.id, image.key);
    if (!byGroup.has(group) || scene.currentEdit?.states?.[group] === image.id) byGroup.set(group, image);
  }
  const selected = scene.images.find(i=>i.id===selectedId);
  if (selected) byGroup.set(stateGroup(scene.id, selected.key), selected);
  if (scene.id === "main" && scene.market === "br" && !scene.scan) {
    const entryKey = selected && ["entry", "entryIcon"].includes(stateGroup(scene.id, selected.key))
      ? selected.key : byGroup.get("entry")?.key;
    const tribute = entryKey === "TributeEntryButtonImage" || entryKey === "TributeEntryIconImage";
    for (const [group, key] of [
      ["entry", tribute ? "TributeEntryButtonImage" : "ButtonImage02Image"],
      ["entryIcon", tribute ? "TributeEntryIconImage" : "ButtonIcon02Image"],
    ]) {
      const image = scene.images.find(item => item.key === key);
      if (image) byGroup.set(group, image);
    }
  }
  return Array.from(byGroup.values());
}

// Feed Banner Studio uses one phone grid for all games. Only the presence
// of the benefit card changes the hero and text slots.
export const feedPrefix = "lynx_feed_banner_pictures01_";
export const feedIcon = frame(32,544,80,80);
const feedButton = (primary:boolean, slotted:boolean) => frame(primary?200:16, slotted?650:649,174,52);
export function inactiveFeedSubtitle(scene:ReviewScene|undefined, key:string) {
  return scene?.id==="feed" && (key===feedPrefix+"subtitle_color" || key===feedPrefix+"highlight_subtitle_color")
    && !scene.regions?.some(r=>r.ink===key || r.accent===key)
    && scene.regions?.some(r=>r.bg===feedPrefix+"selling_point_background_color");
}

export function feedRole(key:string) {
  return key.replace(/^lynx_feed_banner_pictures(?:01_|\.0\.)/,"").replaceAll(".","_");
}

export function isEmbeddedFeed(scene: ReviewScene) {
  return scene.id === "feed" && scene.market === "jp" && !scene.scan;
}

const embeddedFeedSlots: Record<string, Box> = {
  background_image: frame(0, 0, 390, 844),
  animation_cover_image: frame(-95, 0, 580, 844),
  animation_picture: frame(-38, 199, 473.28, 447.98),
  // The Figma spec anchors the mask to the top edge of the centered visual.
  mask_layer_top_mask_img: frame(-95, 0, 580, 130),
  mask_layer_bottom_mask_img: frame(-95, 377, 580, 395),
};

function applyFeedLayout(scene:ReviewScene) {
  const regions=scene.regions??[];
  const get=(name:string)=>regions.find(r=>[r.ink,r.accent,r.bg].includes(feedPrefix+name));
  const hasImage=(role:string)=>scene.images.some(pic=>feedRole(pic.key)===role);
  // In the US wheel reference the reward card is fixed artwork without
  // separate fields. Use its own reward, never the scan campaign's image.
  const fixedCard=scene.preview.id==="review-page-us-wheel-feed" && !hasImage("selling_point_image") && !get("selling_point_title_color");
  const embedded = isEmbeddedFeed(scene);
  const slotted = !embedded && (fixedCard || hasImage("selling_point_image") || !!get("selling_point_title_color"));
  const hero=frame(0,slotted?108.8:151,390,330);
  const cover=scene.images.find(pic=>feedRole(pic.key)==="animation_cover_image");
  const stage=hasImage("mask_layer_bottom_mask_img") && cover && cover.size[1]>cover.size[0]
    ? frame(0,0,390,390*cover.size[1]/cover.size[0]) : undefined;
  for (const image of scene.images) {
    const [w,h]=image.size;
    const role=feedRole(image.key);
    if (embedded && embeddedFeedSlots[role]) {
      image.slot = embeddedFeedSlots[role];
    } else if(role==="background_image") {
      // The 2x background has a wide safe area. 4x phone exports are
      // already cropped to the viewport and must not be cropped twice.
      const wide=w*1516===h*700;
      image.slot=stage??(wide ? frame(-155,0,700,1516) : frame(0,0,390,844));
    } else if(role==="animation_cover_image" || role==="animation_picture") {
      // Some covers contain the full stage and fade under a separate mask.
      image.slot=stage && image===cover ? stage : hero;
    } else if(role==="selling_point_image") image.slot=feedIcon;
    else if(role==="mask_layer_top_mask_img") image.slot=frame(0,0,390,390*h/w);
    else if(role==="mask_layer_bottom_mask_img") image.slot=frame(0,440,390,390*h/w);
    if(image.slot)image.placement="region";
  }

  const title=get("title_color")??get("highlight_title_color");
  const cancel=get("not_interest_button_content_color")??get("not_interest_button_background_color");
  const primary=get("button_content_color")??get("button_background_color");
  const subtitle=get("subtitle_color");
  if(title)Object.assign(title,{box:frame(24,slotted?450.8:536.9,342,67.2),font:28/3.9,align:"left",ink:feedPrefix+"title_color"});
  if(subtitle)Object.assign(subtitle,{box:frame(24,616.1,342,17),font:13/3.9,align:"left"});
  if(cancel)Object.assign(cancel,{base:scene.market==="jp"?"#ffffffbf":"#ffffff21",box:feedButton(false,slotted),radius:26/3.9,font:16/3.9});
  if(primary)Object.assign(primary,{color:"#fff",box:feedButton(true,slotted),radius:26/3.9,font:16/3.9});
  if (embedded && title) Object.assign(title, {
    box: frame(24, 540, 342, 60), font: 24 / 3.9,
    text: "お年玉配布中！ ルーレットを回して2,000円分",
  });
  if (embedded) {
    if (subtitle) Object.assign(subtitle, {
      box: frame(24, 608, 342, 17),
      text: "ルーレットを回して報酬をゲット",
    });
    if (cancel) cancel.text = "また今度";
    if (primary) primary.text = "始める";
  }
  if(!slotted)return;

  const cardKey=feedPrefix+"selling_point_background_color";
  const originalCard=get("selling_point_background_color");
  const card:Region={
    base:"#ffffff14",bg:cardKey,kind:"card",...originalCard,
    box:frame(16,534,358,100),radius:18/3.9,edge:feedPrefix+"selling_point_border_color",
  };
  const benefit=get("selling_point_title_color");
  const detail=get("selling_point_subtitle_color");
  const copy=detail?.copy??detail?.text??"";
  const rows=copy?Math.min(3,Math.ceil(Array.from(copy).reduce((n,c)=>n+(c.charCodeAt(0)>255?1:.55),0)*13/234)):0;
  const top=584-(rows?30+16.9*rows:22.1)/2;
  if(benefit)Object.assign(benefit,{box:frame(128,top,193.33,22.1),font:17/3.9,align:"left",parent:cardKey});
  if(detail)Object.assign(detail,{box:frame(128,top+30,234,16.9*Math.max(1,rows)),font:13/3.9,align:"left",parent:cardKey});
  // A slotted card replaces the plain subtitle. Keep the original palette
  // in the package, but do not draw a second invitation above the card.
  scene.regions=regions.filter(r=>r!==subtitle && r!==originalCard);
  scene.regions.push(card);
  if(fixedCard)scene.regions.push(
    {box:frame(128,552,193.33,22.1),text:"Get up to 200K Stars",base:"transparent",font:17/3.9,align:"left",color:"#fff",parent:cardKey},
    {box:frame(128,582,234,34),text:"Invite a friend and you both get rewards!",base:"transparent",font:13/3.9,align:"left",color:"#ffffff99",parent:cardKey},
  );
}

const overrides: Record<string, Record<string, Box>> = {
  main: { ButtonImage03Image:frame(86,657,218,120), ButtonImage04Image:frame(86,657,218,120),
    IPImage:frame(0,528,150,150), ButtonBGImage:frame(-45,684,480,160),
    PageTitleImage:frame(32,68,326,46), AssetIcon03Image:frame(104,434,30,30),
  },
  gift: { GiftOpeningGiftCoverBeforeOpenImage:frame(8,300,390,320), FingerImage:frame(246,493,60,66) },
  opened: { GiftOpeningGiftCoverAfterOpenImage:frame(7,293,390,326) },
  bonus: { GiftOpeningGiftCoverAfterOpenImage:frame(-1,285,390,326), GiftOpeningRewardBannerBackgroundImage:frame(50,546,350,96) },
  guide: { GuideBubbleImage:frame(0,535,390,108), FingerImage:frame(247,633,66,60) },
  taskMulti: { cardBannerImg:frame(264,255,110,166) },
  taskVertical: { HighReachCardBannerImg:frame(32,694,88,112),cardBannerImg:frame(32,694,88,112) },
  taskEntry: { BannerCardImage:frame(13,226,364,180) },
  progressShare: { SharePanel01BGImage:[6,56,88,17],FeatureAreaImage:[6,64,88,10] },
  firstShare: { AssetIcon07Image:[72,62,10,4.62] },
  qr: { saveSheetBgImg:frame(45,72,300,380),saveQrCodeImg:frame(80,160,230,192) },
  expired: {ReflowBigCardBgImage:reflowCard},
};

const related: Record<string,string> = {cold4:"cold3",coldEnd:"cold3",welcome:"cold1",prize:"winning",success:"winning",expired:"reflow"};

function matchRegion(region:Region, candidates:Region[]) {
  return candidates.find(c=>region.field && c.field===region.field)
    ?? candidates.find(c=>region.bg && c.bg===region.bg)
    ?? candidates.find(c=>region.ink && c.ink===region.ink && c.parent===region.parent && c.angle===region.angle);
}

// Apply the US instance map by field rather than by the position in a list.
// Local copy, image ids, palette, and any fields unique to a country survive.
export function applyLayout(data:ReviewPackage, template:ReviewPackage, country:"br"|"jp"|"us", scan:boolean, regions:Record<string,Region[]>) {
  const reference = template.groups.flatMap(g=>g.scenes);
  const screens = data.groups.flatMap(g=>g.scenes);
  const skip=screens.find(s=>s.id==="cold1")?.regions?.find(r=>r.field==="coldStartSkip");
  if(country==="br" && !scan){
    // The legacy archive named assets by export sequence, not their roles.
    const get=(id:string)=>screens.find(s=>s.id===id);
    const multi=get("taskMulti"),entry=get("taskEntry"),success=get("success");
    if(multi)multi.images=[{id:"review-image-br-task-card",key:"cardBannerImg",title:"多卡配图",size:[440,664]}];
    if(entry)entry.images=[{id:"review-image-br-banner",key:"BannerCardImage",title:"活动入口横幅",size:[1456,720]}];
    if(success&&!success.images.some(i=>i.key==="ModalBgImageImage"))success.images.push({id:"review-image-br-modal",key:"ModalBgImageImage",title:"弹窗背景",size:[780,1688]});
    const progress=get("progressShare"), reward=get("main")?.images.find(i=>i.key==="AssetAreaEndAssetIcon");
    if(progress&&!progress.images.length&&reward)progress.images=[{...reward}];
    const end=get("coldEnd"), art=get("cold3")?.images[0];
    if(end && !end.images.length && art) end.images=[{...art}];
  }
  for (const scene of screens) {
    const id=scene.id;
    const ref=reference.find(s=>s.id===id) ?? reference.find(s=>s.id===related[id]);
    scene.market=country;
    scene.scan=scan;
    // The scan reward renderer uses the local page geometry, including any long-page panels.
    if(isScanReward(scene)){layoutScanReward(scene);continue;}
    if(id==="feed"){applyFeedLayout(scene);continue;}
    const match=(image:Pic)=>ref?.images.find(i=>fieldName(i.key)===fieldName(image.key));
    for (const image of scene.images) {
      if (!image.key) image.key=image.id;
      const sibling=match(image);
      const fixed=overrides[id]?.[image.key];
      image.slot=fixed ?? sibling?.slot ?? image.slot ?? imageArea(scene,image.id);
      if (country!=="us" && sibling) image.placement="region";
      // The BR rim has a wider transparent margin than the US and JP rims.
      if (image.id==="review-image-spinwheelpointerimage")image.slot=frame(172,290,46,50);
      if (country==="jp"&&image.key==="AssetIcon03Image")image.slot=frame(114,472,30,30);
      if (id==="qr" && scan && country!=="us") {
        if(image.key==="saveSheetBgImg")image.slot=frame(45,72,300,300*1060/780);
        if(image.key==="saveQrCodeImg")image.slot=frame(45,92,300,300*1060/960);
      }
      if (image.key.startsWith("BannerAnim")) image.slot=frame(id==="welcome"?95:190,186,200,240);
      if (image.key.startsWith("ReflowBigCard")) image.slot=reflowCard;
      if (id==="coldEnd" && image.key==="ButtonImage03Image") image.slot=overrides.main.ButtonImage03Image;
      if (id==="prize" && image.key==="ModalBgImageImage") image.slot=[0,0,100,100];
    }
    if(id==="main"&&!scan){
      const labels=scene.regions?.filter(r=>r.ink==="SpinWheelTextColor")??[];
      const values=country==="jp"?["0","6,000","2,000","200","?","8,000"]:["8,000","6,000","20,000","200","200","?"];
      if(labels.length && scene.regions){
        scene.regions=scene.regions.filter(r=>r.ink!=="SpinWheelTextColor");
        for(let i=0;i<6;i++){
          const angle=(country==="jp"?0:-30)+60*i;
          const rad=angle*Math.PI/180;
          scene.regions.push({...labels[0], box:frame(164+Math.sin(rad)*111,435-Math.cos(rad)*111,62,28),
            text:values[i],font:4.85,angle,color:country==="jp"?"#54220f":"#440e11",base:"transparent"});
        }
      }
    }
    if(id==="guide" && country==="jp" && !scene.regions?.length){
      scene.regions=[
        {field:"tutorialTitle",label:"气泡标题",index:"16/0",ink:"BubbleTitleCopywritingColor",box:frame(75,538,240,26),base:"transparent",font:3.8,color:"#fff",copy:"チュートリアル"},
        {field:"tutorialTapSpinDesc",label:"引导文案",index:"16/1",box:frame(46,565,298,46),base:"transparent",font:3.65,copy:"[回す]をタップしてルーレットを回してください"},
      ];
    }
    if(id==="guide")scene.palette=scene.palette?.filter(p=>!p.key.startsWith("Banner0"));
    if(id==="welcome" && country==="jp" && !scene.regions?.length){
      scene.regions=[
        {field:"prizeWheel_openingIterations_firstScreen_curious_1",index:"11/0",label:"欢迎页标题",copy:"ルーレットを回そう！何が当たるかな？",box:frame(30,431,330,76),base:"transparent",color:"#fff",font:6.4},
      ];
    }
    if(skip && (id.startsWith("cold") || id==="welcome") && !scene.regions?.some(r=>r.field===skip.field)){
      scene.regions=[...scene.regions??[],{...skip}];
    }
    if (id==="reflow" && scene.regions) {
      const local=(en:string,pt:string,ja:string)=>country==="jp"?ja:country==="br"?pt:en;
      scene.regions.push(
        {field:"landingPage_home_hero_title_invite",label:"头像下方邀请语",box:frame(104,182,180,18),
          base:"transparent",color:"#ffffffd9",font:3.1,align:"left",copy:local("invites you to join","convidou você","からのご招待")},
        {field:"landingPage_home_referralSteps_desc_openApp",label:"打开应用",box:frame(88,567,84,22),
          base:"transparent",color:"#555",font:2.95,copy:local("Open app","Abrir o app","アプリを開く")},
        {field:"landingPage_home_referralSteps_desc_rewards",label:"领取奖励",box:frame(226,567,114,22),
          base:"transparent",color:"#555",font:2.95,copy:local("Get rewards","Ganhar prêmios","報酬をゲットする")},
      );
    }
    const comparison=regions[ref?.id??id]??[];
    for (const r of scene.regions??[]) {
      const other=matchRegion(r,comparison);
      if (country!=="us" && other && r.ink!=="SpinWheelTextColor") {
        r.box=other.box;
        r.angle=other.angle;
        if(other.ink && other.ink===r.accent && !r.ink){ r.ink=other.ink;delete r.accent; }
      }
      if (country==="br" && scan) {
        // Localized text shares its card with the artwork, including the save state.
        if (id==="qr" && r.field==="sharePanelPic") r.color="#fff";
        if (id==="tribute") r.box=frame(74,368,242,32);
      }
      if (country==="br" && scan && id==="taskVertical" && !scene.images.length && r.bg) {
        if (r.bg==="ProgressBarUnfinishColor")r.box=frame(35,776,240,11);
        if (r.bg==="ProgressBarFinishColor")r.box=frame(35,776,182,11);
      }
      if (id==="main" && r.field==="balanceWithdrawButton") {
        const has=(key:string)=>scene.palette?.some(p=>p.key===key);
        if(has("AssetAreaActionEnabledTextColor"))r.ink="AssetAreaActionEnabledTextColor";
        if(has("AssetAreaActionEnabledBgColor"))r.bg="AssetAreaActionEnabledBgColor";
      }
      if (country==="jp" && id==="firstShare" && r.ink==="FeatureAreaTextColor") {
        // Fit the copy inside the inset label of the 600 × 236 privilege strip.
        r.box=frame(78,529,181,58);
      }
      if(r.field?.startsWith("coldStartBanner")){
        // These are the unrotated ribbons, not the much smaller text boxes.
        const lower=r.field.endsWith("Down");
        r.box=lower?frame(48,409,355,96):frame(-8,305,360,120);
        r.angle=-6;
        r.align="left";
        r.font=(id==="cold2"?32:28)/3.9;
      }
      if(r.field==="coldStartSkip")r.box=coldSkip;
      if(r.field==="coldStartGoToShare")r.box=coldShare;
      if(r.field==="landingPage_reflowBigCard_cardTitle"){
        r.box=frame(50,366,290,60);
        r.font=24/3.9;
      }
      if(r.field==="landingPage_reflowBigCard_mainButton")r.box=frame(32,627,326,48);
    }
  }
}

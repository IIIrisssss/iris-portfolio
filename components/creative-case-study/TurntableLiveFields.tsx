import type { CSSProperties } from "react";
import type { ReviewPackage, ReviewScene, Region, PaletteChanges } from "./TurntableReviewData";
import type { useTurntableTranslation } from "./TurntableStagePanels";
import type { SceneEdit, LogoFiles } from "./TurntableSceneEdit";
import { paint } from "./TurntablePackageColors";
import { frame, feedPrefix, isEmbeddedFeed } from "./TurntableSceneLayout";
import { colorChannels, luminance } from "./TurntableTrials";

export type CopyModel = ReturnType<typeof useTurntableTranslation>;

export function writeCopy(model: CopyModel, index: string, value: string) {
  const { draft, update } = model;
  update({ ...draft, target: { ...draft.target, [draft.targetLanguage + "/" + index]: value } });
}

export function bindScenes(data: ReviewPackage | undefined, model: Pick<CopyModel, "draft" | "catalog">, colors: PaletteChanges, edits:Record<string,SceneEdit>={}, logos:LogoFiles={}) {
  if (!data) return;
  const {target,targetLanguage} = model.draft;
  function bindCopy(scene:ReviewScene) {
    const group=scene.id==="reflow" && scene.regions?.find(r=>r.field==="landingPage_reflowBigCard_cardTitle")?.index?.split("/")[0];
    const task=group && model.catalog?.tasks.find(t=>String(t.id)===group);
    return scene.regions?.map(r=>{
      // Local archives may have translated invitation and step labels as well.
      const row=task && r.field && !r.index ? task.fields.findIndex(f=>f.key===r.field) : -1;
      const index=r.index ?? (row>=0 ? group+"/"+row : undefined);
      if(!index)return r;
      const translated=target[targetLanguage+"/"+index];
      const value = r.recordedCopy !== undefined && translated === r.recordedCopy ? r.copy : translated;
      return {...r,index,value:!r.index && !value ? r.copy : value??r.copy};
    });
  }
  const bound:ReviewPackage = { ...data, groups: data.groups.map(g => ({...g, scenes: g.scenes.map(s => ({
    ...s, changes: colors, currentEdit:edits[s.preview.id], logos, regions:bindCopy(s),
  }))}))};
  const scenes=bound.groups.flatMap(g=>g.scenes);
  const taskMulti = scenes.find(scene => scene.id === "taskMulti");
  const taskPage = scenes.find(scene => scene.id === "jpNewYearTask");
  const taskImage = taskMulti?.images.find(image => image.key === "TaskCardImage");
  if (taskPage && taskImage && taskMulti) {
    taskPage.taskCardContext = { regions: taskMulti.regions, palette: taskMulti.palette };
    const shared = taskMulti?.currentEdit?.sources?.[taskImage.id];
    if (shared) {
      taskPage.currentEdit = {
        x: 0, y: 0, scale: 100, ...taskPage.currentEdit,
        sources: { ...taskPage.currentEdit?.sources, [taskImage.id]: shared },
      };
    }
  }
  const home=scenes.find(s=>s.id==="main");
  for(const scene of scenes) if(scene!==home) scene.home=home;
  return bound;
}

export function regionFor(scene: ReviewScene, key: string) {
  if (scene.market === "br" && !scene.scan && scene.id === "main") {
    if (["ProfileWithdrawBgOffColor","AssetAreaActionDisabledTextColor","AssetAreaActionEnabledTextColor"].includes(key)) {
      return scene.regions?.find(region => region.field === "balanceWithdrawButton");
    }
  }
  if (scene.market === "br" && !scene.scan && scene.id === "firstShare" && key === "SharePanelTitleTextColor") {
    return scene.regions?.find(region => region.field === "shareActivityTitle");
  }
  const r=scene.regions?.find(r=>[r.field,r.ink,r.bg,r.end,r.accent,r.edge].includes(key));
  if(scene.id==="feed" && key==="lynx_feed_banner_pictures01_background_color")return {box:[0,0,100,100],base:"transparent",bg:key} as Region;
  if (scene.id === "reflow" && scene.market === "br" && !scene.scan && scene.markedLayers && key === "ReflowBigCardHighlightColor") {
    return { box: frame(47,448,75,25), base: "transparent", ink: key } as Region;
  }
  if(r && scene.id==="reflow" && scene.market==="jp" && scene.designPreview && key==="ReflowBigCardHighlightColor")return {...r,box:frame(49,398,96,25)};
  return r;
}

// The field and its location marker must use the same transform origin.
export function fieldShape(region?:Region, scene?:ReviewScene):CSSProperties {
  if(!region)return {};
  const banner=region.field?.startsWith("coldStartBanner");
  const lower=banner && region.field?.endsWith("Down");
  const curvedWheelBanner = banner && scene && (scene.market === "jp" || scene.market === "br") && !scene.scan;
  return {
    transform:region.angle?"rotate("+region.angle+"deg)":undefined,
    borderRadius:curvedWheelBanner
      ? lower ? "15.3846cqw 0 0 15.3846cqw" : "0 15.3846cqw 15.3846cqw 0"
      : lower ? "13cqw 0 0 13cqw" : region.radius ? region.radius+"cqw" : undefined,
  };
}

export function reflowTheme(scene:ReviewScene) {
  const light = scene.market === "jp";
  const scheme = scene.changes?.ReflowBigCardTextColorScheme ?? scene.palette?.find(field => field.key === "ReflowBigCardTextColorScheme");
  const blackText = scheme?.value?.startsWith("黑") ?? light;
  return {light, blackText, surface:light?(scene.market==="jp" && !scene.scan ? "#f7b92c" : "#fff1dc"):scene.market==="br"?"#42040a":"#300010"};
}

function accentStroke(scene:ReviewScene, accent:string) {
  const channels=colorChannels(accent);
  if(!channels)return;
  const a=luminance(channels);
  const b=luminance(colorChannels(reflowTheme(scene).surface)!);
  if ((Math.max(a,b)+.05)/(Math.min(a,b)+.05)<3) return ".38cqw "+(a<.18?"white":"#231811");
}

const sample: Record<string,string> = {
  s_number:"3", s_num:"3", s_countdown:"23:59:36", s_currencySymbol:"", s_cashAmount:"880,000",
  s_points:"100,000", s_amount:"80,000", num:"1,000", s_appName:"TikTok", Symbol:"", s_symbol:"", pointNumber:"100,000",
};
function present(value: string, scene: ReviewScene) {
  const local=scene.preview.id.startsWith("review-page-jp-");
  const values:Record<string,string>=scene.market==="br" && scene.scan
    ? {...sample,s_points:"100.000",s_amount:"100.000",num:"1.000",pointNumber:"100.000"} : sample;
  return value.replace(/\{num, plural,.*?other\s*\{(.*?)\}\}/g,"$1").replace(/\{(\w+)\}/g,(token,key:string)=>local&&key==="s_cashAmount"?"33P":values[key]??token);
}

export function LiveFields({scene, highlight}: {
  scene: ReviewScene; highlight?: string;
}) {
  const changes=scene.changes??{};
  const feed=scene.id==="feed";
  function tone(key?:string, useDefault=false) {
    if(!key)return;
    const legacyKey = scene.market === "br" && !scene.scan
      ? key === "ProfileThresholdBgGradientStartColor" ? "AssetAreaProgressFillStartColor"
        : key === "ProfileThresholdBg" ? "AssetAreaThresholdLabelBgColor" : undefined
      : undefined;
    const p=changes[key] ?? (legacyKey ? changes[legacyKey] : undefined) ?? (useDefault || feed || (scene.id === "main" && scene.markedBrPreview) || scene.market==="jp" || (scene.scan && scene.market==="br") ? scene.palette?.find(i=>i.key===key) : undefined);
    if(!p?.value)return;
    const c=paint(p.value,key,p.opacity);
    if(!c)return;
    return p.opacity!==undefined && p.opacity<100 ? "color-mix(in srgb, "+c+" "+p.opacity+"%, transparent)" : c;
  }
  function item(r:Region,i:number){
    const {box:[x,y,w,h],field,ink,bg,end,parent,accent}=r;
    // The supplied entrance banner includes its own baked-in title and CTA.
    if(scene.id==="taskEntry" && field !== "bannerCardRewardAmount" && (r.value??r.copy)===r.copy && !changes[ink??""])return null;
    const qrTitle = field === "qrInviteFriendsTitle" && scene.markedBrPreview;
    const text=present(qrTitle && !r.value?.trim() ? r.copy ?? r.text ?? "" : r.value ?? r.copy ?? r.text ?? "",scene);
    const font=r.font??4;
    const units=Array.from(text).reduce((sum,c)=>sum+(/[^\x00-\xff]/.test(c)?1:.56),0);
    const lines=h*scene.preview.size[1]/scene.preview.size[0]>font*2.1?2:1;
    const banner=field?.startsWith("coldStartBanner");
    const lower=banner && field?.endsWith("Down");
    const title=field==="landingPage_reflowBigCard_cardTitle";
    const heading=feed && ink===feedPrefix+"title_color";
    const wrap=banner||title||heading;
    const jpScanHeading = heading && scene.market === "jp" && scene.scan;
    const embedded = isEmbeddedFeed(scene);
    // Keep both lines in the safe part of the ribbon, away from the character.
    const textWidth=banner?(lower?65:44):w;
    const shortTitle=banner && !lower && /^[\x20-\x7e]{1,16}$/.test(text);
    const fit=shortTitle?(text.includes(" ")?1.05:.90):1.65;
    const scale=wrap?Math.min(font,textWidth*fit/Math.max(1,units))
      :Math.min(font,w*.96*lines/Math.max(1,units),h*scene.preview.size[1]/scene.preview.size[0]/1.14);
    const solid=scene.id==="taskEntry" || (!text && !field) || r.radius || r.end || r.field?.endsWith("Button") || bg && !parent;
    const previewDisabled = field === "balanceWithdrawButton" && scene.market === "br" && !scene.scan
      && (highlight === "ProfileWithdrawBgOffColor" || highlight === "AssetAreaActionDisabledTextColor");
    const disabledTone = changes.ProfileWithdrawBgOffColor?.value
      ?? scene.palette?.find(entry => entry.key === "ProfileWithdrawBgOffColor")?.value;
    const disabledText = changes.AssetAreaActionDisabledTextColor?.value
      ?? scene.palette?.find(entry => entry.key === "AssetAreaActionDisabledTextColor")?.value;
    const disabledChannel = (highlight === "ProfileWithdrawBgOffColor" ? disabledTone : disabledText ?? disabledTone) === "深色" ? 0 : 255;
    const back=(previewDisabled ? `rgb(${disabledChannel} ${disabledChannel} ${disabledChannel} / 15%)` : undefined) ?? tone(bg,!!end||field==="coldStartGoToShare")??(solid ? r.base : "transparent");
    const progress = scene.japaneseWheelLayout && scene.id === "progressShare";
    const gradient = end ? "linear-gradient(90deg," + back + "," + (tone(end,true) ?? back) + ")" : back;
    const backdrop = title ? "transparent" : progress && bg === "SharePanelProgressFillStartColor"
      ? "repeating-linear-gradient(135deg,#fff3 0 1cqw,transparent 1cqw 3cqw)," + gradient : gradient;
    const light=scene.id==="feed" && scene.market==="us" || !!r.radius && /^#(?:dd|fe2|e12|b5|bc|ae)/i.test(r.base);
    const color=previewDisabled ? `rgb(${disabledChannel} ${disabledChannel} ${disabledChannel} / 48%)`
      : tone(ink,(progress && ink === "SharePanelRewardColor")||title||field==="tutorialTitle"||field==="coldStartGoToShare"||field==="shareActivityTitle")
        ?? r.color ?? (light ? "#fff" : "#181818");
    const style: CSSProperties={
      position:"absolute",left:x+"%",top:y+"%",width:w+"%",height:h+"%",zIndex: feed && r.kind==="card" ? 5 : banner ? (lower?6:4) : r.kind==="card" || (!text && !end && !bg?.includes("Progress")) ? 1 : 7,
      display:"flex",pointerEvents:"none",alignItems:"center",justifyContent:r.align?"flex-start":"center",
      boxSizing:"border-box",paddingInline:banner?(lower?"15cqw 9cqw":"9cqw 38cqw"):"0",
      overflow:"hidden",...fieldShape(r,scene),background:backdrop,
      border:r.edge ? (feed?".1282cqw":".3cqw")+" solid "+(tone(r.edge,true)??(feed?"#ffffff17":"transparent")) : undefined,
      boxShadow:banner?"inset 0 0 0 .45cqw #ffffff32":field==="landingPage_reflowBigCard_mainButton"?"0 .6cqw 3cqw #0002":undefined,
      color,
      fontSize:scale+"cqw",fontWeight: r.weight ?? (font<3.6?500:700), lineHeight:1.1, fontFamily:"Arial, sans-serif",
      textAlign:r.align??"center", overflowWrap:"anywhere",letterSpacing:wrap?"-.05cqw":0, whiteSpace:wrap||lines>1?"normal":"nowrap",
    };
    if (scene.id === "reflow" && scene.scan && scene.market === "br" &&
        (title || field === "landingPage_home_hero_title_invite")) {
      const { blackText } = reflowTheme(scene);
      style.color = blackText ? "#000" : "#fff";
      if (!title) style.opacity = .48;
      style.textShadow = "none";
    }
    if(feed){
      const detail=!!parent && font<4;
      if(heading)style.alignItems="flex-start";
      style.fontSize=(heading || detail ? font : scale)+"cqw";
      style.fontWeight=heading||parent&&!detail?700:font<4?400:600;
      style.letterSpacing = 0;
      style.lineHeight = heading ? 1.25 : 1.3;
      style.whiteSpace=jpScanHeading ? "pre-line" : heading || detail ? "normal" : "nowrap";
    }
    if (scene.scan && scene.market === "br" && ["support","success","failure","error","qr","tribute","og"].includes(scene.id)) {
      style.fontFamily = '"TikTok Sans", system-ui, "Hiragino Sans", sans-serif';
      style.fontSize = font + "cqw";
      style.fontWeight = r.weight ?? (field?.endsWith("Btn") ? 600 : field === "sharePanelPic" ? 400 : 700);
      style.letterSpacing = 0;
      style.lineHeight = 1.25;
      style.whiteSpace = "normal";
      style.overflowWrap = "normal";
    }
    if (feed && scene.markedBrPreview && field?.startsWith("brFeed")) {
      if ((field === "brFeedReward" || field === "brFeedSubtitle") &&
          changes[feedPrefix + "selling_point_background_color"]?.value === "浅色样式" && !changes[ink ?? ""]) {
        style.color = field === "brFeedReward" ? "#161616" : "#323232";
      }
      style.fontSize = font + "cqw";
      style.fontWeight = r.weight;
      style.whiteSpace = "pre-line";
    }
    if (embedded) {
      style.fontFamily = '"Hiragino Sans", "Noto Sans JP", "Yu Gothic", Meiryo, sans-serif';
      style.fontSize = font + "cqw";
      style.fontWeight = heading ? 700 : font < 4 ? 400 : 600;
      style.lineHeight = heading ? 1.25 : 1.3;
      style.letterSpacing = 0;
      style.overflowWrap = "normal";
      style.lineBreak = "strict";
    }
    if ((scene.designPreview || scene.japaneseWheelLayout) && (scene.id === "qr" || scene.id === "link")) {
      style.fontFamily = '"TikTok Sans", "Hiragino Sans", "Noto Sans JP", sans-serif';
      style.fontSize = font + "cqw";
      style.fontWeight = font >= 6 ? 700 : 400;
      style.lineHeight = font >= 6 ? 1.25 : 1.3;
      style.letterSpacing = 0;
      style.overflowWrap = "normal";
      style.whiteSpace = "normal";
      if (qrTitle) {
        style.whiteSpace = "nowrap";
        style.fontSize = Math.min(font, w * .84 / Math.max(1, units)) + "cqw";
      }
    }
    if (scene.japaneseWheelLayout && scene.id === "progressShare") {
      style.fontFamily = '"TikTok Sans", "Hiragino Sans", "Noto Sans JP", sans-serif';
      style.fontSize = font + "cqw";
      style.fontWeight = r.weight ?? 700;
      style.whiteSpace = "normal";
      if (field === "sharePanelProgressRemaining") {
        const setting = changes[ink ?? ""] ?? scene.palette?.find(color => color.key === ink);
        style.opacity = setting?.value === "白色" ? .75 : .5;
      }
    }
    if (scene.japaneseWheelLayout && (scene.id === "guide" || scene.id === "firstShare")) {
      style.fontSize = font + "cqw";
      style.whiteSpace = "normal";
    }
    if (scene.figmaNode === "1:24556") {
      const remaining = field === "jpProgressRemainingDescription";
      style.fontFamily = '"TikTok Sans", "Hiragino Sans", "Noto Sans JP", sans-serif';
      style.fontWeight = remaining ? 400 : 700;
      if (remaining) {
        const setting = changes[ink ?? ""] ?? scene.palette?.find(p => p.key === ink);
        style.opacity = setting?.value === "白色" ? 0.75 : 0.5;
      }
      if (r.kind === "card") {
        style.background = "linear-gradient(172deg, " + back + ", color-mix(in srgb, " + back + " 85%, white))";
      }
    }
    if (r.popupRole || scene.figmaNode === "1:32265" || scene.figmaNode === "1:32433") {
      const description = r.popupRole === "description" || field === "finishPopupDesc";
      const amount = r.popupRole === "amount" || !field && /円分$/.test(text);
      const confirmation = r.popupRole === "confirmation" || field === "finishPopupOkBtn";
      style.fontFamily = '"TikTok Sans", -apple-system, BlinkMacSystemFont, "Hiragino Sans", "Noto Sans JP", sans-serif';
      style.fontVariationSettings = '"wdth" 100';
      style.fontSize = font + "cqw";
      style.fontWeight = r.weight ?? (amount ? 800 : description ? 400 : confirmation ? 600 : 700);
      style.lineHeight = amount ? 1.2 : description || confirmation ? 1.3 : 1.25;
      style.letterSpacing = description ? "0.006653em" : 0;
      style.whiteSpace = amount ? "nowrap" : "pre-line";
    }
    if (field === "bannerCardRewardAmount") {
      style.fontFamily = '"TikTok Sans", Arial, sans-serif';
      style.fontSize = font + "cqw";
      style.fontWeight = 700;
      style.lineHeight = 1.25;
      if (text === "R$110" && scene.markedBrPreview) {
        return <span key={i} role="img" aria-label={text} data-live-field={field} style={{
          ...style, background: "currentColor",
          mask: 'url("/api/turntable-preview/review-image-br-banner-reward-mask.webp") center / 100% 100% no-repeat',
        }}/>;
      }
    }
    if (feed && (field === "brFeedCancelButton" || ink === feedPrefix + "not_interest_button_content_color")) {
      style.fontWeight = 500;
    }
    if (feed && heading && (scene.market === "jp" || scene.market === "br")) {
      style.fontSize = (scene.scan ? 27 : 24) / 3.9 + "cqw";
    }
    if (title) {
      style.fontWeight = 700;
      style.letterSpacing = 0;
      style.lineHeight = 1.2;
    }
    const accentColor=tone(accent,true);
    const accentPattern = heading && embedded
      ? /(2,000円分)/
      : field === "brFeedTitle" ? /(R\$100)/
      : feed && scene.market === "jp" && scene.scan
      ? /(\d+(?:[.,]\d+)*円?)/
      : title ? /(\d+(?:[.,]\d+)*(?:円分|円)?)/
      : /(\d+(?:[.,]\d+)*|Stars|報酬|recompensas)/;
    const outline=title && accentColor ? accentStroke(scene,accentColor) : undefined;
    return <span key={i} data-live-field={field||bg||ink} style={style}>
      {text&&<span style={{minWidth:0,textWrap:wrap && !embedded && !jpScanHeading?"balance":undefined}}>{accentColor ? text.split(accentPattern).map((part,k)=>
        k%2?<span key={k} style={{color:accentColor,whiteSpace:feed?"nowrap":undefined,WebkitTextStroke:outline,paintOrder:"stroke fill"}}>{part}</span>:part) : text}</span>}
    </span>;
  }
  const region=highlight ? regionFor(scene,highlight) : undefined;
  const mark = highlight === "ProfileWithdrawBgOffColor" ? undefined : region?.box;
  return <>{scene.regions?.map(item)}
    {mark&&<span aria-hidden="true" style={{position:"absolute",zIndex:12,pointerEvents:"none",left:mark[0]+"%",top:mark[1]+"%",width:mark[2]+"%",height:mark[3]+"%",boxShadow:"0 0 0 1px #fff,0 0 0 3px #1763c4",...fieldShape(region,scene)}}/>}
  </>;
}

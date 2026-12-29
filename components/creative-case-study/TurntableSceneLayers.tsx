import { TurntableFigmaPlate } from "./TurntableFigmaPlate";
import { TurntableRasterColors } from "./TurntableRasterColors";
import { motionPreviewUrl } from "./TurntableMotionFiles";
import { TurntableJpTaskPage } from "./TurntableJpTaskPage";
import { Fragment, type CSSProperties, type ReactNode } from "react";
import type { ReviewScene } from "./TurntableReviewData";
import type { SceneEdit, LogoFiles } from "./TurntableSceneEdit";
import { SceneArtwork } from "./TurntableSceneEdit";
import { activeImages, hasHomeLayer, includesHomeImage, coldShare, coldSkip, feedIcon, feedRole, fieldName, frame, reflowCard, stateGroup } from "./TurntableSceneLayout";
import { imageArea } from "./TurntableImageAreas";
import { feedBackground, paint } from "./TurntablePackageColors";
import { LiveFields, reflowTheme } from "./TurntableLiveFields";
import { Artwork, assetSource, assetUrl } from "./TurntableWorkbenchAssets";
import styles from "./TurntableSceneLayers.module.css";
import { isEmbeddedFeed, isScanReward } from "./TurntableSceneLayout";
import { ScanReward } from "./TurntableScanReward";

type Pic = ReviewScene["images"][number];
type Box = NonNullable<Pic["slot"]>;
const position=([x,y,w,h]:Box)=>({left:x+"%",top:y+"%",width:w+"%",height:h+"%"});
const full:Box=[0,0,100,100];
function block(box:Box, content?:ReactNode, size=3.6, css:CSSProperties={}, className="") {
  return <span className={styles.element+" "+className} style={{...position(box),fontSize:size+"cqw", ...css}}>{content}</span>;
}

function code(x:number,y:number,width:number) {
  // Only the immutable QR art from the Figma mockup is used in this square.
  return block([x,y,width,width*390/844],null,5,{zIndex:5,backgroundImage:"url(/api/turntable-preview/review-page-us-scan-main.webp)",backgroundSize:"250% auto",backgroundPosition:"50% 36.628%"},styles.qr);
}

const depth:Record<string,number>={
  PageBg01Image:0, ButtonBGImage:1, SpinWheelBaseImage:1, SpinWheelImage:2,
  SpinWheelPointerImage:6, SpinWheelCenterImage:6, AssetIcon03Image:5,
  IPImage:6, AssetAreaEndAssetIcon:5, FingerImage:9, GuideBubbleImage:5,
  ModalBgImageImage:1, ModalHeaderImage03Image:5, SupportErrorImage:5,
  GiftOpeningRewardBannerBackgroundImage:6, SharePanel01BG02Image:4, SharePanel02BG02Image:4,
  SharePanelFooterImage:4, FeatureAreaImage:4, AssetIcon07Image:6,
  bgImg:0,saveQrCodeImg:5
};

function imageDepth(pic:Pic) {
  if(pic.key.startsWith("lynx_feed_banner_pictures")){
    const role=feedRole(pic.key);
    if(role.startsWith("mask_layer_"))return 4;
    if(role==="selling_point_image")return 6;
  }
  if(pic.key.endsWith("background_image"))return 0;
  if(pic.key.startsWith("BannerAnim"))return 5;
  if(pic.key.includes("Icon"))return depth[pic.key]??6;
  return depth[pic.key]??3;
}

function Layer({scene,pic,box,edit,logos,extra,motion,manualMotion}:{
  scene:ReviewScene;pic:Pic;box?:Box;edit?:SceneEdit;logos:LogoFiles;extra?:CSSProperties;manualMotion?:boolean;motion?: NonNullable<ReviewScene["motion"]>
}) {
  const source=edit?.sources?.[pic.id];
  // The BR feed animation has more empty space than its static cover.
  const feedMotionBox = scene.id === "feed" && motion && /^review-motion-br-(?:scan-)?feed-current-overlay\.webm$/.test(motion.file)
    ? frame(-22,128,440,440*848/1120) : undefined;
  const area=box??feedMotionBox??pic.slot??imageArea(scene,pic.id);
  if (!area || (pic.unavailable&&!source?.replacement&&!motion))return null;
  const changed=source && (source.replacement||source.composition||source.x||source.y||source.scale!==100);
  const sideButtonDepth = scene.id === "main" && scene.markedBrPreview
    ? /^(ButtonIcon0[12]Image|TributeEntryIconImage)$/.test(pic.key) ? 4
      : /^(ButtonImage0[12]Image|TributeEntryButtonImage)$/.test(pic.key) ? 5 : undefined
    : undefined;
  return <div data-scene-image={pic.key} data-image-id={pic.id} data-replaced-field={changed?pic.key:undefined}
    data-card-image={pic.key==="cardBannerImg"?pic.key:undefined}
    className={styles.layer} style={{...position(area),zIndex:sideButtonDepth ?? imageDepth(pic), ...extra}}>
    {motion ? <video key={motion.file} className={styles.motionVideo} data-motion-preview={scene.id}
      src={motionPreviewUrl(motion.file)} muted autoPlay={!manualMotion} preload="metadata" loop playsInline aria-label={motion.title}/>
      : <SceneArtwork asset={pic} edit={source} logos={logos}/>}
  </div>;
}

function Wheel({scene,edit,logos}:{scene:ReviewScene;edit?:SceneEdit;logos:LogoFiles}) {
  const isJP=scene.market==="jp", isBR=scene.market==="br";
  const icon=scene.images.find(i=>i.key==="AssetAreaEndAssetIcon");
  const coin=scene.images.find(i=>i.key==="AssetIcon01Image");
  const preset=scene.changes?.wheelSurface?.value??scene.palette?.find(i=>i.key==="wheelSurface")?.value;
  const tones:Record<string,string[]>={
    "红色系（粉红）":["#fff4f5","#ffd2db"],橙色:["#fff6dc","#ffd09a"],黄色:["#fff9e0","#ffe486"],
    绿色:["#f5ffed","#b5edac"],青色:["#edfffd","#b9edf2"],蓝色:["#f4faff","#bad6ff"],紫色:["#fff4ff","#e0ccff"]
  };
  const colors=(isJP||scene.markedBrPreview||scene.changes?.wheelSurface) && preset && tones[preset] || (isBR?["#fff4de","#ffc6b5"]:["#fff7f4","#ffd4bf"]);
  const surface=preset && !tones[preset] ? paint(scene.changes?.wheelSurface?.value??null) : null;
  const angle=isJP?0:-30;
  // Use the inner opening of the BR rim artwork. The 326px Figma
  // component box also contains the rim's visible outer band.
  const disc = isBR && scene.markedBrPreview ? position(frame(52,306,286,286)) : undefined;

  return <>
    <div className={styles.sector} style={{...disc,background:surface||"repeating-conic-gradient(from "+(angle-30)+"deg, "+colors[0]+" 0deg 59deg,#fff 59deg 60deg,"+colors[1]+" 60deg 119deg,#fff 119deg 120deg)"}}/>
    {isBR && scene.markedBrPreview && coin ? [[137,363,-30],[213,363,30],[256,434,90],[213,494,150],[137,494,210]].map(([x,y,angle]) =>
      <Layer key={angle} scene={scene} pic={coin} edit={edit} logos={logos} box={frame(x,y,30,30)}
        extra={{zIndex:5,transform:"rotate("+angle+"deg)"}}/>)
    : Array.from({length:6},(_,i)=>{
      const a=angle+i*60,rad=a*Math.PI/180;
      const x=50+Math.sin(rad)*19.5,y=(449-Math.cos(rad)*76)/8.44;
      const gift=isJP?a===240:a===270;
      if (gift) return null;
      if (coin) return <Layer key={a} scene={scene} pic={coin} edit={edit} logos={logos}
        box={[x-3.9,y-1.8,7.8,3.6]} extra={{zIndex:5,transform:"rotate("+a+"deg)"}}/>;
      if (!icon) return null;
      // Prize currency is fixed by the game. Do not apply the progress card edit to it.
      return <span key={a} className={styles.currency} style={{...position([x-3.9,y-1.8,7.8,3.6]),transform:"rotate("+a+"deg)"}}>
        <Artwork asset={icon}/>
      </span>;
    })}
    {isBR&&["‹","♫","?"].map((symbol,i)=> !(scene.markedBrPreview && scene.images.some(pic => !pic.unavailable &&
      pic.key === ["NaviBar1IconImage","NaviBar2IconImage","NaviBar4IconImage"][i])) && <span key={symbol} data-right-nav={i>0||undefined}>
      {block([[4,77,88][i],6,8,3.7],symbol,4.8,{zIndex:4,color:paint(scene.changes?.NaviBar1IconImage?.value??null)||"#fff",background:"#ffffff25",borderRadius:"50%"})}
    </span>)}
  </>;
}

// The browser bars, avatar and hand are fixed Figma elements. The space between
// the bars stays clear so moving the artwork can only reveal the card surface.
function Reflow({scene}:{scene:ReviewScene}) {
  const jp=scene.market==="jp",br=scene.market==="br",expired=scene.id==="expired";
  if ((jp || br) && expired) {
    const art = "url(" + assetUrl("review-page-jp-wheel-expired") + ")";
    const referenceArt = (x: number, y: number): CSSProperties => ({
      backgroundImage: art, backgroundRepeat: "no-repeat", backgroundSize: "97.94872cqw auto",
      backgroundPosition: `-${x / 3.9}cqw -${y / 3.9}cqw`, zIndex:3,
    });
    return <>
      {block(frame(0,0,390,844),null,3,{background:"#efefef",zIndex:0})}
      {block(frame(131,51,128,34),null,3,referenceArt(136,69))}
      {block(frame(16,318,358,289),null,3,{background:"#fff",borderRadius:"4.1cqw",zIndex:1})}
      {block(frame(32,334,326,193),null,3,{background:"#f6f6f6",borderRadius:"3.6cqw",zIndex:2})}
      {block(frame(130,382,130,101),null,3,referenceArt(137,406))}
      {block(frame(32,538,326,49),br ? "Este convite expirou." : "This invitation has expired.",24/3.9,{
        color:"#080808",fontWeight:700,fontFamily:'"TikTok Sans",system-ui,sans-serif',zIndex:4,
      })}
      {block(frame(16,775,358,50),br ? "Participar agora" : "今すぐ参加",16/3.9,{
        background:"#fe2c55",color:"#fff",fontWeight:500,borderRadius:"10cqw",zIndex:4,
      })}
    </>;
  }
  const label=(en:string,pt:string,ja:string)=>jp?ja:br?pt:en;
  const {light,surface}=reflowTheme(scene);
  const jpWheel = jp && !scene.scan;
  const cardFade = jpWheel
    ? `linear-gradient(to bottom, transparent 50%, #ffd46b 73%, ${surface} 100%)`
    : `linear-gradient(to bottom,#0007,transparent 28%,transparent 47%,${surface}df 66%,${surface} 91%)`;
  const ink=light?"#302116":"#fff";
  const chrome="url("+assetUrl("review-page-us-wheel-reflow")+")";
  const align={justifyContent:"flex-start",fontWeight:500};
  const pill={borderRadius:"10cqw"};
  const card={borderRadius:"7.7cqw"};
  const avatar="url("+assetUrl("review-image-us-browser-avatar")+")";
  const hand="url("+assetUrl("review-image-us-browser-hand")+")";
  return <>
    {br&&scene.scan ? <>
      {block(frame(18,13,50,24),"8:00",3.6,{color:"#141414"})}
      {block(frame(283,18,77,13),null,3,{background:"url(/turntable-jp/status.svg) center/contain no-repeat"})}
      {block(frame(26,724,338,44),"TikTok Lite",4,{...pill,color:"#303030",background:"white"})}
      {block(frame(125,831,140,5),null,3,{...pill,background:"#191919"})}
    </>:<>
    {block(frame(0,0,390,53),null,3,{background:chrome+" center top/100% auto no-repeat"})}
    {block(frame(0,711,390,133),null,3,{background:chrome+" center bottom/100% auto no-repeat"})}
    </>}
    {block(frame(0,53,390,45),null,3,{background:"#f8f8f8",borderBottom:".2cqw solid #0002"})}
    {br&&scene.scan ? block(frame(18,58,34,34),"♪",5,{color:"white",background:"#131313",borderRadius:"2cqw"}) : block(frame(18,58,34,34),null,3,{backgroundImage:chrome,backgroundSize:"1147.06% auto",backgroundPosition:"5.056% 7.16%",borderRadius:"2cqw"})}
    {block(frame(59,59,220,16),"TikTok",3.65,{...align,color:"#151515",fontWeight:700})}
    {block(frame(59,76,220,15),label("Open in the TikTok app","Abrir no aplicativo TikTok","TikTokアプリで開く"),2.85,{...align,color:"#777"})}
    {block(frame(303,60,71,30),label("Open","Abrir","開ける"),3.7,{...pill,background:"#007aff",color:"#fff"})}
    {block(reflowCard,null,3,{...card,zIndex:1,background:surface,boxShadow:"0 .4cqw 10cqw #0002"})}
    {block(reflowCard,null,3,{...card,zIndex:4,background:cardFade})}
    {block(frame(48,157,48,48),null,3,{zIndex:5,background:avatar+" center/cover",borderRadius:"50%",boxShadow:"0 0 0 .3cqw white"})}
    {block(frame(104,162,190,18),"@sienna32",3.6,{...align,fontWeight:600,zIndex:5,color:jpWheel?"#17110a":"#fff",textShadow:jpWheel?undefined:"0 1px 3px #0008"})}
    {expired?<>
      {block(frame(50,366,290,60),"このイベントは終了しました",5.1,{zIndex:5,color:ink})}
      {block(frame(32,627,326,48),"終了しました",4.1,{...pill,background:"#dadada",color:"#585858"})}
    </>:<>
      {block(frame(48,446,294,40),null,3,{zIndex:5,background:jpWheel?"#ffffff45":light?"#0001":"#ffffff20",borderRadius:"3cqw"})}
      {block(frame(56,451,220,30),label("Invite code","Código de convite","招待コード")+"  9SE77FG88",br?3.04:3.5,{...align,color:ink,zIndex:5})}
      {block(frame(278,454,56,24),label("Copy","Copiar","コピー"),3.05,{...pill,color:"#111",background:"#fff",zIndex:5})}
      {block(frame(48,491,294,17),label("Search my code on TikTok to join and get rewards.","Busque o código no TikTok para participar.","TikTokでコードを検索して参加しましょう"),2.78,{zIndex:5,color:ink,opacity:.78,fontWeight:400})}
      {block(frame(28,550,334,56),null,3,{...pill,background:"#ffffffad",border:".25cqw solid white",zIndex:1})}
      {block(frame(63,569,18,18),"♪",3.6,{...pill,zIndex:2,background:"#666",color:"#fff"})}
      {block(frame(173,563,24,30),"→",6.2,{zIndex:2,color:"#aaa"})}
      {block(frame(207,569,18,18),<svg viewBox="0 0 18 18" fill="#666" aria-hidden="true">
        <path d="M0 6h8v4H0zm10 0h8v4h-8zm-9 5h7v7H1zm9 0h7v7h-7z"/>
        <path d="M9 6C0 6 2 1 5 1Q7 1 9 6Q11 1 13 1C16 1 18 6 9 6Z" fill="none" stroke="#666" strokeWidth="1.5"/>
      </svg>,3,{zIndex:2})}
      {block(frame(65,683,260,20),label("Swipe down for rules","Veja as regras abaixo","下にスワイプしてルールを確認")+"  ⌃",2.85,{fontWeight:400,color:"#707070"})}
      {block(frame(269,641,40,40),null,3,{...pill,zIndex:8,background:"#fff4"})}
      {block(frame(285,657,50,50),null,3,{zIndex:9,background:hand+" center/contain no-repeat"})}
    </>}
  </>;
}

// Match the phone chrome used by Feed Banner Studio. Content is rendered
// separately by Layer and LiveFields so edits never cover a flattened copy.
function FeedChrome({scene}:{scene:ReviewScene}) {
  const jp=scene.market==="jp",br=scene.market==="br";
  const embedded = isEmbeddedFeed(scene);
  const ink=jp&&!embedded?"#111":"#fff";
  const bar={zIndex:8,color:ink,whiteSpace:"nowrap"} as const;
  const icon=(name:string,x:number,y:number,w:number,h:number)=>block(frame(x,y,w,h),null,3,{
    zIndex:9,background:"url(/creative/manekineko-meme/feed/"+name+".svg) center/contain no-repeat",
    filter:jp && !embedded && y<100?"invert(1)":undefined,
  });
  const labels=jp?["ホーム","友達","","メッセージ","自分"]:br?
    ["Início","Amigos","","Caixa de entrada","Perfil"]:["Home","Friends","","Inbox","Me"];
  const tabs=["IconFrame32Pt3","IconFrame32Pt2","CreateIcon","IconFrame32Pt1","IconFrame32Pt"];
  const reward=scene.market==="us" && !scene.images.some(i=>feedRole(i.key)==="selling_point_image")
    ? scene.home?.images.find(i=>i.key==="AssetAreaEndAssetIcon") : undefined;
  return <>
    {reward && block(feedIcon,<Artwork asset={reward}/>,3,{zIndex:6},styles.feedReward)}
    {block(frame(35,16,58,20.4),"8:00",17/3.9,bar)}
    {icon("Signal",284,19.2,21.3,12.8)}
    {icon("Connection",312,19,17.68,13)}
    {icon("Battery",335,19,29.43,14)}
    {icon("IconFrame24Pt",15.5,56.5,25.15,25.59)}
    {icon("IconFrame24Pt1",350,56.5,24.05,25.55)}
    {block(frame(92,58,95,22.1),jp?"フォロー中":br?"Seguindo":"Following",17/3.9,
      {...bar,justifyContent:"flex-end",opacity:.75,fontWeight:500})}
    {block(frame(203,58,68,22.1),jp?"おすすめ":br?"Para você":"For You",17/3.9,{...bar,fontWeight:700})}
    {block(frame(225,87.1,24,2),null,3,{...bar,background:ink})}
    {block(frame(185,725,20,20),<svg viewBox="0 0 20 20" width="100%" height="100%" fill="none" stroke="currentColor" strokeWidth="1.7">
      <path d="m5 10 5-5 5 5M5 16l5-5 5 5" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>,3,{...bar,opacity:.75})}
    {block(frame(0,761,390,83),null,3,{...bar,background:"#000"})}
    {block(frame(0,761,390,.5),null,3,{zIndex:9,background:"#ffffff33"})}
    {tabs.map((name,index)=>{
      const x=39+78*index;
      return <Fragment key={name}>{index===2?icon(name,173,771,43,28):<>
        {icon(name,x-16,763,32,32)}
        {block(frame(x-39,794,78,13),labels[index],(br && index===3?9:10)/3.9,
          {...bar,zIndex:9,fontWeight:500,color:index?"#ffffffbf":"#fff"})}
      </>}</Fragment>;
    })}
    {block(frame(125,831,140,5),null,3,{zIndex:9,background:"#fff",borderRadius:"1cqw"})}
  </>;
}

function ScanShareTray({qr = false}: {qr?: boolean}) {
  const actions = [
    ...(qr ? [{ label:"Salvar", glyph:"↓", color:"#f1f1f2" }] : []),
    { label:"WhatsApp", glyph:"☎", color:"#1cc768" },
    { label:"Copiar link", glyph:"↗", color:"#5270ff" },
    { label:"Mensagem", glyph:"➤", color:"#fe2c55" },
    { label:"Facebook", glyph:"f", color:"#1877f2" },
    { label:"Mais", glyph:"···", color:"#f1f1f2" },
  ];
  return <>
    {block(frame(0,650,390,194),null,4,{background:"#fff",borderRadius:"6.67cqw 6.67cqw 0 0",zIndex:8})}
    {block(frame(95,661,200,24),"Enviar para",15/3.9,{color:"#161616",fontWeight:700,zIndex:9})}
    {block(frame(350,656,27,27),"×",19/3.9,{color:"#252525",zIndex:9})}
    {actions.map(({label,glyph,color},index)=><Fragment key={label}>
      {block(frame(16+64*index,714,40,40),glyph,19/3.9,{
        color:color==="#f1f1f2"?"#242424":"#fff",background:color,borderRadius:"50%",zIndex:9,
      })}
      {block(frame(6+64*index,762,60,20),label,9.5/3.9,{color:"#333",fontWeight:500,zIndex:9})}
    </Fragment>)}
  </>;
}

function Interface({scene,images}:{scene:ReviewScene;images:Pic[]}) {
  const {id,scan,market}=scene;
  const jp=market==="jp",br=market==="br",us=market==="us";
  const label=(en:string,pt:string,ja:string)=>jp?ja:br?pt:en;
  const accent=jp?"#ca3021":br?"#bc2421":"#b9ea00";
  const cta={background:accent,color:us?"#171717":"#fff",borderRadius:"8cqw",zIndex:5};
  const white={background:"#fff",color:"#191919",borderRadius:"5cqw",zIndex:2};
  const skip=block(coldSkip,label("Skip","Pular","スキップ"),3.4,{background:"#343434",borderRadius:"8cqw",zIndex:7});
  if(id==="main")return <>
    {us&&block([11,18.7,78,8.4],"",3,{background:"#171b12",borderRadius:"12cqw",zIndex:1})}
    {us&&code(30,29.86,40)}
  </>;
  if(id==="feed")return <FeedChrome scene={scene}/>;
  if(id.startsWith("cold")||id==="welcome")return <>
    {!scene.regions?.some(r=>r.field==="coldStartSkip")&&skip}
    {id==="cold3"&&us&&block(coldShare,"Share now",4.2,cta)}
    {(id==="cold3"&&us||id==="coldEnd")&&block(frame(180,632,30,30),"×",5,{borderRadius:"50%",background:"#0005",color:"#fff",zIndex:6})}
  </>;
  if (br && !scan && ["gift","opened","bonus"].includes(id)) return <>
    {block(frame(305,56,60,35),"Pular",14/3.9,{background:"#343434",borderRadius:"8cqw",zIndex:7})}
    {block(frame(30,id==="gift"?218:172,330,60),id==="gift"
      ? "Abra o baú para ver sua recompensa" : "Parabéns! Sua recompensa é de",24/3.9,{zIndex:7})}
    {id!=="gift" && block(frame(45,240,300,45),"R$100.000",36/3.9,{color:"#ffdc5c",zIndex:7})}
    {id==="bonus" && block(frame(65,576,300,56),"Recompensa por tempo limitado",18/3.9,{zIndex:7})}
  </>;
  if (br && !scan && id === "winning" && scene.figmaNode === "1:25846") return <>
    {block(frame(179,624,32,32),"×",7,{background:"#131115b3",borderRadius:"50%",zIndex:6})}
  </>;
  if(id==="gift"||id==="opened"||id==="bonus")return <>
    {skip}
    {block([8,20,84,7],jp?(id==="gift"?"ギフトを開けて報酬をチェック":"おめでとう！獲得できる報酬は"):id==="gift"?"Open the box to see\nwhat you can get this round":"Nicely done! Finish this round and get",5.6,{zIndex:5})}
    {id!=="gift"&&block([5,28,90,6],jp?"100,000 P":"★ 100,000",8,{color:"#ffe000",zIndex:5})}
    {id==="bonus"&&block([23,66,70,8],jp?"残り24時間\n今すぐ挑戦":"Only 24 hours left\nFinish now",5.4,{zIndex:7})}
  </>;
  if(id==="payout")return block([22,70,56,6],"100,000 Stars",6,{color:"#ffda22"});
  if(id.startsWith("task")){
    const multi=id==="taskMulti", vertical=id==="taskVertical";
    const compact=vertical && scan && br && !images.length;
    const bg=vertical?(br&&scan?"#380914":"#360811"):"#f5f5f6";
    const panel=vertical?(br&&scan?"#801a23":"#611812"):"#b31919";
    const title=label("Rewards","Recompensas","報酬");
    const headline=label("Limited-time events","Eventos por tempo limitado","期間限定イベント");
    // Only the surrounding, non-editable part of the Figma rewards list is static.
    const cut=multi?[29,51]:vertical?[73,100]:[26,49];
    return <>
      {block(full,null,3,{background:bg,zIndex:0})}
      {us&&<div className={styles.plate} style={{background:"center/100% 100% url("+assetSource(scene.preview)+")",clipPath:"polygon(0 0,100% 0,100% "+cut[0]+"%,0 "+cut[0]+"%,0 "+cut[1]+"%,100% "+cut[1]+"%,100% 100%,0 100%)"}}/>}
      {compact && <>
        {block(frame(0,0,390,225),null,3,{background:"linear-gradient(0deg,#380914,transparent 50%), center / cover url("+assetUrl("review-image-br-scan-og")+")",zIndex:1})}
        {block(frame(18,64,155,80),"TikTok · Recompensas",5.25,{color:"#fff",textAlign:"left",fontWeight:700,zIndex:2})}
        {block(frame(16,223,358,108),"Seus pontos   44",4.8,{...white,fontWeight:700})}
        {block(frame(16,352,358,237),null,3,{...white,zIndex:1})}
        {block(frame(35,367,310,36),"Recompensas diárias",4.3,{color:"#232328",zIndex:3,justifyContent:"flex-start"})}
        {["Assistir a vídeos","Convidar amigos","Check-in diário"].map((label,i)=><Fragment key={label}>
          {block(frame(34,418+i*56,36,36),null,3,{background:"url("+assetUrl("review-image-br-scan-coin")+") center / contain no-repeat",zIndex:2})}
          {block(frame(81,418+i*56,250,36),label,3.7,{color:"#373337",justifyContent:"flex-start",fontWeight:500,zIndex:2})}
        </Fragment>)}
        {block([6,73,88,4],headline,4.2,{color:"#fff",justifyContent:"flex-start"})}
      </>}
      {!us&&!compact&&<>
        {block([4,6,92,5],"TikTok · "+title,4.5,{color:vertical?"white":"#191919"})}
        {block([4,14,92,10],label("Your points    2,000","Seus pontos    44","ポイント    44P"),4.4,white)}
        {block([6,vertical?73:25,88,4],headline,4.2,{color:vertical?"#fff":"#222",justifyContent:"flex-start"})}
        {!vertical&&block([4,54,92,15],label("Daily rewards","Recompensas diárias","毎日の報酬"),4.4,white)}
      </>}
      {vertical&&<>
        {block([4,79,92,19],null,3,{zIndex:1,background:panel,borderRadius:"4cqw"})}
        {block(compact?[9,82,82,5]:[34,82,57,5],compact?"Convite com QR":headline,3.8,{zIndex:4,justifyContent:"flex-start"})}
        {block(compact?[9,87,60,4]:[34,87,37,4],scan?(br?"100.000":"100,000"):"2,000",4.3,{zIndex:4,color:"#ffd055",justifyContent:"flex-start"})}
        {!scene.regions?.length&&block([74,89,18,4],label("Go","Ir","進む"),3.6,cta)}
      </>}
      {multi&&!scene.regions?.some(r=>r.kind==="card")&&block([4,30,92,20],null,3,{background:panel,zIndex:1,borderRadius:"5cqw"})}
      {!multi&&!vertical&&!us&&block([4,27,92,21],null,3,{background:panel,zIndex:1,borderRadius:"4cqw"})}
    </>;
  }
  if(br && scan && id==="support")return <>
    {block(full,null,3,{background:"center / cover url("+assetUrl("review-page-jp-scan-figma-support")+")",zIndex:0})}
    {block(frame(16,46,358,61),null,3,{...white,borderRadius:"3.3cqw"})}
  </>;
  if(id==="instant"||id==="support"||id==="promo")return <>
    {block([2,5.8,96,9],null,3,white)}
    {block([19,6,61,8],label("Congrats! Points earned","Você ganhou pontos","ポイントを獲得しました"),3.5,{color:"#171717",zIndex:4,textAlign:"left"})}
    {block([81,6,15,8],label("Check","Verificar","確認"),3.6,{color:"#e3223d",zIndex:4})}
  </>;
  if(id==="guide")return null;
  if(scene.figmaNode === "1:24556") return <>
    {block(frame(35,360,320,36),"年末年始限定企画！",24/3.9,{zIndex:5,color:"#f6f6f6",fontWeight:700})}
    {block(frame(42,404,306,45),"友達を誘って、一緒にイベントを楽しんで、ポイントを貯めよう！",15/3.9,{zIndex:5,color:"#ffffffe0",fontWeight:400,letterSpacing:".004049em"})}
    {block(frame(48,584,294,14),null,3,{background:"#e3e5e4",borderRadius:"3cqw",zIndex:5})}
    {block(frame(48,584,180,14),null,3,{
      background:"repeating-linear-gradient(135deg,#fff3 0 1cqw,transparent 1cqw 3cqw),linear-gradient(90deg,#ff542c,#ffd72a 93%,#fff)",
      borderRadius:"3cqw",zIndex:6,
    })}
    {block(frame(303,560,38,35),null,3,{
      background:"url(/api/turntable-preview/review-image-jp-asseticon01image.webp) center/contain no-repeat",zIndex:6,
    })}
    {block(frame(288,589,68,18),"100,000円分",10/3.9,{
      background:"#d93522",color:"#fff",borderRadius:"3cqw",zIndex:6,
    })}
    <div className={styles.layer} style={{ ...position(full), zIndex:6,
      clipPath:"inset(77.96209% 0 0 round 6.67cqw 6.67cqw 0 0)",
      background:"url(" + assetSource(scene.preview) + ") 0 0 / 100% 100% no-repeat" }}/>
  </>;
  if(id==="toast")return block([10,43,80,13],"+3",5,{background:"#242428ee",borderRadius:"5cqw",zIndex:2});
  if (br && !scan && id === "success" && scene.figmaNode === "1:25794") return <>
    {block(frame(45,278,300,289),null,3,{...white,background:"linear-gradient(#fffdbb, #fff 43%)",borderRadius:"4.1cqw"})}
    {block(frame(45,186,32,32),"×",7,{background:"#131115b3",borderRadius:"50%",zIndex:6})}
  </>;
  if (scene.figmaNode === "1:32265" || scene.figmaNode === "1:32433") {
    const settlement = id === "settlement";
    return <>
      {settlement && block(frame(45,278,300,271), null, 3, {
        background:"linear-gradient(#fffdbb, #fff 43%)", borderRadius:"4.1cqw", zIndex:2,
      })}
      {block(frame(179,settlement ? 569 : 624,32,32), "×", 7, {
        background:"#131115b3", borderRadius:"50%", color:"#fff", zIndex:6,
      })}
    </>;
  }
  if (br && scan && (id === "success" || id === "failure" || id === "error")) {
    const success = id === "success";
    const top = success ? 337 : id === "failure" ? 328 : 340.5;
    const bottom = success ? 613 : id === "failure" ? 545 : 555;
    return <>
      {block(frame(45,top,300,bottom-top),null,3,{...white,borderRadius:"4.1cqw"})}
      {success && block(frame(65,481,260,44),"Amigos convidados: 1",3.6,{
        color:"#56565d",fontWeight:400,zIndex:4,background:"#f6f6f7",borderRadius:"3cqw",
      })}
      {id === "failure" && block(frame(65,423,260,36),"Confira o convite e tente novamente.",13/3.9,{
        color:"#56565d",fontWeight:400,zIndex:4,
      })}
      {id === "error" && <>
        {block(frame(65,374,260,42),"Não foi possível ajudar",20/3.9,{color:"#191919",zIndex:5})}
        {block(frame(65,419,260,32),"Tente novamente em alguns instantes.",3.6,{color:"#56565d",fontWeight:400,zIndex:4})}
        {block(frame(65,476,260,48),"Tentar de novo",16/3.9,cta)}
      </>}
      {block(frame(179,bottom+16,32,32),"×",7,{
        background:"#131115b3",borderRadius:"50%",color:"#fff",zIndex:6,
      })}
    </>;
  }
  if(["success","failure","error","prize","winning","settlement"].includes(id)){
    const fail=id==="failure"||id==="error";
    const top=fail?37:33;
    return <>
      {block(scene.japaneseWheelLayout ? fail ? frame(45,330,300,168) : frame(45,278,300,271)
        : scan&&br ? frame(45,fail?287:291,300,fail?303:299):[11.5,top,77,fail?32:36],
        null,3,scene.japaneseWheelLayout ? {...white,borderRadius:"4.1cqw"} : white)}
      {scan&&br&&block(frame(70,410,250,58),fail?
        (id==="error"?"Tente novamente em alguns instantes.":"Confira o convite e tente novamente."):"Amigos convidados: 1",
        3.6,{color:"#56565d",fontWeight:400,zIndex:4,background:fail?"transparent":"#f6f6f7",borderRadius:"3cqw"})}
      {!scene.regions?.some(r=>r.field?.endsWith("Title") || r.popupRole === "title")&&block(scene.japaneseWheelLayout ? frame(63,314,264,44) : [14,top+5,72,5],fail?label("Help failed","Não foi possível ajudar","応援できませんでした"):label("Congratulations!","Parabéns!","おめでとう！"),scene.japaneseWheelLayout ? 24/3.9 : 5,{zIndex:5,color:"#191919"})}
      {br&&!scan&&!fail&&!scene.regions?.some(r=>r.popupRole === "amount")&&block([17,46,66,6],"100.000 P",6.2,{zIndex:6,color:"#bc2421"})}
      {!scene.regions?.some(r=>r.bg?.includes("Button")||r.field?.endsWith("Btn"))&&block(scene.japaneseWheelLayout ? frame(70,471,250,50) : [18,57,64,6],fail?label("Try again","Tentar de novo","もう一度"):"OK",4.2,cta)}
      {block(scene.japaneseWheelLayout ? frame(179,fail ? 522 : 569,32,32) : [46,71,8,3.7],"×",scene.japaneseWheelLayout ? 7 : 5,{background:scene.japaneseWheelLayout ? "#131115b3" : "#ffffff30",borderRadius:"50%",zIndex:6})}
    </>;
  }
  if (id === "og" && scene.japaneseWheelLayout) return <>
    {block([0,3.8,100,7], "Publicações", 4.5, {fontWeight:700})}
    {block([5,18,90,5], "Diga algo sobre isso…", 3.8, {color:"#bbb",justifyContent:"flex-start",fontWeight:400})}
    {block([2,50,96,13], null, 3, {background:"#303030",zIndex:1})}
    {block([0,94,100,0.18], null, 3, {background:"#ffffff25"})}
  </>;
  if(br && scan && id==="og")return <>
    {block(frame(0,40,390,54),"Publicações",16/3.9,{color:"#fff",background:"#28292c",fontWeight:700})}
    {block(frame(18,110,310,38),"TikTok Lite",16/3.9,{color:"#fff",justifyContent:"flex-start",fontWeight:700})}
    {block(frame(18,163,354,38),"Diga algo sobre isso…",14/3.9,{color:"#ccc",fontWeight:400,justifyContent:"flex-start"})}
    {block(frame(8,416,374,115),null,3,{background:"#27282b",borderRadius:"0 0 2cqw 2cqw",zIndex:1})}
    {block(frame(23,425,345,21),"tiktok.com",11/3.9,{color:"#bfc0c4",fontWeight:400,justifyContent:"flex-start",zIndex:3})}
  </>;
  if(id==="og")return <>
    {block([5,9,90,6],label("Feed","Publicações","フィード"),4.5)}
    {block([5,17,90,5],label("Say something about this…","Diga algo sobre isso…","コメントを書く…"),3.8,{color:"#bbb",justifyContent:"flex-start"})}
    {block(br&&scan?frame(7.3,424,374.4,108):[2,49,96,14],null,3,{background:jp||br&&scan?"#fff":"#303030",zIndex:1})}
  </>;
  if(id==="reflow"||id==="expired")return <Reflow scene={scene}/>;
  if(scan && br && id==="tribute")return <>
    {block(frame(39,457,312,172),null,3,{...white,borderRadius:"4.1cqw",zIndex:2})}
    {block(frame(57,484,171,25),"Recompensas extras",15/3.9,{justifyContent:"flex-start",fontWeight:700,color:"#242428",zIndex:4})}
    {block(frame(235,484,95,25),null,3,{background:"#811b22",borderRadius:"5cqw",zIndex:4})}
    {["Compartilhe o convite com um amigo.","Peça para ele acessar o TikTok Lite.","Ganhe pontos quando ele concluir a tarefa."].map((text,i)=><Fragment key={text}>
      {block(frame(63,514+[0,35,70][i],19,19),String(i+1),3.2,{background:"#ffefb8",color:"#61440c",borderRadius:"50%",zIndex:4})}
      {block(frame(92,503+[0,35,70][i],235,42),text,13/3.9,{justifyContent:"flex-start",textAlign:"left",fontWeight:500,color:"#252429",zIndex:4})}
    </Fragment>)}
    <ScanShareTray />
  </>;
  if(scan && br && id==="landing")return <>
    {block(frame(0,0,390,844),null,3,{background:"#f4f4f5",zIndex:0})}
    {block(frame(20,52,350,32),"TikTok Lite",5.2,{color:"#151519",zIndex:2})}
    {block(frame(16,110,358,298),null,3,white)}
    {block(frame(42,136,306,38),"Um amigo pediu sua ajuda",5.2,{color:"#151519",zIndex:4})}
    {block(frame(42,178,306,38),"Escaneie o código QR e ganhe pontos.",3.7,{color:"#535358",zIndex:4,fontWeight:400})}
    {["Abrir o app","Escanear","Ganhar"].map((text,i)=><Fragment key={text}>
      {block(frame(18+i*123,480,108,26),text,3.7,{color:"#202025",zIndex:3})}
    </Fragment>)}
    {block(frame(16,520,358,131),null,3,white)}
    {block(frame(35,538,320,28),"Como participar",4.3,{color:"#151519",zIndex:3})}
    {block(frame(42,568,306,60),"Abra o TikTok Lite e escaneie o código QR do convite para ajudar seu amigo.",3.7,{color:"#535358",fontWeight:400,zIndex:3})}
    {block(frame(24,751,342,52),"Abrir o TikTok Lite",4.2,{...cta,background:"#fe2c55"})}
  </>;
  if(id==="tribute"||id==="landing")return <>
    {block([4,15,92,8],label("Scan and get rewards","Escaneie e ganhe","スキャンして報酬を獲得"),5.8,{color:"#441716"})}
    {block([6,39,88,24],null,4,{...white,background:jp&&id==="tribute"?"#552119":"#fff",opacity:.9,zIndex:1})}
    {block([18,69,64,6],label("Continue","Continuar","続ける"),4.7,cta)}
  </>;
  if (scene.japaneseWheelLayout && ["qr","link","firstShare","progressShare"].includes(id)) {
    const chrome = id === "firstShare" ? "firstshare" : id === "progressShare" ? "progressshare" : id;
    const footerTop = id === "firstShare" ? 658 : 650;
    const markedShare = scene.markedBrPreview && (id === "qr" || id === "link");
    return <>
      {id === "qr" && <>
        {markedShare ? <div className={styles.layer} style={{...position(full),zIndex:6,
          clipPath:"inset(33.62% 34.1% 51.72% 34.1% round 3.5cqw)"}}>
          <Artwork asset={scene.preview}/>
        </div> : block(frame(135,291,120,120),null,3,{
          background:"white url(/turntable-jp/qr.png) center/contain no-repeat", zIndex:6,
        },styles.qr)}
        <div className={styles.layer} style={{...position(full),zIndex:4,
          clipPath:"inset(63.27014% 11.53846% 27.25118% 11.53846% round 0 0 8cqw 8cqw)"}}>
          <Artwork asset={scene.preview}/>
        </div>
      </>}
      {id === "progressShare" && block(frame(48,584,294,14),null,3,{
        background:"#e3e5e4",borderRadius:"3cqw",zIndex:5,
      })}
      <div className={styles.layer} style={{...position(full),zIndex:6,
        clipPath:`inset(${footerTop / 8.44}% 0 0 round 6.67cqw 6.67cqw 0 0)`}}>
        <Artwork asset={markedShare ? scene.preview : {id:"review-page-jp-eoy-wheel-" + chrome + "-4x", title:"", size:[390,844]}}/>
      </div>
      {!markedShare && block(frame(103,footerTop+12,184,31),"Enviar para",16/3.9,{
        background:"#fff", color:"#181818", fontWeight:700, zIndex:7,
      })}
    </>;
  }
  const saved=images.some(i=>i.key==="saveSheetBgImg");
  const sheetEnd=saved?72+300*1060/780:452;
  const brScanQR = br && scan && id === "qr" && !saved;
  const square=saved ? (br?frame(141,212,98,98):frame(126,217,88,88)) : frame(133,197,124,124);
  if (brScanQR) return <>
    {block(frame(135,291,120,120),null,3,{background:"white url(/turntable-jp/qr.png) center/contain no-repeat",zIndex:6},styles.qr)}
    {["Compartilhar","Escanear","Ganhar"].map((step,i)=><Fragment key={step}>
      {block(frame(66+i*86,475,86,25),step,11/3.9,{zIndex:6,color:"#fff",fontWeight:500})}
    </Fragment>)}
    {block(frame(45,534,300,74),<span style={{textAlign:"left",lineHeight:1.45}}>TikTok Lite<br/>Convite com QR</span>,15/3.9,{...white,borderRadius:"0 0 5cqw 5cqw",justifyContent:"flex-start",paddingInline:"4cqw",zIndex:4})}
    <ScanShareTray qr />
  </>;
  return <>
    {id==="qr"&&((jp&&!scan)||(br&&scan)||saved
      ? block(scan?square:[34.5,33.55,31,31*390/844],null,3,{background:"white url(/turntable-jp/qr.png) center/contain no-repeat",zIndex:6},styles.qr)
      : scene.japaneseWheelLayout ? code(34.5,34.48,31) : code(34,scan?23:31,32))}
    {id==="qr"&&scan&&br&&!saved&&["Compartilhar","Escanear","Ganhar"].map((label,i)=><Fragment key={label}>
      {block(frame(71+i*82,472,84,28),label,2.95,{zIndex:5,color:"white"})}
    </Fragment>)}
    {id==="qr"&&block(scan?frame(45,sheetEnd,300,68):[11.5,63,77,8],"TikTok",4.1,{...white,borderRadius:"0 0 4cqw 4cqw",zIndex:4})}
    {id==="firstShare"&&us&&block([17,33,66,5],"Share for more spins",4.3,{color:"#191919",zIndex:6})}
    {/* The JP footer artwork already includes the three localized steps. */}
    {id==="link"&&!jp&&block(scene.japaneseWheelLayout ? frame(80,472,230,28) : [14,60,72,7],label("Share activity","Compartilhar","シェア"),4.4,{zIndex:6})}
    {block([0,scan?68:78,100,32],null,4,{...white,zIndex:6,
      borderRadius:scene.japaneseWheelLayout ? "6.67cqw 6.67cqw 0 0" : white.borderRadius})}
    {block([8,scan?70:80,84,5],label("Send to","Enviar para","送信先"),4,{zIndex:7,color:"#181818"})}
    {scene.japaneseWheelLayout && block(frame(349,672,24,26),"×",5,{zIndex:7,color:"#181818"})}
    {["↗","M","f","✉","•••"].map((v,i)=><Fragment key={v}>{block(scene.japaneseWheelLayout ? frame(15+i*74,722,47,47) : [6+i*18.6,scan?78:86,13,6],v,5,{background:["#222","#06b977","#1676ec","#2068cb","#e8e8e8"][i],color:i===4?"#181818":"#fff",zIndex:7,borderRadius:"50%"})}</Fragment>)}
  </>;
}

type SceneProps={scene:ReviewScene; edit?:SceneEdit;logos?:LogoFiles;selected?:string;focus?:string;highlight?:string;underlay?:boolean;manualMotion?:boolean;motion?: NonNullable<ReviewScene["motion"]>};

// One renderer for generation, localization, retouching, and final preview.
// No full-page capture sits behind a movable layer.
export function SceneLayers({scene,edit=scene.currentEdit,logos=scene.logos??{},selected,focus,highlight,underlay=false,motion,manualMotion}:SceneProps){
  const {id,market,scan}=scene;
  if (market === "jp" && !scan && scene.designPreview && scene.home &&
      (id === "qr" || id === "link" || id === "firstShare")) {
    const images = activeImages({ ...scene, currentEdit: edit }, selected);
    return <div className={styles.scene} data-layer-scene={id} data-market={market}>
      <div className={styles.underlay}><SceneLayers scene={scene.home} underlay/></div>
      {images.map(pic => <Layer key={pic.id} scene={scene} pic={pic} edit={edit} logos={logos}/>)}
      {id === "qr" && <>
        {block(frame(135,291,120,120),null,3,{
          background:"white url(/turntable-jp/qr.png) center/contain no-repeat",zIndex:6,
        },styles.qr)}
        <div className={styles.layer} style={{...position(full),zIndex:4,
          clipPath:"inset(63.27014% 11.53846% 27.25118% 11.53846% round 0 0 8cqw 8cqw)"}}>
          <Artwork asset={scene.preview}/>
        </div>
      </>}
      <div className={styles.layer} style={{...position(full),zIndex:6,
        clipPath:"inset(77.96209% 0 0 round 6.67cqw 6.67cqw 0 0)"}}>
        <Artwork asset={scene.preview}/>
      </div>
      {id === "firstShare" && block(frame(265, 541, 40, 33), "+1", 7.6, { zIndex: 6, color: "#fff" })}
      <LiveFields scene={scene} highlight={highlight}/>
    </div>;
  }
  const hasImageEdits = scene.images.some(pic => {
    const source = edit?.sources?.[pic.id];
    return source && (source.replacement || source.composition || source.x || source.y || source.scale !== 100);
  });
  if (market === "jp" && id === "og" && scene.designPreview) {
    const picture = scene.images[0];
    return <div className={styles.scene} data-layer-scene={id}>
      <div className={styles.layer} style={position(full)}><Artwork asset={scene.preview}/></div>
      {hasImageEdits && picture?.slot && <>
        {block(picture.slot, null, 3, { zIndex:2, background:"#242424" })}
        <Layer scene={scene} pic={picture} edit={edit} logos={logos} extra={{zIndex:3,overflow:"hidden"}}/>
      </>}
    </div>;
  }
  const markedImage = scene.markedBrPreview && (id === "og" || id === "taskEntry") ? scene.images[0] : undefined;
  const changedCopy = scene.regions?.some(region => !(id === "cold3" && region.field === "coldStartGoToShare")
    && region.value !== undefined && region.value !== region.copy);
  const markedColorEdit = scene.markedBrPreview && (
    (highlight && !(id === "taskEntry" && highlight === "BannerCardTextColor")) ||
    scene.colors.some(key => scene.changes?.[key] && !(id === "taskEntry" && key === "BannerCardTextColor"))
  );
  if (scene.markedLayers && (!changedCopy || id === "feed")) {
    const { plates, imageKeys } = scene.markedLayers;
    const active = activeImages({...scene,currentEdit:edit},selected);
    const editable = imageKeys.map(key => active.find(image => stateGroup(id, image.key) === stateGroup(id, key)));
    const animated = motion ? editable.find(pic => pic && (
      id.startsWith("cold") || id === "reflow" || feedRole(pic.key).startsWith("animation_")
    )) : undefined;
    const feedBacking = feedBackground(scene);
    return <div className={styles.scene} data-layer-scene={id} data-market={market} style={{background:feedBacking}}>
      {plates.map((plate,index) => {
        const picture = editable[index];
        return <Fragment key={plate}>
          {/* The first feed plate is an opaque fallback behind the movable artwork. */}
          {(id !== "feed" || (index !== 3 && !(index === 0 && feedBacking))) && <div className={styles.layer} style={{...position(full),zIndex:index*2,
            clipPath:id === "feed" && index === 2 ? "inset(62.5% 0 0)" : undefined}}>
            <TurntableFigmaPlate scene={scene} asset={{id:plate,title:"",size:[1560,3376]}} part={index}/>
          </div>}
          {picture && <Layer scene={scene} pic={picture} edit={edit} logos={logos}
            motion={picture === animated ? motion : undefined} manualMotion={manualMotion}
            extra={{zIndex:index*2+1}}/>}
        </Fragment>;
      })}
      {id === "feed" && <LiveFields scene={scene} highlight={highlight}/>}
      {id === "cold3" && <LiveFields scene={{ ...scene,
        regions: scene.regions?.filter(region => region.field === "coldStartGoToShare"),
      }} highlight={highlight}/>}
    </div>;
  }
  if (markedImage?.slot && (id === "taskEntry" || !changedCopy && !markedColorEdit)) {
    return <div className={styles.scene} data-layer-scene={id}>
      <div className={styles.layer} style={position(full)}><Artwork asset={scene.preview}/></div>
      <div className={styles.layer} style={{ ...position(markedImage.slot), zIndex:2,
        background:id === "og" ? "#242424" : "#f5f5f6" }}/>
      <Layer scene={scene} pic={markedImage} edit={edit} logos={logos} extra={{zIndex:3,overflow:"hidden"}}/>
      {id === "taskEntry" && <LiveFields scene={scene} highlight={highlight}/>}
    </div>;
  }
  const alternate = selected && scene.images.some(pic => pic.id === selected && /^(saveSheetBgImg|saveQrCodeImg)$/.test(pic.key));
  if (market === "jp" && scan && scene.preview.id.startsWith("review-page-jp-scan-figma-") && id !== "og") {
    const picture = scene.images[0];
    const slot = picture?.slot;
    const liveRegions = scene.regions?.filter(region => region.value !== undefined && region.value !== region.copy);
    const topOfCard = id === "success" ? 337 : id === "failure" ? 328 : id === "error" ? 340.5 : 457;
    return <div className={styles.scene} data-layer-scene={id} data-market={market}>
      <div className={styles.layer} style={{...position(full),background:`url("${assetSource(scene.preview)}") center / 100% 100% no-repeat`}}/>
      {hasImageEdits && picture && slot && <>
        {id !== "support" && id !== "tribute" && <div className={styles.layer} style={{
          ...position(full),zIndex:1,
          clipPath:`inset(${slot[1]}% ${100-slot[0]-slot[2]}% ${100-topOfCard/8.44}% ${slot[0]}%)`,
          background:"url(/api/turntable-preview/review-page-jp-scan-figma-tribute.webp) center / 100% 100% no-repeat",
        }}/>}
        {block(id === "support" ? slot : [slot[0],topOfCard/8.44,slot[2],Math.max(0,slot[1]+slot[3]-topOfCard/8.44)],null,3,{
          zIndex:2,background:"#fff",borderRadius:id === "support" ? 0 : "4cqw 4cqw 0 0",
        })}
        <Layer scene={scene} pic={picture} edit={edit} logos={logos} extra={{zIndex:4}}/>
      </>}
      <TurntableRasterColors scene={scene} className={styles.layer}/>
      <LiveFields scene={{...scene,regions:liveRegions}} highlight={highlight}/>
    </div>;
  }
  if (market === "jp" && scan && id === "qr" && scene.figmaNode === "55:67622") {
    const images = activeImages({...scene,currentEdit:edit},selected);
    const panel = frame(45,154,300,380);
    return <div className={styles.scene} data-layer-scene={id} data-market={market}>
      <div className={styles.layer} style={{...position(full),background:`url("${assetSource(scene.preview)}") center / 100% 100% no-repeat`}}/>
      {block(panel,null,3,{zIndex:1,background:"#ffdfb9",borderRadius:"8cqw 8cqw 0 0"})}
      {images.map(pic=><Layer key={pic.id} scene={scene} pic={pic} edit={edit} logos={logos} extra={
        pic.key === "SharePanelBgImage" ? {borderRadius:"8cqw 8cqw 0 0",overflow:"hidden"} : undefined}/>)}
      {block(frame(135,291,120,120),null,3,{
        background:"white url(/turntable-jp/qr.png) center/contain no-repeat",zIndex:6,
      },styles.qr)}
      <LiveFields scene={scene} highlight={highlight}/>
    </div>;
  }
  if (scan && id === "reflow" && market === "jp" && !changedCopy) {
    const poster = scene.images.find(pic => pic.key === "ReflowBigCardVideoPoster");
    return <div className={styles.scene} data-layer-scene={id} data-market={market}>
      <div className={styles.layer} style={position(full)}><Artwork asset={scene.preview}/></div>
      {(motion || hasImageEdits) && poster && <>
        <div className={styles.layer} style={{
          ...position(reflowCard), zIndex: 3, borderRadius: "7.7cqw", overflow: "hidden",
          background: "linear-gradient(#ffcb7a 0%, #ffe3a6 75%, #ffdb76 100%)",
          maskImage: "linear-gradient(#000 58%, transparent 60%)",
        }}>
          <Layer scene={scene} pic={poster} box={full} edit={edit} logos={logos}
            motion={motion} manualMotion={manualMotion}/>
        </div>
        <div className={styles.layer} style={{
          ...position(full), zIndex: 4,
          clipPath: market === "jp"
            ? "polygon(12% 18%, 32% 18%, 32% 20.7%, 48% 20.7%, 48% 23.4%, 25% 23.4%, 25% 25%, 12% 25%)"
            : "inset(18.4% 45% 75.5% 11% round 2cqw)",
          maskImage: market === "jp" ? "linear-gradient(transparent 17.7%, #000 18.5%, #000 23.6%, transparent 25.2%)" : undefined,
        }}><Artwork asset={scene.preview}/></div>
      </>}
      <TurntableRasterColors scene={scene} className={styles.layer}/>
    </div>;
  }
  const useReflowDesign = market === "jp" && !scan && id === "reflow" && scene.designPreview && !edit?.replacement;
  const markedAlternate = scene.markedBrPreview && scene.images.some(pic => pic.id === selected &&
    (pic.key.endsWith("animation_picture") || /^ReflowBigCard(?:VideoPoster|BgImage)$/.test(pic.key)));
  if ((!motion || useReflowDesign) && scene.designPreview && !hasImageEdits && !alternate && !changedCopy &&
      !markedColorEdit && !markedAlternate && !(scene.markedBrPreview && underlay)) {
    return <div className={styles.scene} data-layer-scene={id}>
      <div className={styles.layer} style={position(full)}><Artwork asset={scene.preview}/></div>
      {(!scene.markedBrPreview || id === "taskEntry") && <TurntableRasterColors scene={scene} className={styles.layer}/>}
      {motion && useReflowDesign && <div className={styles.layer} style={{
        ...position(reflowCard), borderRadius: "7.7cqw", overflow: "hidden",
        clipPath: "polygon(54% 0, 100% 0, 100% 59%, 0 59%, 0 18%, 54% 18%)",
        maskImage: "linear-gradient(#000 51%, transparent 59%)",
      }}>
        <video key={motion.file} className={styles.motionVideo} data-motion-preview={scene.id}
          src={motionPreviewUrl(motion.file)} muted autoPlay={!manualMotion} preload="metadata" loop playsInline aria-label={motion.title}/>
      </div>}
    </div>;
  }
  if (id === "jpNewYearTask" || id === "taskMulti" && scene.preview.id.endsWith("-task-multi")) return <div className={styles.scene} data-layer-scene={id} data-market={market}>
    <TurntableJpTaskPage scene={scene} focus={focus} highlight={highlight}
      layer={pic => <Layer scene={scene} pic={pic}
        edit={id === "jpNewYearTask" && pic.key === "TaskCardImage" ? scene.currentEdit : edit} logos={logos}/>}/>
  </div>;
  if(isScanReward(scene)) return <div className={styles.scene} data-layer-scene={id} data-market={market}>
    <ScanReward scene={scene} edit={edit} selected={selected} highlight={highlight} focus={focus} underlay={underlay}
      layer={(pic,box,zIndex)=><Layer scene={scene} pic={pic} box={box} edit={edit} logos={logos} extra={{zIndex}}/>}/>
  </div>;
  const brScanQr = market === "br" && scan && id === "qr";
  const images=brScanQr ? scene.images : activeImages({...scene,currentEdit:edit},selected);
  const motionLayer = motion && (id === "feed"
    ? images.find(pic => feedRole(pic.key) === "animation_cover_image") ?? images.find(pic => feedRole(pic.key) === "animation_picture")
    : id === "main" ? images.find(pic => pic.key === "IPImage")
    : id === "reflow" ? images.find(pic => pic.key === "ReflowBigCardVideoPoster")
    : id === "gift" ? images.find(pic => pic.key === "GiftOpeningGiftCoverBeforeOpenImage")
    : images.find(pic => pic.key.startsWith("BannerAnim")));
  const reflow=id==="reflow"||id==="expired";
  const background=id==="main"&&scan?"#020303"
    : market==="br"&&scan&&["instant","support","tribute"].includes(id)?"#17171f"
    : reflow?"#f1f1f1":id==="landing"||id==="tribute"?"#fff3e5"
    : id==="og"?"#1a1a1c":id==="feed"?feedBackground(scene)||"#201219":market==="jp"?"#f7dfb1":"#200809";
  const foreground=hasHomeLayer(scene);
  const chosen=scene.images.find(i=>i.id===selected);
  const isState=(key:string)=>chosen?.key===key || !!edit?.sources?.[scene.images.find(i=>i.key===key)?.id??""];
  const lifted=foreground&&id==="guide"&&scene.home?activeImages(scene.home).filter(pic=>
    stateGroup("main",pic.key)==="spin" || (pic.key==="FingerImage"&&!scene.images.some(other=>other.key===pic.key))
  ):[];
  const liftedSlots=new Set(lifted.map(pic=>stateGroup("main",pic.key)));
  return <div className={styles.scene} data-layer-scene={id} data-market={market} style={{background}}>
    {foreground&&scene.home&&<div className={styles.underlay} data-has-skip={id.startsWith("cold")||id==="welcome"||undefined}>
      <SceneLayers scene={{...scene.home, images:scene.home.images.filter(pic=>includesHomeImage(scene,pic)&&!liftedSlots.has(stateGroup("main",pic.key)))}} underlay/>
    </div>}
    {id==="main"&&!scan ? <Wheel scene={scene} edit={edit} logos={logos}/> : <Interface scene={scene} images={images}/>}
    {lifted.map(pic=><Layer key={pic.id} scene={scene} pic={pic} edit={scene.home?.currentEdit} logos={logos}
      box={pic.key==="FingerImage" ? frame(247,633,market==="br"?60:66,market==="br"?66:60) : undefined}/>)}
    {images.map(pic=>{
      if (id==="main" && !scan && market==="us" &&
        /^(FingerImage|ButtonIcon0[12]Image|TributeEntryIconImage)$/.test(pic.key) && !isState(pic.key))return null;
      if (id==="main" && pic.key==="FingerImage" && (underlay||!isState(pic.key)))return null;
      if(id==="main" && !scan && pic.key==="AssetIcon01Image")return null;
      return <Layer key={pic.id} scene={scene} pic={pic} edit={edit} logos={logos}
        motion={pic === motionLayer ? motion : undefined} manualMotion={manualMotion}
        extra={brScanQr && pic.key === "SharePanelBgImage"
          ? {borderRadius:"8cqw 8cqw 0 0",overflow:"hidden"}
          : fieldName(pic.key).includes("animation.") ? {zIndex:3} : undefined}/>;
    })}
    {motion && !motionLayer && <video className={styles.motionFallback} data-motion-preview={scene.id}
      key={motion.file} src={motionPreviewUrl(motion.file)} muted autoPlay={!manualMotion} preload="metadata" loop playsInline aria-label={motion.title}/>}
    <LiveFields scene={scene} highlight={highlight}/>
    {!(market==="br" && scan && id==="support")&&id!=="feed"&&!reflow&&!foreground && !underlay && block([5,1.5,90,3.4],"8:00",3.4,{color:id==="tribute" && scan && market==="br"?"white":["taskEntry","taskMulti","landing","tribute"].includes(id)?"#161616":"#fff",justifyContent:"flex-start",zIndex:8,textShadow:"0 1px 3px #0005"})}
    {!(market==="br" && scan && id==="support")&&id!=="feed"&&!reflow&&!underlay&&block([34,98.5,32,.54],null,3,{background:"#aaa9",borderRadius:"6cqw",zIndex:9})}
  </div>;
}

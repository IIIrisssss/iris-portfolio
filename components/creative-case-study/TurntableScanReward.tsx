import { Fragment, useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import type { ReviewScene } from "./TurntableReviewData";
import type { SceneEdit } from "./TurntableSceneEdit";
import { scanRect as rect, scanSheetHeight } from "./TurntableSceneLayout";
import { imageArea } from "./TurntableImageAreas";
import { regionFor } from "./TurntableLiveFields";
import { paint } from "./TurntablePackageColors";
import css from "./TurntableScanReward.module.css";

type Pic = ReviewScene["images"][number];
type Rect = [number,number,number,number];
const unit = (n:number) => n / 3.9 + "cqw";
const at = ([x,y,w,h]:Rect) => ({left:x+"%",top:y+"%",width:w+"%",height:h+"%"});
const icon = (id:string) => "url(/turntable-jp/"+id+")";
const date = ["12","31","23","59","59"];

export function ScanReward({scene,edit,selected,focus,highlight,underlay,layer}:{
  scene:ReviewScene;edit?:SceneEdit;selected?:string;focus?:string;highlight?:string;underlay:boolean;
  layer:(image:Pic,slot:Rect|undefined,depth:number)=>ReactNode;
}) {
  const br=scene.market==="br";
  const viewport=useRef<HTMLDivElement>(null);
  const marker=focus ? imageArea(scene,focus) : highlight ? regionFor(scene,highlight)?.box : undefined;
  const target=marker ?? (selected ? imageArea(scene,selected) : undefined);
  const bottom=!underlay && !!target && target[1]+target[3] > 844*100/scanSheetHeight;
  useEffect(()=>{
    const el=viewport.current;
    if(!el)return;
    const adjust=()=>{el.scrollTop=bottom ? el.scrollHeight-el.clientHeight : 0;};
    adjust();
    const observer=new ResizeObserver(adjust);
    observer.observe(el);
    return ()=>observer.disconnect();
  },[bottom,focus,selected,highlight,scene.id]);

  const entry=(key:string)=>scene.changes?.[key]??scene.palette?.find(f=>f.key===key);
  function color(key:string) {
    const field=entry(key),value=paint(field?.value??null);
    return field?.opacity!==undefined&&field.opacity<100
      ? "color-mix(in srgb,"+value+" "+field.opacity+"%,transparent)" : value;
  }
  const dark=entry("themeMode")?.value?.startsWith("深");
  const panelDark=br?dark:entry("TributeComponentThemeMode")?.value?.startsWith("深");
  const text=(key:string)=>{
    const r=scene.regions?.find(i=>i.field===key);
    return (r?.value??r?.copy??"").replace(/\{num([1-5])\}/g,(_,n)=>date[+n-1]);
  };
  const item=(name:string,box:Rect,content:ReactNode,font=14,style:CSSProperties={})=>(
    <span className={css.part} data-live-field={name} style={{...at(box),fontSize:unit(font),...style}}>{content}</span>
  );
  function art(key:string,z=1,box?:Rect) {
    const pic=scene.images.find(i=>i.key===key);
    return pic ? layer(pic,box,z) : null;
  }
  function symbol(file:string,w:number,h=w){
    return <i style={{display:"inline-block",flex:"none",width:unit(w),height:unit(h),background:"center / contain no-repeat "+icon(file)}}/>;
  }
  const label=(field:string,box:Rect,font:number,style:CSSProperties={},lines=1)=>{
    const content=text(field);
    const n=Array.from(content).reduce((len,c)=>len+(c.charCodeAt(0)>127?1:.55),0);
    return item(field,box,content,Math.min(font,box[2]*3.85*lines/Math.max(1,n)),style);
  };
  const amount=color("textHighLightColor"),primary=color("buttonBgColor");
  const surface=dark?"#20212a":"#fff",ink=color("themeMode");
  const mode=edit?.rewardMode??"both";
  const buttons=(fixed:boolean)=>["scanActionBtn","shareActionBtn"].map((field,i)=>{
    const box=fixed?rect(i?199:16,1234,175,52):rect(i?201:24,562,165,52);
    const glyph=icon(i?"share.svg":"scan.svg");
    return <Fragment key={field}>{item(field,box,<>{i?<i className={css.glyph} style={{maskImage:glyph}}/>:
      <svg width="4.2cqw" height="4.2cqw" viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
        <path d="M2 7V5Q2 2 5 2H7M13 2H15Q18 2 18 5V7M18 13V15Q18 18 15 18H13M7 18H5Q2 18 2 15V13M3 10H17"/>
      </svg>}{text(field)}</>,
      Math.min(16,126/Math.max(1,text(field).length*(br ? .6 : 1))),{
        color:color(i?"buttonTextColor":"buttonSubTextColor"),borderRadius:unit(26),
        background:i?primary:fixed?surface:color("buttonSubBgColor"),gap:unit(6),fontWeight:700,
      })}</Fragment>;
  });
  const panel=panelDark?"#181920":br?"#fff5ee":"#f8f8f8",card=panelDark?"#292a31":"#fff",caption=panelDark?"#f7f7f7":"#161619";
  const main=br?primary:color("MainActivityColor");
  const dayNames=br?["Dia 1","Hoje","Dia 3","Dia 7"]:["Day 1","Today","Day 3","Day 7"];
  const pointsOnly=mode==="points";
  const total=br?(pointsOnly?"8.888 P":"R$ 88,88"):(pointsOnly?"8,888 P":"8,888円分");
  const daily=(last:boolean)=>br ? (pointsOnly?(last?"1.800 P":"800 P"):(last?"R$ 18,00":"R$ 8,00"))
    : (last?"1,800":"800")+(pointsOnly?" P":"円");
  return <div className={css.viewport} data-scroll-page={scene.id} ref={viewport} data-locked={underlay}>
    <div className={css.sheet} style={{color:ink,background:surface,aspectRatio:"390/"+scanSheetHeight}}>
      {art("bgImg",0)}{art("bgBottomImg",0)}{art("bgCenterImg",1)}
      {item("status",rect(47,18,46,20),"13:13",15,{fontWeight:700})}
      {item("signal",rect(279,22,77,13),symbol("status.svg",77,13),12,{filter:dark?"invert(1)":undefined})}
      {item("back",rect(16,58,32,32),symbol("back.svg",20),12,{background:"#ffffffc9",borderRadius:"50%"})}
      {label("recordAndRule",rect(br?238:270,58,br?136:104,32),13,{borderRadius:unit(20),background:surface,opacity:.9,fontWeight:600})}
      {label("pageTitle",rect(32,96,326,30),24,{fontWeight:800})}
      {label("endDateLabel",rect(50,126,290,18),11,{opacity:.65})}
      {item("rewardCard",rect(42,158,306,136),null,12,{borderRadius:unit(32),background:surface,boxShadow:"0 .25cqw 2cqw #0001"})}
      {item("textHighLightColor",rect(105,171,180,28),br?(mode==="points"?"2.000 P":"R$ 20,00"):mode==="points"?"2,000 P":"2,000円分",26,{fontWeight:750,color:amount})}
      {label("newUserRewardLabel",rect(100,201,190,20),11,{opacity:.65})}
      {["thirtyDayReturnLabel","oneDayReturnLabel","activeUserLabel"].map((field,i)=>{
        const points=mode==="points" || (mode==="both"&&i>0),x=54+i*94;
        return <Fragment key={field}>
          {points&&art("rewardIcon",4,rect([x+10,167,261][i],240,12,12))}
          {item("rewardAmount",rect(x+(points&&!br?16:0),237,94-(points&&!br?16:0),18),br?(points?["200 P","1.000 P","100 P"]:["R$ 2,00","R$ 10,00","R$ 1,00"])[i]:["200","1,000","100"][i]+(points?"":"円分"),14,{fontWeight:700,opacity:.75})}
          {label(field,br?rect(54+i*94,255,94,32):rect(69+i*94,256,64,28),10,{opacity:.7,textWrap:"balance"},br?3:2)}
        </Fragment>;
      })}
      {item("qr",rect(117,318,156,156),symbol("qr.png",136),12,{borderRadius:unit(16),background:"#fff",boxShadow:"0 .25cqw 2cqw #0001"})}
      {item("steps",rect(114,494,162,1),null,12,{borderTop:"1px dashed #bababa"})}
      {["step1Desc","step2Desc","step3Desc"].map((field,i)=><Fragment key={field}>
        {item("step",rect(101+81*i,482,26,26),symbol(["share.svg","scan.svg","gift.svg"][i],i===1?26:16),12,{background:"#fff",filter:dark?"invert(1)":undefined})}
        {label(field,br?rect(76+i*81,508,76,30):rect(86+i*81,508,56,26),10,{opacity:.65,textWrap:"balance"},2)}
      </Fragment>)}
      {buttons(false)}
      {item("gesture",rect(328,588,56,59),symbol("hand.png",56,59))}
      {item(br?"extraPanel":"TributeComponentThemeMode",rect(16,700,358,513),null,12,{background:panel,borderRadius:unit(32)})}
      {item("extraRewards",rect(24,708,342,24),br?"Recompensas extras":"追加報酬",16,{color:caption,fontWeight:700})}
      {item("extraInfo",rect(48,748,294,40),br?"Lembre seus amigos de assistir a vídeos por 15 segundos todos os dias.":"毎日 15 秒間だけビデオを見るよう友達に伝えましょう。",14,{color:caption,textAlign:"left",opacity:.75})}
      {item("total",rect(28,798,334,45),<><span>{br?"Total de recompensas":"総報酬"}</span><b style={{color:amount}}>{total}</b></>,14,
        {paddingInline:unit(20),justifyContent:"space-between",fontWeight:700,background:card,borderRadius:unit(12),color:caption})}
      {[0,160].map(dy=><Fragment key={dy}>
        {item("row",rect(28,863+dy,334,140),null,12,{background:card,borderRadius:unit(16)})}
        {item("avatar",rect(40,875+dy,28,28),br?"A"+(dy?2:1):symbol("avatar.png",28),12,{color:caption,background:br?panel:undefined})}
        {item("name",rect(76,875+dy,120,28),br?"Amigo "+(dy?2:1):"Yuzixi",14,{color:caption,justifyContent:"start",fontWeight:700})}
        {item(br?"remind":"MainActivityColor",rect(270,875+dy,80,28),br?"Lembrar":"記憶する",13,{color:color(br?"buttonTextColor":"MainButtonTextColor"),background:main,borderRadius:unit(16),fontWeight:700})}
        {dayNames.map((day,i)=>{
          const x=40+i*82, y=920+dy;
          return <Fragment key={day}>
            {item("day",rect(x,y,70,69),null,10,{background:i===1?"color-mix(in srgb,"+main+" 16%,"+card+")":panel,borderRadius:unit(8)})}
            {item("dayLabel",rect(x,y+4,70,14),day,10,{color:caption,opacity:i===1?1:.56})}
            {!br&&(i===1||i===2) ? art(scene.market === "jp" ? "rewardIcon" : i===1?"TributeTodayIconImage":"TributeNonTodayIconImage",5,rect(x+25,y+23,20,20))
              :item("dayIcon",rect(x+25,y+23,20,20),i===0?"✓":symbol("present.svg",18),14,{background:i===0?"#ddd":"transparent",borderRadius:unit(12),color:"#fff"})}
            {item("daily",rect(x,y+49,70,16),daily(i===3),12,{color:caption,opacity:i?1:.42,fontWeight:600})}
          </Fragment>;
        })}
      </Fragment>)}
      {item("buttonFixBgColor",rect(0,1170,390,150),null,12,{background:color("buttonFixBgColor")})}
      {item("more",rect(117,1180,156,24),br?"Ver mais ﹀":"もっと見る ﹀",14,{color:"#504237"})}
      {buttons(true)}
      {item("homeIndicator",rect(125,1307,140,5),null,10,{borderRadius:unit(6),background:"white"})}
      {marker&&<span key={focus || highlight} data-location-pulse aria-hidden data-image-location={focus||undefined} data-color-location={highlight||undefined}
        className={css.mark} style={at(marker)}/>}
    </div>
  </div>;
}

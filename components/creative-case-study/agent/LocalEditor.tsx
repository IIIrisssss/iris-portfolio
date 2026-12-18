import {useRef,useState} from "react";
import type {KeyboardEvent,PointerEvent} from "react";
import Image from "next/image";
import {assetUrl} from "../TurntableWorkbenchAssets";
import {asPng,modes,profiles,readImage,saveFile,type Mode,type Patch,type Project} from "./catalog";
import {boxAround,clamp,H,hit,parseEffect,planChat,rectPath,regions,simulate,W,type Change,type Rect,type Region} from "./retouch";
import {Icon} from "./Icon";
import s from "./studio.module.css";
import e from "./editor.module.css";

const methods=Object.keys(modes) as Mode[];
const hints={
  box:"拖动框选范围，或拖动四角调整大小。",
  object:"直接点画面上的对象，可同时选中多个。",
  chat:"描述想修改的对象，或点击画面添加定位点。",
};
const example:Record<Project,string>={
  "jp-wheel":"把外套换成靛蓝色，礼盒换成薄荷绿",
  "jp-scan":"把下载按钮改为深紫色，金币改成浅粉色",
  br:"宝箱改成翠绿色，南瓜灯换成紫色",
};
type Drag={x:number;y:number;type:string;rect:Rect};
const namedBox=(bounds:Rect):Region=>({name:"框选区域",bounds});
const startBox:Record<Project,Rect>={"jp-wheel":[606,478,177,152],"jp-scan":[1066,616,346,98],br:[904,357,160,137]};
function identify(list:Region[],x:number,y:number){
  const object=hit(list,x,y);
  return object??{name:"定位点附近",bounds:boxAround(x,y)};
}
type Props={
  project:Project; mode:Mode;setMode:(mode:Mode)=>void;current?:Patch; change:(patch?:Patch)=>void;
  sync:(patch:Patch)=>Promise<void>; available:boolean;onTools:()=>void;
};
export function LocalEditor({project,mode,setMode,current,change,sync,available,onTools}:Props){
  const items=regions[project];
  const origin=assetUrl(profiles[project].art!);
  const src=current?.url??origin;
  const [rect,setRect]=useState<Rect>(startBox[project]);
  const [choices,setChoices]=useState([0]);
  const [hover,setHover]=useState<number>();
  const [pin,setPin]=useState<Region>();
  const [text,setText]=useState<Record<Mode,string>>({
    box:"把选区改成靛蓝色，保留原有明暗",object:items[0].sample!,chat:example[project],
  });
  const [strength,setStrength]=useState(100);
  const [trial,setTrial]=useState<Patch>();
  const [undo,setUndo]=useState<(Patch|undefined)[]>([]);
  const [redo,setRedo]=useState<Patch[]>([]);
  const [busy,setBusy]=useState(false);
  const [note,setNote]=useState("");
  const [error,setError]=useState("");
  const [compare,setCompare]=useState(30);
  const [original,setOriginal]=useState(false);
  const [favorite,setFavorite]=useState<Mode>();
  const drag=useRef<Drag|null>(null);
  const prompt=text[mode];
  const op=parseEffect(prompt);
  const selected=mode==="box"?[namedBox(rect)]:choices.map(i=>items[i]);
  const changes:Change[]=mode==="chat"?planChat(prompt,items,pin):op?selected.map(region=>({region,prompt,effect:op})):[];
  const targets=mode==="chat" ? changes.map(c=>c.region) : selected;
  const preview=!!trial;
  const locked=busy||preview;
  const [x,y,w,h]=rect;
  function clear(){
    setNote("");setError("");setOriginal(false);
  }
  function promptTo(value:string){
    clear();
    setText(old=>({...old,[mode]:value}));
  }
  function switchTo(value:Mode){
    if(locked||value===mode)return;
    clear();setHover(undefined);setMode(value);
  }
  function choose(i:number){
    clear();
    const next=choices.includes(i)?choices.filter(v=>v!==i):[...choices,i];
    setChoices(next);
    if(next.length===1)promptTo(items[next[0]].sample!);
    if(next.length>1)promptTo("把这些对象改为薄荷绿，保留原有明暗");
  }
  function point(event:PointerEvent<SVGSVGElement>){
    const r=event.currentTarget.getBoundingClientRect();
    return [Math.round(clamp((event.clientX-r.left)/r.width,0,1)*W),Math.round(clamp((event.clientY-r.top)/r.height,0,1)*H)];
  }
  function down(event:PointerEvent<SVGSVGElement>){
    if(locked||event.button!==0)return;
    event.preventDefault();clear();
    const [u,v]=point(event);
    if(mode==="object"){
      const found=hit(items,u,v);
      if(found)choose(items.indexOf(found));
      else setNote("这里没有预设对象。可以切换到框选修改。");
    }else if(mode==="chat"){
      const found=identify(items,u,v);
      setPin(found);promptTo("把这里改成薄荷绿");setNote("已定位到"+found.name+"，可以修改指令。");
    }else{
      event.currentTarget.setPointerCapture(event.pointerId);
      drag.current={x:u,y:v,type:(event.target as Element).getAttribute("data-drag")??"new",rect};
    }
  }
  function move(event:PointerEvent<SVGSVGElement>){
    if(locked)return;
    const [u,v]=point(event);
    if(mode==="object"){
      const found=hit(items,u,v);
      setHover(found?items.indexOf(found):undefined);
    }
    const start=drag.current;
    if(!start || mode!=="box")return;
    const [a,b,c,d]=start.rect;
    if(start.type==="move"){
      setRect([clamp(a+u-start.x,0,W-c),clamp(b+v-start.y,0,H-d),c,d]);return;
    }
    const ax=start.type==="new"?start.x:start.type.includes("w")?a+c:a;
    const ay=start.type==="new"?start.y:start.type.includes("n")?b+d:b;
    const width=Math.max(14,Math.abs(u-ax)), height=Math.max(14,Math.abs(v-ay));
    setRect([Math.min(Math.min(ax,u),W-width),Math.min(Math.min(ay,v),H-height),width,height]);
  }
  function up(event:PointerEvent<SVGSVGElement>){
    const start=drag.current;
    if(start?.type==="new"){
      const [u,v]=point(event);
      if(Math.abs(start.x-u)+Math.abs(start.y-v)<8)setRect(boxAround(u,v));
    }
    drag.current=null;
  }
  function adjust(event:KeyboardEvent<SVGSVGElement>){
    if(mode!=="box"||!event.key.startsWith("Arrow"))return;
    event.preventDefault();
    const dx=event.key==="ArrowRight"?8:event.key==="ArrowLeft"?-8:0,dy=event.key==="ArrowDown"?8:event.key==="ArrowUp"?-8:0;
    if(event.shiftKey)setRect([x,y,clamp(w+dx,14,W-x),clamp(h+dy,14,H-y)]);
    else setRect([clamp(x+dx,0,W-w),clamp(y+dy,0,H-h),w,h]);
  }
  async function run(){
    if(locked)return;
    clear();
    if(!changes.length){
      setError(mode==="object"&&!choices.length?"请先选择要修改的对象。":"暂时不能识别这条指令。试试“改成紫色”“提亮”或“降低饱和度”，也可以点击下方示例。");return;
    }
    setBusy(true);
    try{
      const result=await simulate(src,changes,strength);
      setTrial(result);setCompare(30);
    }catch(err){
      setError(err instanceof Error && err.message.startsWith("选区")?err.message:"没有读到案例图，请重试。");
    }finally{setBusy(false);}
  }
  function accept(){
    if(!trial)return;
    setUndo(prev=>[...prev.slice(-7),current]);
    setRedo([]);
    change({url:trial.url,steps:[...current?.steps??[],...trial.steps]});
    setTrial(undefined);clear();setNote("本轮已采用。可继续调整，或同步到副本的设计审核。");
  }
  function back(){
    if(!undo.length||!current||locked)return;
    setRedo(prev=>[...prev,current]);change(undo.at(-1));setUndo(undo.slice(0,-1));clear();setNote("已撤销上一次修改。");
  }
  function forward(){
    if(!redo.length||locked)return;
    setUndo(prev=>[...prev,current]);change(redo.at(-1));setRedo(redo.slice(0,-1));clear();setNote("已恢复修改。");
  }
  async function transfer(){
    if(!current||locked)return;
    setBusy(true);
    try{await sync(current);setNote("分享图已同步到副本，原工作台未改变。");}
    catch{setError("同步失败，请重试。已采用的改动仍在本页。");}finally{setBusy(false);}
  }
  async function download(){
    try{
      const image=await readImage(src);
      const canvas=document.createElement("canvas");canvas.width=W;canvas.height=H;
      canvas.getContext("2d")!.drawImage(image,0,0,W,H);
      saveFile(await asPng(canvas),project+"-share.png");setNote("已发起下载，导出文件不含选区标记。");
    }catch{setError("图片未能导出，请重试。");}
  }
  const samples=mode==="chat"?[example[project],items[1].sample!,items[2].sample!]:["换成薄荷绿","换成紫色","局部提亮","降低饱和度"];
  return <div className={e.editor}>
    <article className={e.stage}>
      <header className={e.bar}>
        <div><h1>站外分享图</h1><span>{profiles[project].short} · 1440 × 760</span></div>
        <div className={e.controls}>
          <button className={s.icon} disabled={!undo.length||locked} onClick={back} title="撤销" aria-label="撤销"><Icon name="undo"/></button>
          <button className={s.icon} disabled={!redo.length||locked} onClick={forward} title="重做" aria-label="重做"><Icon name="redo"/></button>
          <button className={s.button} onClick={download} disabled={locked}><Icon name="down"/>下载 PNG</button>
        </div>
      </header>
      <div className={e.paper}>
        <div className={e.methods} role="group" aria-label="局部修改方案">
          {methods.map((key,i)=><button key={key} aria-pressed={mode===key} disabled={locked} onClick={()=>switchTo(key)}>
            <Icon name={key}/><b>{String.fromCharCode(65+i)}</b>{modes[key]}{favorite===key?" ★":""}
          </button>)}
        </div>
        <div className={e.center}>
          <div className={e.picture}>
            <Image src={original?origin:src} alt="待编辑的站外分享图" unoptimized width={W} height={H} priority draggable={false}/>
            {trial ? <>
              <Image src={trial.url} alt="局部修改效果" width={W} height={H} unoptimized draggable={false}
                style={{clipPath:"inset(0 0 0 "+compare+"%)"}}/>
              <span className={e.divider} style={{left:compare+"%"}}><b>↔</b></span>
              <input aria-label="前后对比位置" className={e.slider} type="range" min="0" max="100" value={compare} onChange={ev=>setCompare(+ev.target.value)}/>
              {compare>17&&<span className={e.before}>修改前</span>}{compare<83&&<span className={e.after}>修改后</span>}
            </> : !original && <svg className={e.overlay} viewBox={'0 0 '+W+' '+H} aria-label="选区画布" data-mode={mode}
              onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerLeave={()=>setHover(undefined)} onPointerCancel={()=>drag.current=null}
              tabIndex={mode==="box"?0:undefined} onKeyDown={adjust}>
              {mode==="box" && <>
                <rect x={x} y={y} width={w} height={h} data-drag="move" className={e.box}/>
                {["nw","ne","sw","se"].map(corner=><rect key={corner} x={(corner.includes("w")?x:x+w)-8} y={(corner.includes("n")?y:y+h)-8}
                  rx="4" width="16" height="16" fill="white" stroke="#6346ed" strokeWidth="3" data-drag={corner} style={{cursor:corner+"-resize"}}/>)}
              </>}
              {mode==="object" && items.map((item,i)=><g key={item.name}>
                <path d={item.path??rectPath(item.bounds)} className={e.contour} data-chosen={choices.includes(i)} data-hover={hover===i}/>
                <circle cx={item.bounds[0]+item.bounds[2]/2} cy={item.bounds[1]+item.bounds[3]/2} r={12} fill={choices.includes(i)?"#6c4cfa":"#fff"} stroke={choices.includes(i)?"#fff":"#6c4cfa"} strokeWidth={4}/>
              </g>)}
              {mode==="chat" && targets.map((r,i)=><g key={i}>
                <path d={r.path??rectPath(r.bounds)} className={e.contour} data-chosen="true"/>
                <circle cx={Math.max(26,r.bounds[0])} cy={Math.max(26,r.bounds[1])} r="23" fill="#6446ea" stroke="#fff" strokeWidth="3"/>
                <text x={Math.max(26,r.bounds[0])} y={Math.max(26,r.bounds[1])+9} fontWeight="700" fontSize="26" textAnchor="middle" fill="white">{i+1}</text>
              </g>)}
            </svg>}
          </div>
        </div>
        <div className={e.caption}>
          {preview?<><Icon name="compare"/> 拖动分隔线对比 <button className={s.link} onClick={()=>setCompare(compare===0?50:0)}>{compare===0?"返回对比":"看完整效果"}</button></>:
            <>{current && <button className={s.button} aria-pressed={original} onClick={()=>setOriginal(!original)}><Icon name="eye"/>{original?"返回编辑":"看原图"}</button>}
              <span>{original?"原始案例，尚未修改":hints[mode]}</span>
              {mode==="box"&&!original&&<button className={s.link} onClick={()=>{clear();setRect(startBox[project]);}}>重置选区</button>}</>}
        </div>
      </div>
      <footer className={e.foot}>
        <div><Icon name="layers"/>{current?"本轮已采用 "+current.steps.length+" 处改动":"原始案例"}<span> · 刷新后恢复</span></div>
        <button className={s.button} disabled={locked} onClick={()=>setFavorite(favorite===mode?undefined:mode)}>{favorite===mode?"★ 已选为偏好":"☆ 偏好此方案"}</button>
      </footer>
    </article>
    <aside className={e.inspector}>
      <header><i className={s.spark}><Icon name="star" size={19}/></i><h2>改图助手</h2><span className={s.tag}>方案 {String.fromCharCode(65+methods.indexOf(mode))}</span></header>
      <div className={e.details}>
        {trial?<div className={e.result}>
          <div className={e.check}><Icon name="ok"/>局部预览已生成</div>
          <h3>核对修改范围</h3>
          {trial.steps.map((change,i)=><div className={e.change} key={i}><b>{change.target}</b><span>{change.operation}</span><small>{change.instruction}</small></div>)}
          <p>采用后仍可撤销。要换方案，可先采用或返回调整。</p>
          <button className={s.button} onClick={()=>setCompare(100)}>仅看修改前</button>
          <button className={s.button} onClick={()=>setCompare(0)}>仅看修改后</button>
        </div>:<>
          <h3>{mode==="box"?"选定一块区域":mode==="object"?"选择要修改的对象":"把改动说给我听"}</h3>
          {mode==="box"?<div className={e.scope}><Icon name="box"/><span>当前选区</span><code>{w} × {h} px</code></div>
            :mode==="object"?<div className={e.objects}>{items.map((item,i)=><button key={i} aria-pressed={choices.includes(i)} onClick={()=>choose(i)}
              onPointerEnter={()=>setHover(i)} onPointerLeave={()=>setHover(undefined)}>{choices.includes(i)&&<Icon name="ok" size={14}/>}{item.name}</button>)}</div>
            :<><p>用逗号分开多处修改，画面会标出对应位置。也可以点击画面，指定「这里」。</p>
            {pin && <button className={s.button} onClick={()=>{setPin(undefined);promptTo(example[project]);}}>清除定位点 <Icon name="close"/></button>}</>}
          <div className={e.field}>
            <label htmlFor={"edit-"+project}>修改指令</label>
            <textarea id={"edit-"+project} value={prompt} maxLength={260} disabled={busy} onChange={ev=>promptTo(ev.target.value)}
              onKeyDown={ev=>{if((ev.ctrlKey||ev.metaKey)&&ev.key==="Enter")void run();}} placeholder="例如，把选区换成蓝色"/>
          </div>
          <div className={e.samples}>{samples.map(sample=><button key={sample} onClick={()=>{if(mode==="chat")setPin(undefined);promptTo(sample);}}>{sample}</button>)}</div>
          <label className={e.amount}>调整强度 <output>{strength}%</output><input type="range" aria-label="调整强度" min="10" max="100" step="5" value={strength} onChange={ev=>setStrength(+ev.target.value)}/></label>
          {changes.length>0 && <div className={e.plan}><strong>将执行</strong>{changes.map(({region,effect},i)=><div key={i}>{mode==="chat"?i+1+". ":""}{region.name} <span>→ {effect.name}</span></div>)}</div>}
          {mode==="object"&&!choices.length && <p>至少选择一个对象。</p>}
          <p className={e.fine}>本地模拟支持换色、提亮、压暗、去色和增强对比。只执行上方列出的操作。</p>
        </>}
      </div>
      <div className={e.actions}>
        {note&&<p role="status" className={e.message}>{note}</p>}
        {error&&<p role="alert" className={e.error}>{error}</p>}
        {preview?<><button className={s.button} onClick={()=>{setTrial(undefined);clear();}}>返回调整</button><button className={s.primary} onClick={accept}><Icon name="ok"/>采用修改</button></>:
          <><button className={s.primary} onClick={run} disabled={busy||!prompt.trim()||!selected.length&&mode==="object"||original}><Icon name="star"/>{busy?"正在处理…":"预览修改"}</button>
          {current&&<div className={e.next}><button className={s.button} onClick={onTools}>智能检查</button><button className={s.button} disabled={!available||busy} onClick={transfer}>同步至设计审核 <Icon name="right"/></button></div>}</>}
      </div>
    </aside>
  </div>;
}

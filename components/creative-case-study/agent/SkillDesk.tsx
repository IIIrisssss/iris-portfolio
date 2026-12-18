import {useState} from "react";
import Image from "next/image";
import type {PaletteChanges,ReviewPackage} from "../TurntableReviewData";
import type {MotionDraft} from "../TurntableMotion";
import type {SceneEdit} from "../TurntableSceneEdit";
import {assetUrl,type Asset} from "../TurntableWorkbenchAssets";
import {asPng,profiles,readImage,saveFile,updateQuery,type Project,type Patch} from "./catalog";
import {backgroundKey,textKey,contrast,cropBox,deepen,hex,positions,scanAssets,type ScanResult} from "./analysis";
import {Icon,type Glyph} from "./Icon";
import s from "./studio.module.css";
import c from "./tools.module.css";

const skills:{id:string;icon:Glyph;title:string;description:string}[]=[
  {id:"safe", icon:"safe", title:"玩法安全区",description:"移动活动标签，预判遮挡并为关键操作区让位。"},
  {id:"copy", icon:"text", title:"多语言排版",description:"按按钮实际宽度测量文字，试用更短的本地表达。"},
  {id:"contrast", icon:"palette", title:"按钮对比度",description:"读取当前案例的按钮色值，检查文字和底色是否容易区分。"},
  {id:"crop", icon:"crop",title:"多尺寸构图",description:"以角色和奖励为中心，预览常用投放尺寸并导出裁切图。"},
  {id:"audit",icon:"list",title:"素材巡检",description:"逐项读取案例图片，检查缺失、尺寸差异及缺少动效的场景。"},
  {id:"handoff",icon:"code",title:"研发交付清单",description:"将素材字段、选区坐标与配置建议整理成可复用的 JSON。"}
];
const labels=[
  ["日语","今すぐ友達を招待してルーレットを回す","今すぐ回す","友達を招待してコードをスキャンしよう","スキャンする"],
  ["葡萄牙语","Gire agora e descubra sua recompensa","Girar agora","Escaneie o código para ajudar seu amigo","Escanear"],
  ["韩语","지금 룰렛을 돌려 보상을 확인하세요","룰렛 돌리기","친구의 코드를 스캔하고 응원하기","스캔하기"],
  ["英语","Spin the wheel to see your rewards","Spin now","Scan your friend's code to help them","Scan code"]
];
const sizes=[{name:"社交方图",w:1080,h:1080},{name:"竖版海报",w:1080,h:1350},{name:"横版横幅",w:1200,h:628}];
function measure(text:string){
  if(typeof document==="undefined")return 0;
  const ctx=document.createElement("canvas").getContext("2d")!;
  ctx.font="600 16px -apple-system,BlinkMacSystemFont,Arial,sans-serif";
  return Math.ceil(ctx.measureText(text).width);
}
type Props={project:Project;data:ReviewPackage;patch?:Patch;start:string;palette:PaletteChanges;changeColor:(key:string,value?:PaletteChanges[string])=>void;
  inspect:(scene:string)=>void;saved:Record<string,SceneEdit>;openEdit:()=>void;approved:MotionDraft;share?:Asset};
export function SkillDesk({project,data,patch,start,palette,changeColor,inspect,saved,openEdit,approved,share}:Props){
  const [tab,setTab]=useState(Math.max(0,skills.findIndex(x=>x.id===start)));
  const [done,setDone]=useState<number[]>([]);
  const scan=project==="jp-scan", zones=positions[project];
  const [x,setX]=useState(scan?73:62),[y,setY]=useState(scan?36:43);
  const [language,setLanguage]=useState(project==="br"?1:0);
  const [width,setWidth]=useState(156);
  const [phrases,setPhrases]=useState(labels.map(row=>row[scan?3:1]));
  const [size,setSize]=useState(0),[focus,setFocus]=useState(50);
  const [results,setResults]=useState<ScanResult>();
  const [loading,setLoading]=useState(false);
  const [status,setStatus]=useState("");
  const originalBg=hex(palette[backgroundKey]?.value??data.colors.find(item=>item.key===backgroundKey)?.value);
  const ink=hex(palette[textKey]?.value??data.colors.find(item=>item.key===textKey)?.value);
  const [draftBg,setBg]=useState<string>();
  const bg=draftBg??originalBg;
  const ratio=contrast(bg,ink);
  const asset=patch?.url??share?.src??assetUrl(profiles[project].art!);
  const skill=skills[tab];
  const overlap=x+25>zones.left && x<zones.left+zones.width && y+13>zones.top && y<zones.top+zones.height;
  const copy=phrases[language];
  const need=measure(copy)+32;
  const format=sizes[size],crop=cropBox(format.w/format.h,focus);
  const allScenes=data.groups.flatMap(g=>g.scenes);
  const configs=allScenes.flatMap(scene=>scene.images.map(img=>({sceneId:scene.id,field:img.key||null,assetId:img.id,
    dimensions:img.size,replaced:!!saved[scene.preview.id]?.sources?.[img.id]?.replacement})));
  const handoff={scope:"local-mock",market:profiles[project].country,gameplay:profiles[project].gameplay,
    share:{field:scan?"ogImage":"ShareImage",asset:share?.id,dimensions:[1440,760],edits:patch?.steps??[],synced:!!patch&&share?.src===patch.url},
    configuredColors:palette, recommendations:{
      safeZone:done.includes(0)?{label:[x,y,25,13],units:"%",overlap,protected:zones.guard}:null,
      button:done.includes(1)?{locale:labels[language][0],copy,width,needed:need}:null,
      crop:done.includes(3)?{sourceRect:crop,output:format}:null},
    motion:allScenes.filter(item=>item.motion).map(item=>({scene:item.id,name:item.motion?.title,ready:!item.motion?.unavailable,approved:!!approved[item.id]?.approved})),
    scan:results??null,assets:configs};
  const json=JSON.stringify(handoff,null,2);
  function report(i:number,message:string){setStatus(message);setDone(prev=>prev.includes(i)?prev:[...prev,i]);}
  function jump(i:number){setTab(i);setStatus("");updateQuery({tool:skills[i].id});}
  function revise(value:string){setPhrases(prev=>prev.map((text,i)=>i===language?value:text));setStatus("");}
  async function exportCrop(){
    setLoading(true);
    try{
      const pic=await readImage(asset), canvas=document.createElement("canvas");
      canvas.width=format.w;canvas.height=format.h;
      const factorX=pic.naturalWidth/1440,factorY=pic.naturalHeight/760;
      canvas.getContext("2d")!.drawImage(pic,crop.x*factorX,crop.y*factorY,crop.width*factorX,crop.height*factorY,0,0,format.w,format.h);
      saveFile(await asPng(canvas),project+"-"+format.w+"x"+format.h+".png");report(3,"已发起 PNG 下载，裁切参数已记入交付清单。");
    }catch{setStatus("导出失败，请重试。");}finally{setLoading(false);}
  }
  async function check(){
    setLoading(true);setStatus("");
    try{
      const checked=await scanAssets(data,saved);setResults(checked);report(4,"检查完成。修改素材后，请重新巡检。");
    }catch{setStatus("部分文件读取失败，请重试。");}finally{setLoading(false);}
  }
  return <section className={c.layout}>
    <aside className={c.menu}><h1>智能工具 <small>6</small></h1>
      {skills.map((v,i)=><button key={v.id} aria-pressed={i===tab} onClick={()=>jump(i)} disabled={loading&&tab!==i}>
        <Icon name={v.icon}/>{v.title}{done.includes(i)&&<Icon name="ok" size={15}/>}</button>)}
      <p>{profiles[project].label}<br/>{profiles[project].short}</p>
      <button className={s.link} onClick={openEdit}>返回局部改图 <Icon name="right" size={14}/></button>
    </aside>
    <div className={c.content} key={tab}><div className={c.card}>
      <header className={c.heading}><span className={s.spark}><Icon name={skill.icon} size={21}/></span>
        <div><small>助手 {String(tab+1).padStart(2,"0")} / 06</small><h2>{skill.title}</h2></div></header>
      <p>{skill.description}</p>
      {tab===0&&<>
        <div className={c.guard}>
          <Image alt="活动标签安全区示意" src={asset} width={1440} height={760} unoptimized/>
          <div style={{left:zones.left+"%",top:zones.top+"%",width:zones.width+"%",height:zones.height+"%"}} data-overlap={overlap}/>
          <strong style={{left:x+"%",top:y+"%"}}>{scan?"友達を招待":project==="br"?"Gire e ganhe":"新春キャンペーン"}</strong>
        </div>
        <div className={c.result} data-bad={overlap}>{overlap?"标签遮挡了"+zones.guard:"标签已避开"+zones.guard} · 预设保护区示意</div>
        <div className={c.row}><label>横向 {x}%<input type="range" aria-label="标签横向位置" max={75} value={x} onChange={ev=>{setX(+ev.target.value);setStatus("");}}/></label>
        <label>纵向 {y}%<input type="range" aria-label="标签纵向位置" max={87} value={y} onChange={ev=>{setY(+ev.target.value);setStatus("");}}/></label></div>
        <button className={s.primary} onClick={()=>{setX(zones.correct[0]);setY(zones.correct[1]);report(0,"建议位置已加入交付清单，未覆盖原图。");}}>自动避让 <Icon name="wand"/></button>
      </>}
      {tab===1&&<>
        <div className={c.row}>{labels.map((item,i)=><button key={item[0]} className={s.button} aria-pressed={i===language} onClick={()=>{setLanguage(i);setStatus("");}}>{item[0]}</button>)}</div>
        <label className={c.field}>按钮文案<input value={copy} maxLength={150} onChange={ev=>revise(ev.target.value)}/></label>
        <div className={c.test}><div className={c.mockButton} style={{width,background:bg,color:ink}}>{copy}</div></div>
        <label className={c.field}>按钮宽度 {width} px<input type="range" min={112} max={280} value={width} onChange={ev=>{setWidth(+ev.target.value);setStatus("");}}/></label>
        <div className={c.result} data-bad={need>width||!copy.trim()}>{copy.trim()?("约需 "+need+" px · "+(need>width?"超出 "+(need-width)+" px":"可以完整显示")):"请输入按钮文案"}</div>
        <div className={c.row}>
          <button className={s.primary} onClick={()=>{revise(labels[language][scan?4:2]);report(1,"已选用玩法短文案，交付清单会保留当前语言的建议。");}}>套用推荐短句</button>
          <button className={s.button} disabled={!copy.trim()||need>width} onClick={()=>report(1,"已加入交付清单。")}>记录当前文案</button>
        </div>
        <p>使用该玩法的示例短句。自定义文案只测量宽度，不会自动翻译。</p>
      </>}
      {tab===2&&<>
        <div className={c.test}><div className={c.mockButton} style={{background:bg,color:ink}}>{labels[language][scan?4:2]}</div></div>
        <div className={c.result} data-bad={ratio<4.5}>对比度 {ratio.toFixed(2)} ∶ 1　{ratio<4.5?"低于演示目标 4.5 ∶ 1":"文字与底色区分清楚"}</div>
        <label className={c.picker}><input aria-label="主按钮底色" type="color" value={bg} onChange={ev=>{setBg(ev.target.value);setStatus("");}}/><span>主按钮背景 · {bg}<code>{backgroundKey}</code></span></label>
        <div className={c.picker}><i style={{background:ink}}/><span>主按钮文字 · {ink}<code>{textKey}</code></span></div>
        <div className={c.row}>
          <button className={s.button} onClick={()=>{setBg("#f9ce85");setStatus("");}}>模拟浅色底</button>
          <button className={s.button} disabled={ratio>=4.5} onClick={()=>{setBg(deepen(bg,ink));setStatus("已调整预览。确认后可写入副本。");}}>修正对比度</button>
          <button className={s.primary} disabled={ratio<4.5||bg===originalBg} onClick={()=>{changeColor(backgroundKey,{value:bg,opacity:100});setBg(undefined);report(2,"已写入副本的沉浸式触点颜色字段。归档截图保持原样。");}}>应用到副本</button>
          {draftBg&&<button className={s.link} onClick={()=>{setBg(undefined);setStatus("");}}>取消试色</button>}
        </div>
      </>}
      {tab===3&&<>
        <div className={c.row}>{sizes.map((item,i)=><button key={i} className={s.button} aria-pressed={i===size} onClick={()=>{setSize(i);setStatus("");}}>{item.name} · {item.w} × {item.h}</button>)}</div>
        <div className={c.crops}>{[50,focus].map((pos,i)=>{
          const box=cropBox(format.w/format.h,pos);
          return <figure key={i}><div style={{aspectRatio:format.w+"/"+format.h}}>
            <Image src={asset} width={1440} height={760} unoptimized alt={i?"调整后":"居中裁切"}
              style={{position:"absolute",width:(1440/box.width*100)+"%",height:(760/box.height*100)+"%",left:(-box.x/box.width*100)+"%",top:(-box.y/box.height*100)+"%",maxWidth:"none"}}/>
          </div><figcaption>{i?"焦点裁切":"居中裁切"}</figcaption></figure>;
        })}</div>
        <label className={c.field}>水平焦点 {focus}%<input type="range" aria-label="水平焦点" min="0" max="100" value={focus} onChange={ev=>{setFocus(+ev.target.value);setStatus("");}}/></label>
        <div className={c.row}>
          <button className={s.button} onClick={()=>{setFocus(zones.focus);report(3,"已按预设主体位置对齐。请检查裁切后的文字和标识。");}}>对齐{scan?"持码角色":"转盘"}</button>
          <button className={s.primary} disabled={loading} onClick={exportCrop}><Icon name="down"/>导出 PNG</button>
        </div>
        <p>本地按比例裁切，不补画边缘。已合成文案的图片可能需要重新排版。</p>
      </>}
      {tab===4&&<>
        <div className={c.row}><button className={s.primary} disabled={loading} onClick={check}>{loading?"正在核对素材…":results?"重新巡检":"开始巡检"}</button>
          <span>{allScenes.length} 个场景 · {configs.length} 个图片引用</span></div>
        {results&&<><div className={c.result} data-bad={!!results.issues.length}>已读取 {results.files} 个图片文件 · {results.issues.length} 项需核对</div>
        <ul className={c.list}>{results.issues.map((issue,i)=><li key={i}><div><strong>{issue.title}</strong><code>{issue.key}</code><p>{issue.reason}</p></div>
          <button className={s.button} onClick={()=>inspect(issue.scene)}>去审核 <Icon name="right"/></button></li>)}</ul></>}
        <p>检查范围为副本里的可编辑素材。离线包缺失的文件不代表线上生成失败。</p>
      </>}
      {tab===5&&<>
        <div className={c.result}>{configs.length} 个图片引用 · {patch?.steps.length??0} 处局部改动 · {Object.keys(palette).length} 项颜色修改</div>
        <p>只导出字段、修改记录和本轮参数，不含图片文件或视频。坐标基于 1440 × 760 的分享图，顺序为 x、y、宽、高。</p>
        <pre className={c.json}>{json}</pre>
        <div className={c.row}>
          <button className={s.primary} onClick={()=>{saveFile(new Blob([json],{type:"application/json"}),project+"-handoff.json");report(5,"已发起本地清单下载。");}}><Icon name="down"/>下载 JSON</button>
          <button className={s.button} onClick={async()=>{try{await navigator.clipboard.writeText(json);report(5,"清单已复制。");}catch{setStatus("请手动选中清单内容复制。");}}}><Icon name="copy"/>复制清单</button>
        </div>
      </>}
      <div role="status" className={c.status}>{status}</div>
      <footer className={c.footer}><span>仅本轮演示 · 刷新后重置</span><button className={s.link} disabled={loading} onClick={()=>jump((tab+1)%skills.length)}>{tab===5?"返回第一项":"下一项 · "+skills[tab+1].title}<Icon name="right"/></button></footer>
    </div></div>
  </section>;
}

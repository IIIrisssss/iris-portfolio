import {useState} from "react";
import {countries,type Country} from "../TurntableSchema";
import {marketFor,profiles,type Market} from "./catalog";
import {advise,stories,type Story} from "./advice";
import {Icon} from "./Icon";
import s from "./studio.module.css";
import t from "./theme.module.css";

function Motif({story}:{story:Story}){
  const [a,b,c,d]=story.palette;
  const night=story.image==="festival"||story.image==="winter";
  return <svg aria-hidden="true" viewBox="0 0 160 88" preserveAspectRatio="xMidYMid slice">
    <rect width="160" height="88" fill={night?a:d}/>
    {story.image==="beach"?<>
      <circle cx="98" cy="43" r="27" fill={c}/><path d="M0 55Q22 43 65 54T160 50V88H0Z" fill={b}/>
      <path d="M0 70Q20 60 87 73Q135 82 160 61V88H0Z" fill={a}/>
      <path d="M31 88Q55 57 39 25" stroke={a} fill="none" strokeWidth="5"/>
      <path fill={a} d="M39 28Q25 -6 2 19Q25 15 39 28Q52 -4 77 18Q54 15 39 28Q63 13 71 47Q55 29 39 28Q22 13 9 48Q30 29 39 28Z"/>
    </>:story.image==="festival"?<>
      {[34,88,138].map((x,i)=><g key={x} transform={"translate("+x+" "+(i===1?37:59)+")"}>
        {Array.from({length:16},(_,n)=><path key={n} d="M0 6v9m0 6v6" strokeLinecap="round" transform={"rotate("+n*22.5+")"} stroke={n%2===1?c:i===1?d:b} strokeWidth="2.6"/>)}
      </g>)}
      <path d="M0 76Q40 67 80 78T160 74V88H0Z" fill={b}/>
    </>:story.image==="spring"?<>
      <path d="M0 70Q34 40 79 66T160 38V88H0Z" fill={a}/>
      <path d="M0 12Q49 32 90 12M38 22L84 57" fill="none" stroke={a} strokeWidth="4"/>
      {[[25,17],[53,35],[88,19],[125,52],[68,61]].map(([x,y],i)=><g key={i} transform={"translate("+x+" "+y+")"}>{[0,72,144,216,288].map(r=><ellipse key={r} cy="10" rx="8" ry="12" transform={"rotate("+r+")"} fill={i%2?b:c}/>)}<circle r="5" fill={d}/></g>)}
    </>:<>
      <circle cx="95" cy="40" r="30" fill={story.image==="moon"?b:c}/>
      <path d="M0 53L43 37L89 70L147 30L160 35V88H0Z" fill={night?b:c}/>
      <path d="M0 67L40 49L86 73L135 53L160 59V88H0Z" fill={night?d:a}/>
      <path d="M22 34h45M43 25h46M125 45h23" stroke={night?d:a} strokeWidth="4" strokeLinecap="round"/>
    </>}
  </svg>;
}

export function ThemeAdvisor({market,subject,onAdopt,started}:{
  market:Market;subject:string;onAdopt:(value:string,market:Market,brief:string)=>void;started:Partial<Record<Market,boolean>>;
}){
  const [current,setCurrent]=useState(market);
  const {country,gameplay,label}=profiles[current];
  const initial=subject||stories[country][0].title;
  const [query,setQuery]=useState(initial);
  const [manual,setManual]=useState(!!subject);
  const [status,setStatus]=useState("");
  const [custom,setCustom]=useState<string>();
  const result=advise(current,query.trim());
  const prompt=custom??result.prompt;
  function choose(text:string,typed=false){
    setQuery(text);setManual(typed);setStatus("");setCustom(undefined);
  }
  function switchMarket(m:Market){
    setCurrent(m);choose(manual?query:stories[profiles[m].country][0].title,manual);
  }
  async function copy(){
    try{await navigator.clipboard.writeText(prompt);setStatus("已复制视觉简报");}
    catch{setStatus("请在上方文本框内全选并复制。");}
  }
  return <section className={t.layout}>
    <div className={t.container}>
      <div className={t.title}><span className={s.spark}><Icon name="globe" size={20}/></span><h1>主题顾问</h1><small>本地规则示例</small></div>
      <div className={t.columns}>
        <article className={t.column}>
          <h2>这次为哪里设计？</h2>
          <div className={t.options} role="group" aria-label="主题国家">
            {(Object.keys(countries) as Country[]).map(code=><button key={code} aria-pressed={code===country} onClick={()=>switchMarket(marketFor(code,gameplay))}>{countries[code]}<small>{code}</small></button>)}
          </div>
          <label className={t.game}>活动玩法{country==="JP"?<select aria-label="顾问玩法" value={gameplay} onChange={ev=>switchMarket(marketFor(country,ev.target.value))}>
            <option value="turn_table">转盘</option><option value="scan_code_support">扫码助力</option></select>:<span>转盘</span>}</label>
          <label className={t.input}>活动主题<input aria-label="想做的活动主题" placeholder="输入主题，右侧实时给出建议" maxLength={100} value={query} onChange={ev=>choose(ev.target.value,true)}/></label>
          {country==="BR"&&<button className={s.link} onClick={()=>choose("圣诞节，厚厚的雪景和雪人",true)}>试试有冲突的主题 · 雪景圣诞 <Icon name="right" size={15}/></button>}
          <h3>{countries[country]}主题推荐</h3>
          <div className={t.stories}>
            {stories[country].map(item=><button key={item.title} aria-pressed={!result.generic&&result.story.title===item.title}
              onClick={()=>choose(item.title)}><Motif story={item}/><strong>{item.title}</strong></button>)}
          </div>
          <p>点击推荐主题可替换输入。自己输入的主题会在切换国家时保留，方便比较。</p>
        </article>
        <article className={t.output}>
          {!query.trim()?<div className={s.loading}>输入主题或选择下方的推荐，查看本地化建议。</div>:<>
            <header><div><small>{label} · {result.generic?"通用构图建议":"视觉建议"}</small>
              <h2>{result.title}</h2></div><div className={t.palette} title="建议配色">{result.story.palette.map(c=><i title={c} style={{background:c}} key={c}/>)}</div></header>
            <p>{result.why}</p>
            {result.risk&&<div className={t.warning}><b>雪景与盛夏场景有冲突</b>如果想表现当地日常，可以把雪人换成沙雕，把飘雪换成灯串。明确设定为幻想场景时可以保留雪景。</div>}
            <div className={t.rows}>
              <div><b>可以呈现</b><span>{result.idea}</span></div>
              <div><b>尽量避免</b><span>{result.avoid}</span></div>
              <div><b>玩法适配</b><span>{result.layout}</span></div>
            </div>
            <label className={t.prompt}>视觉简报 <small>可编辑</small>
              <textarea rows={4} value={prompt} onChange={ev=>{setCustom(ev.target.value);setStatus("");}}/></label>
            {started[current] && <p>当前案例已在制作中。简报会附在副本中，保留已有进度。</p>}
            <div className={t.actions}>
              <button className={s.button} disabled={!prompt.trim()} onClick={copy}><Icon name="copy"/>复制简报</button>
              <button className={s.primary} disabled={!prompt.trim()} onClick={()=>onAdopt(result.title,current,prompt)}>{started[current]?"附到当前工作台":"带入换肤工作台"} <Icon name="right"/></button>
            </div>
            <small role="status">{status||"演示使用存档素材，不会按简报调用生图服务。"}</small>
          </>}
        </article>
      </div>
    </div>
  </section>;
}

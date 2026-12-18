"use client";

import { useState } from "react";
import { WorkflowCopy } from "./WorkflowCopy";
import { ThemeAdvisor } from "./ThemeAdvisor";
import { Icon } from "./Icon";
import { destinations,hasImages,marketFor,profiles,tabs,updateQuery,type Market,type Mode,type Tab } from "./catalog";
import { countries } from "../TurntableSchema";
import shell from "./studio.module.css";

type Props={tab:string;initialMode:string;country:string;gameplay:string;step:string;subject:string;tool:string};
export function Studio({tab,initialMode,country,gameplay,step,subject,tool}:Props) {
  const first=marketFor(country,gameplay);
  const [screen,setScreen]=useState<Tab>(destinations.find(d=>d===tab)??(step?"flow":"edit"));
  const [mode,setMode]=useState<Mode>(initialMode==="chat"||initialMode==="object"?initialMode:"box");
  const [active,setActive]=useState<Market>(first);
  const [visited,setVisited]=useState<Market[]>([first]);
  const [briefs,setBriefs]=useState<Partial<Record<Market,string>>>({[first]:subject});
  const [prompts,setPrompts]=useState<Partial<Record<Market,string>>>({});
  const [started,setStarted]=useState<Partial<Record<Market,boolean>>>({});
  const profile=profiles[active];

  function show(next:Tab,market=active,method=mode) {
    if (!visited.includes(market))setVisited(prev=>[...prev,market]);
    setActive(market);
    setScreen(next);
    setMode(method);
    const p=profiles[market];
    updateQuery({lab:next,mode:next==="edit"?method:"",country:p.country,gameplay:p.gameplay,step:"",theme:"",tool:""});
  }
  function enter(value:string,market:Market,description:string){
    setBriefs(prev=>({...prev,[market]:value}));
    setPrompts(prev=>({...prev,[market]:description}));
    show("flow",market);
  }
  return <main lang="zh-CN" className={shell.root} data-workbench-page="">
    <header className={shell.header}>
      <div className={shell.brand}><span/>智能换肤<span className={shell.badge}>Agent 体验版</span></div>
      <nav aria-label="体验模块">{destinations.map(dest=><button key={dest} aria-current={screen===dest?"page":undefined}
        onClick={()=>show(dest)}>{tabs[dest]}{dest==="tools" && <small>6</small>}</button>)}</nav>
      <div className={shell.session}>
        {screen==="flow"&&prompts[active]?<details key={active+prompts[active]} className={shell.attached}>
          <summary>视觉简报</summary><p>{prompts[active]}</p>
        </details>:<span className={shell.local} title="只使用本地案例和规则，没有连接在线模型">本地模拟</span>}
        {screen!=="theme" && <select aria-label="切换案例" value={active} onChange={e=>show(screen,e.target.value as Market)}>
          {(Object.keys(profiles) as Market[]).filter(m=>hasImages(m)||screen==="flow"||m===active).map(m=>
            <option key={m} value={m}>{profiles[m].label}{!hasImages(m)?" · 配置":""}</option>)}
        </select>}
      </div>
    </header>
    <div className={shell.page} hidden={screen!=="theme"}>
      <ThemeAdvisor key={active} market={active} subject={briefs[active]??""} onAdopt={enter} started={started}/>
    </div>
    {visited.map(m=>{
      const p=profiles[m];
      const initialStep=m===first && (step==="review"||step==="translation"||step==="preview"||step==="overview")?step:undefined;
      return <div key={m} className={shell.page} hidden={active!==m || screen==="theme"}>
        <WorkflowCopy initialStep={initialStep} market={m} screen={screen} method={mode} changeMethod={next=>show("edit",m,next)} go={next=>show(next,m)}
          theme={briefs[m]??""} setTheme={value=>{setBriefs(prev=>({...prev,[m]:value})); if(!value)setPrompts(prev=>({...prev,[m]:""}));}}
          country={p.country} gameplay={p.gameplay} tool={tool} brief={prompts[m]??""}
          onProgress={value=>setStarted(prev=>prev[m]===value?prev:{...prev,[m]:value})}
          setCountry={next=>show("flow",marketFor(next,p.gameplay))} setGameplay={choice=>show("flow",marketFor(p.country,choice))}/>
      </div>;
    })}
    {!hasImages(active)&&screen!=="flow"&&screen!=="theme"&&<div className={shell.noData}>
      <Icon name="layers" size={36}/><h2>{countries[profile.country]}可体验主题顾问和配置</h2>
      <p>选择已有完整素材的案例来体验{tabs[screen]}。</p>
      {(["jp-wheel","jp-scan","br"] as const).map(m=><button key={m} className={shell.button} onClick={()=>show(screen,m)}>{profiles[m].label}</button>)}
    </div>}
  </main>;
}

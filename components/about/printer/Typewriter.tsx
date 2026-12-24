"use client";
import { useEffect, useEffectEvent, useRef, useState, type CSSProperties } from "react";
import { aboutAssets } from "@/lib/aboutPage";
import { Face, Spark } from "./Marks";
import { makePressSound } from "./pressSound";
import "./prints.css";

const rows = ["QWERTYUIOP", "ASDFGHJKL", "ZXCVBNM"];
const full = 9;

function Card({zh,serial}: {zh:boolean; serial:number}) {
  return <span className="press-card stock">
    <span className="press-head"><Face/><span>IRIS’S PORTFOLIO</span><i/> ID&ensp;{String(serial).padStart(2,"0")}</span>
    <span className="press-id">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={aboutAssets.photo} alt={zh?"李妍":"Li Yan"} className="id-photo" draggable={false}/>
      <span className="press-type">
        <span>LI YAN</span>
        <span>{zh?"创意设计师":"Creative Designer"}</span>
        <span>{zh?"海外设计":"Global Design"}</span>
      </span>
    </span>
    <span className="press-foot" lang="en"><i/>Make a dent in the universe<span className="press-stamp" aria-hidden="true"/></span>
  </span>
}

function Heart(){
  return <svg viewBox="0 0 32 30"><path fill="currentColor" d="M16 29C6 21 0 16 0 9A8.5 8.5 0 0 1 16 5 8.5 8.5 0 0 1 32 9C32 16 26 21 16 29"/></svg>
}
function Star(){
  return <svg viewBox="0 0 32 32"><path fill="currentColor" d="m16 0 3 8 8-4-3 9 8 3-8 3 3 9-8-4-3 8-3-8-8 4 3-9-8-3 8-3-3-9 8 4Z"/></svg>
}
function Orbit(){
  return <svg viewBox="0 0 32 32"><ellipse cx="16" cy="16" rx="13" ry="10" fill="none" stroke="currentColor" strokeWidth="5" transform="rotate(-35 16 16)"/></svg>
}
function Plus(){
  return <svg viewBox="0 0 32 32"><path stroke="currentColor" strokeWidth="7" d="M0 16H32M16 0V32"/></svg>
}
const marks = [[Heart,Heart,Heart],[Spark,Star,Spark],[Plus,Face,Orbit]];
type Pop = {id:number; x:number; y:number; group:number};

function KeyPop({pop,remove}: {pop:Pop; remove:()=>void}) {
  return <span className="key-pop" data-group={pop.group} aria-hidden="true"
    style={{left:pop.x+"%",top:pop.y+"%"}}>
    {marks[pop.group].map((Shape,i)=><i key={i} onAnimationEnd={i===1 ? remove : undefined}><Shape/></i>)}
  </span>
}

export function Typewriter({zh,mini=false}:{zh:boolean; mini?:boolean}) {
  const [count,setCount]=useState(0);
  const [departing,setDeparting]=useState(false);
  const [pops,setPops]=useState<Pop[]>([]);
  const [muted,setMuted]=useState(false);
  const machine=useRef<HTMLDivElement>(null);
  const audio=useRef<ReturnType<typeof makePressSound>|null>(null);
  const step=mini ? full : count%(full+1);
  const serial=1+Math.floor(count/(full+1));
  const ready=step===full;

  useEffect(()=>()=>{audio.current?.close(); audio.current=null},[]);

  function strike(key:HTMLButtonElement) {
    const name=key.dataset.key!;
    const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
    setCount(n=>n+1);
    if (ready) setDeparting(!reduced);
    if (!muted && typeof AudioContext!=="undefined") {
      try {
        audio.current ??= makePressSound();
        audio.current.play(name,ready);
      } catch { /* Paper still works if a browser disallows audio. */ }
    }
    if (reduced) return;
    // Measure the actual projected cap, including the keyboard's perspective.
    const box=machine.current!.getBoundingClientRect();
    const cap=key.getBoundingClientRect();
    const pop={
      id:count, group:(name.charCodeAt(0)-65)%marks.length,
      x:(cap.left+cap.width/2-box.left)*100/box.width,
      y:(cap.top+cap.height*.25-box.top)*100/box.height,
    };
    setPops(prev=>[...prev.slice(-11),pop]);
    key.getAnimations().forEach(a=>a.cancel());
    key.animate([
      {translate:"0 0"},
      {translate:"0 14%",background:"#d9fb61",boxShadow:"0 .1em .2em #101027",offset:.26},
      {translate:"0 14%",background:"#d9fb61",boxShadow:"0 .1em .2em #101027",offset:.54},
      {translate:"0 0"}
    ],{duration:149,easing:"ease-out"});
  }

  const type=useEffectEvent((event:KeyboardEvent)=>{
    const node=machine.current;
    if (!node || event.defaultPrevented || event.isComposing || event.ctrlKey || event.metaKey || event.altKey) return;
    const target=event.target;
    if (target instanceof HTMLElement && (target.isContentEditable || target.closest("input,textarea,select,[role=textbox],dialog,[aria-modal=true]"))) return;
    const name=event.code.startsWith("Key") ? event.code.slice(3) : event.code;
    if (!/^(?:[A-Z]|Space|Enter)$/.test(name)) return;
    // Don't steal Enter or Space from a focused link or button.
    if (name.length>1 && target instanceof Element && target.closest("a,button,[role=button]")) {
      if (event.repeat && node.contains(target)) event.preventDefault();
      return;
    }
    const key=node.querySelector<HTMLButtonElement>('[data-key="'+name+'"]');
    if (!key) return;
    const rect=key.getBoundingClientRect();
    if (rect.top<0 || rect.bottom>innerHeight) return;
    event.preventDefault();
    if (!event.repeat) strike(key);
  });
  useEffect(()=>{
    if (mini) return;
    const handle=(e:KeyboardEvent)=>type(e);
    window.addEventListener("keydown",handle);
    return ()=>window.removeEventListener("keydown",handle);
  },[mini]);

  function cap(name:string,label=name,kind="",aria=label) {
    const style="press-key "+kind;
    if (mini) return <span className={style} key={name}>{label}</span>
    return <button type="button" key={name} data-key={name} className={style} aria-label={aria}
      onMouseDown={e=>e.preventDefault()} onClick={e=>strike(e.currentTarget)}>{label}</button>
  }

  const hint=ready ? (zh?"再按一下，换张名片":"One more tap for a new card") :
    (zh?"点按键帽或敲键盘，逐步出纸":"Tap the keys or type to feed the card");
  const sound=zh?"打字机音效":"Typewriter sound";
  return <>
    <div className="press-machine" ref={machine} role="group" aria-label={zh?"打字机名片":"Typewriter"}
      data-step={step} style={{"--feed":(full-step)*3.3+"cqw","--carriage":(13+step*7.5)+"%","--wheel":-count*1.8+"cqw"} as CSSProperties}>
      <span className="press-ground"/>
      <span className="press-rail"><i/><b/></span>
      <span className="press-lever"/>
      <span className="paper-window">
        {departing && <span key={serial-1} className="paper-leaf is-flying" aria-hidden="true"
          onAnimationEnd={()=>setDeparting(false)}><Card zh={zh} serial={serial-1}/></span>}
        <span key={serial} className={"paper-leaf"+(serial>1?" is-loading":"")}>
          <Card zh={zh} serial={serial}/>
        </span>
      </span>
      <span className="press-platen"><i/><b/><b/><span className="press-hammer"/></span>
      <span className="press-shell">
        <span className="press-grip"/><span className="press-grip"/>
        <span className="press-mast"><i/><b>IRIS</b><span>✳︎ {String(serial).padStart(2,"0")}</span></span>
        <span className="press-well">
          {rows.map((row,i)=><span key={row}>
            {i===2 && cap("Shift","⇧","press-mod","Shift")}
            {[...row].map(k=>cap(k))}
            {i===2 && cap("Enter","↵","press-enter",zh?"回车":"Enter")}
          </span>)}
          <span className="press-last">
            {cap("Star","✳︎","press-mod",zh?"星号":"Star")}
            {cap("Space"," ","press-space",zh?"空格":"Space")}
            {cap("Dots","•••","press-mod",zh?"省略号":"Dots")}
          </span>
        </span>
      </span>
      {pops.map(pop=><KeyPop key={pop.id} pop={pop} remove={()=>setPops(p=>p.filter(item=>item.id!==pop.id))}/>)}
    </div>
    {!mini && <span className="bio-hint type-hint">
      <span role="status">{hint}</span>
      <button type="button" className="press-sound" aria-pressed={!muted} aria-label={sound}
        title={sound} onMouseDown={e=>e.preventDefault()} onClick={()=>{
          if (!muted) {audio.current?.close(); audio.current=null}
          setMuted(!muted);
        }}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M3 9h4l5-4v14l-5-4H3z"/>
          {muted?<path d="M16 10l5 5m-5 0 5-5"/>:<path d="M15.8 8.7a5 5 0 0 1 0 6.6M18.7 5.8a9 9 0 0 1 0 12.4"/>}
        </svg>
      </button>
    </span>}
  </>
}

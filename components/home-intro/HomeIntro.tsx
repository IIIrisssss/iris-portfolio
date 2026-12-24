"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useLanguage } from "../LanguageProvider";
import { Cue } from "./Cue";
import { dragToCover } from "./dragToCover";

function Sequence({done}:{done:()=>void}){
  const root=useRef<HTMLDivElement>(null);
  const zh=useLanguage().locale==="zh";
  useEffect(()=>{
    const el=root.current!;
    const motion=matchMedia("(prefers-reduced-motion: reduce)");
    const behind=Array.from(document.querySelectorAll<HTMLElement>(".floema-nav-header,body > main,body > footer"));
    const states=behind.map(x=>x.inert);
    const anims:Animation[]=[];
    const key=(e:KeyboardEvent)=>{if(e.key==="Escape")done()};
    const start=performance.now();
    const timeout=window.setTimeout(done,4400);
    behind.forEach(x=>x.inert=true);
    el.focus({preventScroll:true});
    window.dispatchEvent(new Event("iris:opening"));
    document.addEventListener("keydown",key);
    const check=window.setInterval(()=>{
      const time=performance.now()-start;
      const stage=document.querySelector<HTMLElement>(".hero-cover-stage");
      if(!stage)return;
      const ready=stage.dataset.ready==="true";
      const pic=stage.querySelector<HTMLImageElement>("picture img");
      const min=670;
      if(motion.matches) {done();return}
      if(time<min||(!ready&&!(time>2130&&pic?.naturalWidth)))return;
      clearInterval(check);
      el.dataset.in="true";
      dragToCover(el.querySelector<HTMLElement>(".cue")!,stage,ready,0,anims);
      Promise.allSettled(anims.map(a=>a.finished)).then(()=>{if(el.isConnected)done()});
    },44);
    return ()=>{
      clearInterval(check);clearTimeout(timeout);
      anims.forEach(a=>a.cancel());
      document.removeEventListener("keydown",key);
      behind.forEach((x,i)=>x.inert=states[i]);
      window.dispatchEvent(new Event("iris:opening"));
    }
  },[done]);
  return <div className="intro-run" data-cue="f" data-pull={0} data-opening="signature" ref={root} role="dialog" aria-label={zh?"打开作品集":"Opening portfolio"} tabIndex={-1}>
    <Cue/>
    <button type="button" className="intro-skip" onClick={done}>{zh?"跳过":"Skip"}
      <svg viewBox="0 0 24 16" fill="none" stroke="currentColor" strokeWidth="1.5" width="17"><path d="M0 8h21M15 2l7 6-7 6"/></svg>
    </button>
  </div>
}


export function HomeIntro() {
  const [active, setActive] = useState(false);
  const close = useCallback(() => setActive(false), []);
  useEffect(() => {
    if (location.hash || scrollY > 40 || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    try {
      if (sessionStorage.getItem("iris:home-intro")) return;
      sessionStorage.setItem("iris:home-intro", "1");
    } catch { return; }
    const frame = requestAnimationFrame(() => setActive(true));
    return () => cancelAnimationFrame(frame);
  }, []);
  return active ? <Sequence done={close} /> : null;
}

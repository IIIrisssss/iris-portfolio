import { order } from "./Cue";

type Box = {x:number; y:number; w:number; h:number};
function read(el:Element):Box{
  const {x,y,width:w,height:h}=el.getBoundingClientRect();
  return {x:x+w/2,y:y+h/2,w,h};
}
const mix=(a:number,b:number,k:number)=>a+(b-a)*k;
const blend=(a:Box,b:Box,k:number):Box=>({
  x:mix(a.x,b.x,k), y:mix(a.y,b.y,k), w:mix(a.w,b.w,k), h:mix(a.h,b.h,k)
});
function ease(t:number,start:number,end:number){
  const f=Math.max(0,Math.min(1,(t-start)/(end-start)));
  return f*f*(3-2*f);
}
const move=(x:number,y:number,s=1,r=0)=>
  "translate3d("+x+"px,"+y+"px,0) rotate("+r+"deg) scale("+s+")";

// Horizontal cuts in the original 528 × 67 vector, including the narrow I.
const cuts=[0,57,125,195,265,319,388,441,458,528];
const steps=60;

// Sample a common gesture once. No layout reads, rerenders or RAF work as it plays.
// Each pose is registered to the live carousel, not a full-screen copy of the cover.
export function dragToCover(cue:HTMLElement,stage:HTMLElement,layered:boolean,variant:number,animations:Animation[]){
  const frame=cue.querySelector<HTMLElement>(".cue-select")!;
  const cursor=cue.querySelector<SVGElement>(".cue-pointer")!;
  const logo=frame.querySelector("img")!;
  const header=document.querySelector<HTMLElement>(".floema-nav-header")!;
  const target=read(header.querySelector(".floema-nav-logo__mark")!);
  const view=read(cue),start=read(frame),ink=read(logo),art=read(stage);
  const row=variant===1 && layered;
  // A cover with only the poster decoded still gets a continuous page reveal.
  const board=variant===2 || !layered;
  const center=!board && !row;
  const duration=board?1410:row?1570:1240;
  const layer=(name:string)=>stage.querySelector<HTMLElement>('[data-layer="'+name+'"]')!;
  const letters=board?[]:order.map(name=>({node:layer(name),box:read(layer(name))}));
  const time=Array.from({length:steps+1},(_,i)=>i/steps);
  function animate(el:Element,frames:Keyframe[]){
    animations.push(el.animate(frames,{duration,fill:"both",easing:"linear"}));
  }
  function sample(el:Element,pose:(t:number,i:number)=>Keyframe){
    animate(el,time.map(pose));
  }
  function appear(selector:string,from:number,to:number,shift:number){
    document.querySelectorAll(selector).forEach(el=>sample(el,t=>{
      const k=ease(t,from,to);
      return {opacity:k,translate:"0 "+(shift*(1-k))+"px"};
    }));
  }
  const dest:Box=board?{
    x:art.x,y:(art.y+art.h/2)/2,w:art.w+4,h:art.y+art.h/2+4
  }:{
    x:art.x,y:art.y+.055*art.h,w:art.w*.87,h:art.h*.745
  };
  const interim:Box=board?{
    x:view.x,y:mix(view.y,dest.y,.4),w:Math.max(start.w*1.32,art.w*.39),
    h:Math.max(start.w*1.32,art.w*.39)*.5625+53
  }:{
    x:view.x,y:mix(view.y,dest.y,.3),w:art.w*.77,h:art.w*.102
  };
  const paths=time.map(t=>{
    const fan=ease(t,0,row ? .365:.34);
    const pull=ease(t,row ? .375:board ? .27:.08,row ? .88:board ? .87:.81);
    // A single continuous corner pull, or two axes with a short change of grip.
    const bounds=row||board ? blend(blend(start,interim,fan),dest,pull) : blend(start,dest,pull);
    return {fan,pull,bounds};
  });
  // The logo and the outline have independent sizes. The corner handle stays
  // coincident with the cursor tip even while the aspect ratio changes.
  Object.assign(logo.style,{position:"absolute",top:"50%",left:"50%",translate:"-50% -50%",width:ink.w+"px",maxWidth:"none"});
  sample(frame,(t,i)=>{
    const b=paths[i].bounds;
    return {width:b.w+"px",height:b.h+"px",transform:move(b.x-view.x,b.y-view.y),
      opacity:center ? 1 : 1-ease(t,board ? .68:.8,board ? .89:.987)};
  });
  const controls=".hero-pagination,.hero-nav";
  if(center){
    // The pull stops at 81%. Fade the resting outline and its handles together
    // on their own track, without stretching the letter or ribbon animations.
    const delay=duration*.84, fade=620;
    animations.push(cue.animate([{opacity:1},{opacity:0}],{
      delay,duration:fade,easing:"cubic-bezier(.3,0,.58,1)",fill:"both"
    }));
    // On narrow screens the controls occupy the same strip as the outline.
    document.querySelectorAll(controls).forEach(el=>animations.push(el.animate([
      {opacity:0,translate:"0 4px"},{opacity:1,translate:"0 0"}
    ],{delay:delay+fade-280,duration:280,easing:"ease-in-out",fill:"both"})));
  } else {
    appear(controls,.717,1,5);
  }
  const sideGrip=frame.querySelector("b")!;
  if(row)sample(sideGrip,t=>({opacity:ease(t,0,.08)*(1-ease(t,.306,.407))}));
  sample(cursor,(t,i)=>{
    const grip=row?ease(t,.01,.1)*(1-ease(t,.305,.413)):0;
    const release=ease(t,row ? .805:.725,.985);
    const size=.82+.18*ease(t,.05,.3)-.14*grip+.09*release;
    return {transform:move(18*release,8*release-grip*paths[i].bounds.h/2,size,grip*10-release*9),
      opacity:center ? 1-ease(t,.81,1) : 1};
  });
  frame.querySelectorAll("i").forEach((corner,index)=>sample(corner,t=>{
    const grip=index===3?ease(t,row ? .345:0,row ? .423:.12)*(1-ease(t,.63,.79)):0;
    const size=(1+.22*grip)*(center ? 1 : 1-ease(t,.79,.95));
    return {transform:"scale("+size+")",backgroundColor:grip>.3?"#004dee":"#fff"};
  }));

  appear(".portfolio-folders-section,.more-work,footer",.59,.985,19);
  if(board){
    // The wordmark becomes the home link at the top edge of the board.
    // On phones the real link keeps only the face, so trim the other letters.

    const compact=target.w<target.h*2;
    const ratio=compact ? target.h/ink.h : Math.min(target.w/ink.w,target.h/ink.h);
    sample(logo,(t,i)=>{
      const {fan,pull,bounds:b}=paths[i];
      const dock=ease(t,.005,.31);
      const trim=compact?ease(t,.453,.643):0;
      const scale=mix(mix(1,.63,fan),ratio,pull);
      // Stay pinned to the board rather than drifting ahead of its left edge.
      const finalX=target.x-dest.x+dest.w/2+(compact?ink.w*(.5-90/528)*scale:0);
      const x=mix(0,mix(16+ink.w*scale/2,finalX,compact ? ease(t,.35,.64) : pull)-b.w/2,dock);
      const y=mix(0,mix(25,target.y-dest.y+dest.h/2,pull)-b.h/2,dock);
      return {transform:move(x,y,scale),opacity:1-ease(t,.765,.843),
        clipPath:"inset(0 "+(trim*76.5)+"% 0 "+(trim*10.9)+"%)"};
    });
    sample(stage,(t,i)=>{
      const {bounds:b,pull}=paths[i];
      const inset=mix(12,2,pull);
      const scale=(b.w-2*inset)/art.w;
      const y=b.y+b.h/2-inset-art.h*scale/2;
      const top=Math.max(0,(b.y-b.h/2+46-y)/scale+art.h/2);
      return {transform:move(b.x-art.x,y-art.y,scale),opacity:ease(t,.177,.363),
        clipPath:"inset("+top+"px 0 0 0)"};
    });
    sample(header,(t,i)=>{
      const {bounds:b}=paths[i];
      const s=b.w/dest.w;
      const y=b.y-b.h/2+2-(1-s)*(art.y-art.h/2)/2; // centre the header in the board's top band
      return {opacity:ease(t,.57,.765),transform:move(b.x-view.x,y,s)};
    });
    appear(".floema-nav-logo",.747,.802,0);
    return;
  }

  appear(".floema-nav-header",.54,.89,-8);
  const cross=(t:number)=>ease(t,.052,.165);
  const wipe=(t:number)=>ease(t,.01,.28);
  sample(logo,(t,i)=>{
    const {bounds}=paths[i];
    return {transform:move(0,0,(bounds.w-22)/ink.w),
      opacity:row ? 1-ease(t,.245,.28) : 1-cross(t),
      clipPath:"inset(0 0 0 "+(row?wipe(t)*100:0)+"%)"};
  });

  letters.forEach(({node,box},j)=>{
    const centre=(cuts[j]+cuts[j+1])/2/528;
    const along=(j+.5)/letters.length;
    const midSize=interim.w*.092/Math.max(box.w,box.h);
    const side=j<4?-1:1;
    sample(node,(t,i)=>{
      const {fan,pull,bounds:b}=paths[i];
      const spacing=row?fan:pull;
      const u=mix(centre,along,spacing);
      const strip=b.w-22;
      const sx=b.x+strip*(u-.5);
      const sy=b.y;
      const s=strip*(row ? .104:.121)/Math.max(box.w,box.h);
      // Interpolate in the frame's own coordinates so letters can never
      // launch past its sides. A second beat bends the line into two rows.
      const place=row?ease(t,.421+.006*(j%5),.85+.006*(j%5)):ease(t,.18,.50);
      const px=b.x+(box.x-dest.x)*b.w/dest.w;
      const py=b.y+(box.y-dest.y)*b.h/dest.h;
      // Clear the baseline vertically before T and F cross horizontally.
      const split=row?ease(t,.336,.539)*(1-ease(t,.585,.856)):
        ease(t,.129,.293)*(1-ease(t,.302,.51));
      const x=mix(sx,px,place);
      const y=mix(mix(sy,py,place),sy+side*b.h*.232,split);
      const begin=row?mix(s,midSize,fan):s;
      const grow=mix(begin,Math.min(b.w/dest.w,b.h/dest.h),place);
      const scale=mix(grow,Math.min(grow,b.h*.413/Math.max(box.w,box.h)),split);
      const reveal=row?ease(wipe(t),centre-.082,centre+.04):cross(t);
      const tilt=(1-reveal)*((j%3)-1)*8+split*side*(row?6:3);
      const settle=Math.sin(Math.PI*ease(t,.66+.013*(j%4),.95+.013*(j%4)));
      return {transform:move(x-box.x,y-box.y,scale*(1+settle*(row ? .013:.022)),tilt),opacity:reveal};
    });
  });

  const late=row ? .13:0;
  const tall=view.h>art.h*1.8;
  ["ribbon-back","ribbon-front"].forEach((id,i)=>sample(layer(id),t=>{
    const k=ease(t,.22+late+i*.057,.89+i*.063);
    return {opacity:ease(t,(tall ? .45:.25)+late+i*.04,(tall ? .769:.69)+late),
      transform:"translateX("+((i?-1:1)*6*(1-k))+"%) scale("+(1+.14*(1-k))+"," +(.71+k*.29)+")"};
  }));
  sample(layer("wordmark"),t=>{
    const k=ease(t,(tall ? .44:.36)+late,.857);
    return {opacity:k,transform:move(0,11*(1-k))};
  });
  ["star-left","star-right"].forEach((id,i)=>sample(layer(id),t=>{
    const k=ease(t,.52+i*.06,.86+i*.06);
    return {transform:move(0,0,k+.1*Math.sin(Math.PI*k),-26*(1-k)),opacity:k};
  }));
}

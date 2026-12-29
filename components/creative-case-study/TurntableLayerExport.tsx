import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import type { ReviewScene } from "./TurntableReviewData";
import { SceneLayers } from "./TurntableSceneLayers";
import { isScanReward, scanSheetHeight } from "./TurntableSceneLayout";
import styles from "./TurntableSceneLayers.module.css";

const escapeXml=(text:string)=>text.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;");
const round=(v:number)=>Math.round(v*100)/100;
const color=(s:string)=>s==="rgba(0, 0, 0, 0)"?"none":s;

// New layered pages don't have a flattened reference file. Lay out a fresh
// design at native width and write individual vectors, text and linked art.
export async function sceneSvg(scene:ReviewScene) {
  const mount=document.createElement("div");
  mount.style.cssText="position:fixed;left:0;top:0;width:390px;visibility:hidden;pointer-events:none";
  document.body.append(mount);
  const root=createRoot(mount);
  const height=isScanReward(scene)?scanSheetHeight:844;
  const sources=new Map<string,Promise<string>>();
  const embed=(src:string)=>{
    if(src.startsWith("data:"))return Promise.resolve(src);
    const url=new URL(src,location.href);
    if(url.origin!==location.origin)throw Error("仅支持本地素材");
    if(!sources.has(src))sources.set(src,fetch(url).then(async response=>{
      if(!response.ok)throw Error("读取素材失败");
      const blob=await response.blob();
      return new Promise<string>((ok,fail)=>{
        const reader=new FileReader();
        reader.onload=()=>ok(String(reader.result));reader.onerror=fail;
        reader.readAsDataURL(blob);
      });
    }));
    return sources.get(src)!;
  };
  const defs:string[]=[];
  const parts:(string|Promise<string>)[]=[];
  let next=0;
  const paint=(value:string)=>{
    if(!value.startsWith("color("))return color(value);
    const ctx=document.createElement("canvas").getContext("2d")!;
    ctx.fillStyle=value;ctx.fillRect(0,0,1,1);
    const [r,g,b,a]=ctx.getImageData(0,0,1,1).data;
    return "rgba("+[r,g,b,a/255].join(",")+")";
  };
  function bounds(b:DOMRect) {
    return 'x="'+round(b.x)+'" y="'+round(b.y)+'" width="'+round(b.width)+'" height="'+round(b.height)+'"';
  }
  function drawText(text:Node,style:CSSStyleDeclaration) {
    const value=text.textContent??"";
    const range=document.createRange();
    const lines=new Map<number,{x:number;text:string;y:number}>();
    for(let i=0;i<value.length;i++){
      range.setStart(text,i);range.setEnd(text,i+1);
      const r=range.getBoundingClientRect();
      if(!r.height)continue;
      const y=round(r.y);
      const line=lines.get(y)??{x:round(r.x),text:"",y:round(r.y+r.height*.81)};
      line.text+=value[i];lines.set(y,line);
    }
    for(const line of lines.values())parts.push('<text xml:space="preserve" x="'+line.x+'" y="'+line.y+'" fill="'+paint(style.color)+'" font-size="'+style.fontSize+'" font-weight="'+style.fontWeight+'">'+escapeXml(line.text)+'</text>');
  }
  function draw(node:Element) {
    const style=getComputedStyle(node);
    if(style.display==="none")return;
    const b=node.getBoundingClientRect(),area=bounds(b);
    if(node instanceof SVGSVGElement){
      parts.push('<g color="'+paint(style.color)+'">'+node.outerHTML.replace(/^<svg[^>]*>/,'<svg '+area+' viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7">')+'</g>');
      return;
    }
    const field=node.getAttribute("data-scene-image")||node.getAttribute("data-live-field");
    const underlay=node.classList.contains(styles.underlay);
    const clip=!!node.getAttribute("data-scene-image")||field==="avatar"||underlay;
    const radius=style.borderTopLeftRadius.endsWith("%") ? b.width/2 : parseFloat(style.borderTopLeftRadius);
    const id="shape"+next++;
    if(clip)defs.push('<clipPath id="'+id+'"><rect '+area+' rx="'+round(radius)+'"/></clipPath>');
    parts.push('<g opacity="'+style.opacity+'"'+(field?' data-field="'+escapeXml(field)+'"':"")+(clip?' clip-path="url(#'+id+')"':"")+'>');
    let fill=paint(style.backgroundColor);
    const bg=style.backgroundImage;
    if(bg.startsWith("linear-gradient")){
      const stops=Array.from(bg.matchAll(/rgba?\([^)]+\)(?: (\d+(?:\.\d+)?)%)?/g));
      if(stops.length){
        const steps=stops.map((stop,i)=>'<stop offset="'+(stop[1]??i*100/Math.max(1,stops.length-1))+'%" stop-color="'+stop[0].split(")")[0]+')"/>').join("");
        defs.push('<linearGradient id="'+id+'-fill" x2="'+(bg.includes("90deg")?1:0)+'" y2="'+(bg.includes("90deg")?0:1)+'">'+steps+'</linearGradient>');
        fill="url(#"+id+"-fill)";
      }
    }
    if(fill!=="none" && style.maskImage==="none")parts.push('<rect '+area+' fill="'+fill+'" rx="'+radius+'"/>');
    if(scene.id==="feed" && style.borderTopStyle==="solid" && parseFloat(style.borderTopWidth)>0){
      parts.push('<rect '+area+' fill="none" rx="'+radius+'" stroke="'+paint(style.borderTopColor)+'" stroke-width="0.5"/>');
    }
    const file=node instanceof HTMLImageElement?node.src:(bg+" "+style.maskImage).match(/url\("([^"]+)"\)/)?.[1];
    if(file){
      const fit=style.objectFit==="cover"?' preserveAspectRatio="xMidYMid slice"':"";
      const tint=style.filter==="invert(1)" || (style.maskImage!=="none" && style.color==="rgb(255, 255, 255)")?' style="filter:invert(1)"':"";
      parts.push(embed(file).then(data=>'<image '+area+fit+tint+' xlink:href="'+escapeXml(data)+'"/>'));
    }
    const sorted=Array.from(node.childNodes).sort((a,b)=>{
      const z=(e:Node)=>e instanceof Element?parseInt(getComputedStyle(e).zIndex)||0:0;
      return z(a)-z(b);
    });
    for(const child of sorted){
      if(child instanceof Element)draw(child);
      else if(child.nodeType===Node.TEXT_NODE)drawText(child,style);
    }
    if(underlay)parts.push('<rect '+area+' fill="black" opacity=".79"/>');
    parts.push('</g>');
  }
  try{
    flushSync(()=>root.render(<SceneLayers scene={scene}/>));
    // A dialog can contain a scrollable home page as its underlay.
    const sheet=isScanReward(scene)
      ? mount.querySelector("[data-scroll-page]")?.firstElementChild
      : mount.firstElementChild;
    if(!sheet)throw Error("缺少场景");
    draw(sheet);
  }finally{root.unmount();mount.remove();}
  return '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="390" height="'+height+'" viewBox="0 0 390 '+height+'" font-family="Arial,Hiragino Sans,sans-serif"><defs>'+defs.join("")+'</defs>'+(await Promise.all(parts)).join("")+'</svg>';
}

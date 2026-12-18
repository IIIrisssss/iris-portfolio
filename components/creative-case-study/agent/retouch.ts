import type { EditLog, Project } from "./catalog";
import { readImage } from "./catalog";

export type Rect = [number,number,number,number];
export type Region = {name:string; bounds:Rect; path?:string; keywords?:RegExp; sample?:string};
export type Change = {region:Region; prompt:string; effect:Effect};
type Effect = {name:string; hue?:number; light?:number; gray?:boolean; contrast?:boolean; strength?:number};
export const W=1440, H=760;
// Object contours are authored against the three 1440 × 760 archive share images.
export const regions:Record<Project,Region[]>={
  "jp-wheel":[
    {name:"招财猫外套",keywords:/衣|外套|服装|和服|猫|角色|ip/i,bounds:[601,407,237,213],
      path:"M675 489 Q736 474 785 416 L814 498 L793 513 L819 571 L795 580 L766 536 L747 611 Q683 615 608 562 Q643 528 654 494Z",sample:"把外套换成靛蓝色，保留白色格纹"},
    {name:"转盘盘面",keywords:/转盘|盘面|轮盘|扇区|wheel/i,bounds:[835,134,527,522],path:"M1100 135 A261 259 0 1 1 1099.9 135Z",sample:"把转盘改为薄荷绿，保留明暗层次"},
    {name:"礼盒",keywords:/礼物|礼盒|奖品|礼包|奖励|激励物/,bounds:[898,259,116,116],path:"M906 318Q897 293 928 295Q930 249 980 275L1008 294 1000 347 961 369 917 353Z",sample:"将礼盒换成紫色"},
    {name:"金币",keywords:/币|积分|金币|coin/i,bounds:[893,178,421,426],path:"M1052 227a48 42 0 1 0 96 0a48 42 0 1 0-96 0 M1206 307a49 43 0 1 0 98 0a49 43 0 1 0-98 0 M1197 470a44 48 0 1 0 88 0a44 48 0 1 0-88 0 M1054 553a47 44 0 1 0 94 0a47 44 0 1 0-94 0 M914 478a49 42 0 1 0 98 0a49 42 0 1 0-98 0",sample:"把五枚金币改成玫瑰粉"},
    {name:"远处日轮",keywords:/太阳|日轮|夕阳|日出/,bounds:[819,27,218,140],path:"M821 107Q848 3 968 38 Q1009 52 1028 99 L932 143 L844 154 Z",sample:"把夕阳调成珊瑚红"},
  ],
  "jp-scan":[
    {name:"招财猫外套",keywords:/衣|外套|服装|大猫|角色|ip|招财猫/i,bounds:[1032,367,309,210],path:"M1036 460L1080 439 Q1195 481 1283 366 L1334 425 L1274 463 L1307 540 L1223 575 L1190 449L1112 442 L1120 493 L1094 467Z",sample:"把大猫外套换成靛蓝色，保留格纹"},
    {name:"下载按钮",keywords:/下载|按钮|cta/i,bounds:[1076,623,330,82],path:"M1117 625H1366A39 39 0 0 1 1366 703H1117A39 39 0 0 1 1117 625Z",sample:"把下载按钮改成深紫色，保留白字"},
    {name:"右上金币",keywords:/金币|积分|币|奖励/,bounds:[1260,38,153,158],path:"M1280 97 Q1312 27 1370 52Q1443 84 1370 164Q1316 212 1278 157Q1263 136 1280 97Z",sample:"金币换成浅粉色"},
    {name:"步骤说明",keywords:/文案|文字|步骤|说明/,bounds:[55,382,605,103],sample:"步骤说明改为蓝色"},
    {name:"顶部松树",keywords:/树|树叶|松枝/,bounds:[786,52,318,178],path:"M780 151Q796 64 911 66L1038 175L1099 207L1059 234L969 183L935 137Z",sample:"松树改为青绿色"},
  ],
  br:[
    {name:"南瓜灯",keywords:/南瓜|灯笼/,bounds:[0,565,229,195],path:"M0 605Q84 558 173 609Q225 650 216 760H0Z",sample:"把左下南瓜灯换成紫色，保留高光"},
    {name:"转盘盘面",keywords:/转盘|盘面|轮盘|扇区/i,bounds:[891,167,502,503],path:"M1142 170A250 250 0 1 1 1141.9 170Z",sample:"把转盘调成浅蓝色"},
    {name:"宝箱",keywords:/奖品|奖励|激励物|宝箱|礼盒/,bounds:[927,373,124,111],path:"M932 417L945 383L1037 373L1048 460L956 477Z",sample:"把宝箱改成翠绿色"},
    {name:"角色披风",keywords:/衣|斗篷|披风|帽|狗|角色|ip/i,bounds:[450,252,312,293],path:"M468 474 Q516 360 650 348 L608 262 L725 360 L607 449 L579 537Z",sample:"把披风换成靛蓝色"},
    {name:"血月",keywords:/月亮|月球|红月|血月|太阳/,bounds:[562,0,245,199],path:"M579 120Q572 38 625 0H774L813 103L708 157L634 174Z",sample:"月亮换成淡紫色"},
  ]
};
export const clamp=(x:number,min:number,max:number)=>Math.max(min,Math.min(max,x));
export function boxAround(x:number,y:number):Rect {
  return [clamp(x-104,0,W-208),clamp(y-80,0,H-160),208,160];
}
export function rectPath([x,y,w,h]:Rect){return "M"+x+" "+y+"h"+w+"v"+h+"h-"+w+"Z";}
export function hit(list:Region[],x:number,y:number) {
  const ctx=document.createElement("canvas").getContext("2d");
  return [...list].sort((a,b)=>a.bounds[2]*a.bounds[3]-b.bounds[2]*b.bounds[3]).find(r=>
    ctx?.isPointInPath(new Path2D(r.path??rectPath(r.bounds)),x,y));
}
const tones:[RegExp,number,string][]=[
  [/紫|purple|violet/i,270,"紫色"],[/粉|玫瑰|pink/i,335,"玫瑰粉"],[/青绿|薄荷|mint|teal/i,163,"薄荷绿"],
  [/蓝|藍|blue|indigo/i,226,"靛蓝"],[/绿|綠|green/i,141,"翠绿"],[/橙|橘|orange/i,25,"橙色"],
  [/红|紅|red/i,352,"珊瑚红"],[/黄|金色|gold|yellow/i,46,"金黄"],[/青|cyan/i,185,"青色"],
];
export function parseEffect(input:string):Effect|undefined {
  const text=input.trim().split(/保留|保持|不要|别动/)[0].split(/换成|改成|改为|换为|调成|变成|变为|改到|调为|染成|改一下|改成了|换个|改得|to /i).at(-1) ?? "";
  const hex=text.match(/#([0-9a-f]{6})/i);
  if (hex) {
    const [r,g,b]=hex[1].match(/../g)!.map(x=>parseInt(x,16)/255);
    const hi=Math.max(r,g,b), lo=Math.min(r,g,b);
    if(hi===lo)return {name:"中性灰",gray:true,light:(hi-.5)*.6};
    const hue=60*((hi===r?(g-b)/(hi-lo):hi===g?2+(b-r)/(hi-lo):4+(r-g)/(hi-lo))+6)%360;
    return {hue,name:hex[0]+" 色调",light:((hi+lo)/2-.5)*.6};
  }
  const tone=tones.find(([re])=>re.test(text));
  if (tone) return {name:tone[2],hue:tone[1],light:/浅|淡/.test(text)?.15:/深|暗/.test(text)?-.14:0};
  if (/降低饱和|去色|灰|黑白|褪色/.test(text))return {name:"降低饱和度",gray:true};
  if (/亮|提亮|明快|浅|发光|高光|light/i.test(text))return {name:"提亮",light:.18};
  if (/暗|深|压低|暗淡|dark/i.test(text))return {name:"压暗",light:-.19};
  if (/对比|鲜明|清晰|突出/.test(text))return {name:"增强对比",contrast:true};
}
export function planChat(text:string,objects:Region[],pin?:Region) {
  const list: Change[]=[];
  for (const phrase of text.split(/[，,。；;\n]/).map(x=>x.trim()).filter(Boolean)){
    if (/^(保持|保留|别动|不要|不改)/.test(phrase))continue;
    const effect=parseEffect(phrase);
    const region=objects.find(r=>r.keywords?.test(phrase))??pin;
    if (region && effect) list.push({region,effect,prompt:phrase});
  }
  return list;
}
function rgb(h:number,l:number,s:number){
  const c=(1-Math.abs(2*l-1))*s;
  const a=h/60, x=c*(1-Math.abs(a%2-1)),m=l-c/2;
  const colors=a<1?[c,x,0]:a<2?[x,c,0]:a<3?[0,c,x]:a<4?[0,x,c]:a<5?[x,0,c]:[c,0,x];
  return colors.map(n=>(n+m)*255);
}

// Deterministic client-side preview, keeping all pixels outside the region intact.
export async function simulate(source:string, changes:Change[], strength:number) {
  const image=await readImage(source);
  const canvas=document.createElement("canvas");canvas.width=W;canvas.height=H;
  const ctx=canvas.getContext("2d",{willReadFrequently:true});
  if(!ctx)throw Error("canvas");
  ctx.drawImage(image,0,0,W,H);
  const log:EditLog[]=[];
  for(const {region,prompt,effect} of changes){
    const mask=document.createElement("canvas");mask.width=W;mask.height=H;
    const pen=mask.getContext("2d")!;
    pen.fill(new Path2D(region.path??rectPath(region.bounds)));
    const alpha=pen.getImageData(0,0,W,H).data;
    const frame=ctx.getImageData(0,0,W,H), px=frame.data;
    let changed=0;
    for (let index=0;index<px.length;index+=4) {
      if(!alpha[index+3])continue;
      const a=px[index],b=px[index+1],c=px[index+2];
      const hi=Math.max(a,b,c),lo=Math.min(a,b,c);
      const l=(hi+lo)/510,d=(hi-lo)/255;
      const sat=d/Math.max(0.001,1-Math.abs(2*l-1));
      const lum=a*.22+b*.71+c*.07;
      const light=effect.light??0;
      let mix=strength/100*alpha[index+3]/255;
      let next:number[];
      if(effect.hue!==undefined){
        mix*=Math.min(1,d*9);
        next=rgb(effect.hue,clamp(l+light,0,1),Math.min(1,sat*.93+.05));
      }else if(effect.gray)next=[lum,lum,lum].map(n=>n+light*255);
      else next=[a,b,c].map(n=>effect.contrast?128+(n-128)*1.42:n+light*255);
      for(let j=0;j<3;j++){
        const original=px[index+j];
        px[index+j]+=mix*(next[j]-original);
        if(Math.abs(px[index+j]-original)>1)changed++;
      }
    }
    if(!changed) throw Error("选区中没有可调整的色彩，试试提亮或重新框选。");
    ctx.putImageData(frame,0,0);
    log.push({target:region.name,instruction:prompt,operation:effect.name+" · "+strength+"%",bounds:region.bounds,path:region.path});
  }
  return {url:canvas.toDataURL("image/png"),steps:log};
}

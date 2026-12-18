import type { Country } from "../TurntableSchema";
import type { Gameplay } from "../TurntablePromptData";

export const tabs = {flow:"换肤工作台", theme:"主题顾问", edit:"局部改图", tools:"智能工具"} as const;
export type Tab = keyof typeof tabs;
export const modes = {box:"框选修改", object:"点选对象", chat:"对话批注"} as const;
export type Mode = keyof typeof modes;
export type Market = "jp-wheel"|"jp-scan"|"br"|"kr"|"us";
type Profile = {label:string; country:Country; gameplay:Gameplay; art?:string; short:string};
export const profiles:Record<Market,Profile>={
  "jp-wheel": {label:"日本 · 转盘", country:"JP", gameplay:"turn_table",art:"review-image-jp-wheel-54",short:"新年能剧舞台"},
  "jp-scan": {label:"日本 · 扫码助力",country:"JP",gameplay:"scan_code_support",art:"review-image-jp-scan-26",short:"新年能剧舞台"},
  br:{label:"巴西 · 转盘",country:"BR",gameplay:"turn_table",art:"review-image-shareimage",short:"万圣节城堡"},
  kr:{label:"韩国 · 转盘",country:"KR",gameplay:"turn_table",short:"主题配置"},
  us:{label:"美国 · 转盘",country:"US",gameplay:"turn_table",short:"主题配置"},
};
export type Project = "jp-wheel"|"jp-scan"|"br";
export function marketFor(country:string,play:string):Market {
  if(country==="BR")return "br";
  if(country==="KR")return "kr";
  if(country==="US")return "us";
  return play==="scan_code_support"?"jp-scan":"jp-wheel";
}
export function hasImages(key:Market):key is Project {return !!profiles[key].art;}
export type EditLog = {target:string; instruction:string; operation:string; bounds:number[]; path?:string};
export type Patch = {url:string; steps:EditLog[]};
export const destinations = ["flow","theme","edit","tools"] as const;
export function saveFile(blob:Blob,name:string){
  const url=URL.createObjectURL(blob);
  const link=document.createElement("a");
  link.href=url;
  link.download=name;
  link.click();
  window.setTimeout(()=>URL.revokeObjectURL(url),30000);
}
export async function readImage(url:string) {
  const image=new Image();
  image.src=url;
  await image.decode();
  return image;
}
export function asPng(canvas:HTMLCanvasElement) {
  return new Promise<Blob>((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error("PNG")),"image/png"));
}
export function updateQuery(values:Record<string,string>) {
  const url=new URL(location.href);
  for(const [key,value] of Object.entries(values)) {
    if(value)url.searchParams.set(key,value);
    else url.searchParams.delete(key);
  }
  url.hash="";
  history.replaceState(history.state,"",url);
}

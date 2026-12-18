import {colorChannels} from "../TurntableTrials";
import {readImage,type Project} from "./catalog";
import type {ReviewPackage} from "../TurntableReviewData";
import {assetSource} from "../TurntableWorkbenchAssets";
import type {SceneEdit} from "../TurntableSceneEdit";
export const backgroundKey="lynx_feed_banner_pictures01_button_background_color";
export const textKey="lynx_feed_banner_pictures01_button_content_color";
export function hex(value?:string|null){
  if(value==="黑色")return "#000000";
  const rgb=colorChannels(value??"")??[255,255,255];
  return "#"+rgb.slice(0,3).map(x=>x.toString(16).padStart(2,"0")).join("");
}
function luminance(value:string) {
  const [r,g,b]=[1,3,5].map(i=>parseInt(value.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
  return .2126*r+.7152*g+.0722*b;
}
export function contrast(a:string,b:string){
  const x=luminance(a),y=luminance(b);
  return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);
}
export function deepen(background:string,label:string) {
  const channels=colorChannels(background)!;
  const towards=luminance(label)>.18?0:255;
  for (let i=0;i<=100;i++){
    const next="#"+channels.slice(0,3).map(x=>Math.round(x+(towards-x)*i/100).toString(16).padStart(2,"0")).join("");
    if(contrast(next,label)>=4.5)return next;
  }
  return background;
}
export const positions:Record<Project,{focus:number;left:number;top:number;width:number;height:number;guard:string;correct:[number,number]}> = {
  "jp-wheel":{focus:70,left:54,top:10,width:45,height:81,guard:"转盘和指针",correct:[5,34]},
  br:{focus:73,left:60,top:13,width:39,height:79,guard:"转盘和奖区",correct:[5,33]},
  "jp-scan":{focus:84,left:88,top:31,width:10,height:22,guard:"扫码区",correct:[3,67]}
};
export function cropBox(ratio:number,focus:number) {
  const width=Math.min(1440,Math.round(760*ratio)),height=Math.min(760,Math.round(1440/ratio));
  return {x:Math.min(1440-width,Math.max(0,Math.round(focus/100*1440-width/2))),y:Math.round((760-height)/2),width,height};
}
export type Check={scene:string; title:string; key:string; reason:string};
export type ScanResult={issues:Check[];files:number;scenes:number};
export async function scanAssets(data:ReviewPackage,edits:Record<string,SceneEdit>){
  const scenes=data.groups.flatMap(g=>g.scenes);
  const issues:Check[]=[];
  const checked=new Map<string,Promise<HTMLImageElement>>();
  for(const scene of scenes){
    const current=edits[scene.preview.id];
    for(const asset of scene.images){
      const override=current?.sources?.[asset.id]?.replacement;
      const key=asset.key || asset.id;
      const warn=(reason:string)=>issues.push({scene:scene.id,title:scene.title+" · "+asset.title,key,reason});
      if(asset.unavailable&&!override){warn("缺少图片");continue;}
      try{
        const source=override??assetSource(asset);
        if(!checked.has(source))checked.set(source,readImage(source));
        const file=await checked.get(source)!;
        if(file.naturalWidth!==asset.size[0]||file.naturalHeight!==asset.size[1])
          warn("实际 "+file.naturalWidth+" × "+file.naturalHeight+"，预期 "+asset.size.join(" × "));
      }catch{warn("图片无法读取");}
    }
    if(scene.motion?.unavailable)issues.push({scene:scene.id,key:scene.motion.note||scene.id,title:scene.title+" · "+scene.motion.title,reason:"动效待补齐"});
  }
  return {issues,files:checked.size,scenes:scenes.length};
}

import { zip } from "./TurntableZip";
import { imageArea } from "./TurntableImageAreas";
import { isScanReward, layeredTemplate, scanSheetHeight } from "./TurntableSceneLayout";
import { motionUrl } from "./TurntableMotionFiles";
import { assetSource, type Asset } from "./TurntableWorkbenchAssets";
import type { ReviewPackage } from "./TurntableReviewData";
import { paintComposition, type LogoFiles, type SceneEdit } from "./TurntableSceneEdit";

type Files = Map<string, Blob>;
export function fieldManifest(data: ReviewPackage) {
  return data.groups.flatMap(g=>g.scenes.map(s=>({
    scene:s.id, title:s.title, reference:s.figmaNode, illustrative:!!s.illustrative,
    ...(isScanReward(s) ? {canvas:[390,scanSheetHeight],onlyShowPoints:s.currentEdit?.rewardMode==="points",onlyShowCash:s.currentEdit?.rewardMode==="cash"}:{}),
    images:s.images.map(a=>({field:a.key,asset:a.id,boundsPercent:imageArea(s,a.id),placement:a.placement??"region"})),
    fields:s.regions?.map(r=>({field:r.field,value:r.value??r.copy,colors:[r.bg,r.end,r.ink,r.accent,r.edge].filter(Boolean),boundsPercent:r.box,placement:isScanReward(s)&&s.market==="jp"?"design":"estimated"})),
    palette:s.palette?.map(({key,value,opacity})=>({key,value,opacity,...s.changes?.[key]})),
  })));
}

async function editedImage(asset:Asset, edit:SceneEdit, logos:LogoFiles) {
  const pic=new Image();pic.src=edit.replacement??assetSource(asset);await pic.decode();
  const canvas=document.createElement("canvas");
  const [w,h]=asset.size;
  canvas.width=w;canvas.height=h;
  const ctx=canvas.getContext("2d")!;
  const k=Math.min(w/pic.width,h/pic.height)*edit.scale/100;
  ctx.save();
  ctx.translate((w-pic.width*k)/2+edit.x*w/100,(h-pic.height*k)/2+edit.y*h/100);
  ctx.scale(k,k);
  ctx.drawImage(pic,0,0);
  if(asset.id==="review-image-spinwheelimage"&&!edit.replacement&&!asset.src){
    // Match the stock rim mask in SceneArtwork. The pointer is a separate file.
    ctx.beginPath();
    ctx.rect(w*.455,0,w*.09,h*.208);
    ctx.clip();
    ctx.clearRect(0,0,w,h);
    ctx.translate(w*.4994,h*.4955);
    ctx.rotate(Math.PI/12);
    ctx.drawImage(pic,-w*.4994,-h*.4955);
  }
  ctx.restore();
  if(edit.composition)await paintComposition(ctx,edit.composition,logos);
  return new Promise<Blob>((ok,fail)=>canvas.toBlob(b=>b?ok(b):fail(Error("合成失败")),"image/png"));
}

export async function exportBundle(data:ReviewPackage, saved:Record<string,SceneEdit>, logos:LogoFiles,
  metadata:{brief?:string; translations?:Record<string,string[]>; locale?:string; [key:string]:unknown}, extraAssets:Asset[] = []) {
  const files:Files=new Map(), assets:Record<string,string>={},pending:string[]=[];
  async function add(prefix:string,src:string){
    if(assets[prefix])return;
    const response=await fetch(src);
    if(!response.ok)throw Error("无法读取 "+prefix);
    const file=await response.blob();
    const ext=file.type.split(";")[0].split("/")[1]?.split("+")[0] || "bin";
    const path=prefix+"."+ext;
    files.set(path,file); assets[prefix]=path;
  }
  for(const a of data.references??[]) await add("references/"+a.id,assetSource(a));
  for(const scene of data.groups.flatMap(group=>group.scenes)){
    const savedScene=saved[scene.preview.id];
    const template="templates/"+scene.id;
    if(layeredTemplate(scene)){
      const {sceneSvg}=await import("./TurntableLayerExport");
      const svg=await sceneSvg(scene);
      files.set(template+".svg",new Blob([svg],{type:"image/svg+xml"}));
      assets[template]=template+".svg";
    }else await add(template,assetSource(scene.preview));
    for(const image of scene.images){
      const edit=savedScene?.sources?.[image.id];
      if(image.unavailable&&!edit?.replacement){pending.push(image.id);continue;}
      if(image.id==="review-image-spinwheelimage"&&!edit?.replacement){
        const key="images/"+image.id;
        files.set(key+".png",await editedImage(image,edit??{x:0,y:0,scale:100},logos));assets[key]=key+".png";
      }else if(edit && (edit.composition||edit.scale!==100||edit.x||edit.y)){
        const key="overrides/"+scene.id+"/"+image.id;
        files.set(key+".png",await editedImage(image,edit,logos));assets[key]=key+".png";
      }else if(edit?.replacement)await add("overrides/"+scene.id+"/"+image.id,edit.replacement);
      else await add("images/"+image.id,assetSource(image));
    }
    if(scene.motion?.unavailable)pending.push(scene.id+" · "+scene.motion.title);
    else if(scene.motion)await add("motion/"+scene.id,motionUrl(scene.motion.archive ?? scene.motion.file));
  }
  for (const image of extraAssets) await add("source-edits/"+image.id,assetSource(image));
  const project=data.project??"巴西万圣节";
  files.set("manifest.json",new Blob([JSON.stringify({project,...metadata,scenes:fieldManifest(data),files:assets,pending},null,2)]));
  const url=URL.createObjectURL(await zip(files));
  const a=document.createElement("a"); a.href=url;a.download=project+".zip";a.click();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
  return pending.length;
}

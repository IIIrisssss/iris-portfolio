import { useEffect, useRef, useState } from "react";
import type { PackageColor, PaletteChanges, ReviewScene } from "./TurntableReviewData";
import type { SceneEdit } from "./TurntableSceneEdit";
import { Artwork, assetSource, type Asset } from "./TurntableWorkbenchAssets";
import { paint } from "./TurntablePackageColors";
import { colorChannels } from "./TurntableTrials";
import { motionUrl, recordMotion, type MotionImageReviews } from "./TurntableMotion";
import styles from "./TurntableWorkbench.module.css";

type Target =
  | { kind: "image"; asset: Asset; apply: (file: File) => Promise<boolean> }
  | { kind: "color"; field: PackageColor; apply: (color: PaletteChanges[string]) => void }
  | { kind: "motion"; scene: ReviewScene; inputs: NonNullable<ReturnType<MotionImageReviews["get"]>>["inputs"]; original?: ReviewScene; version: number; edit?: SceneEdit; apply: (video: string, version:number) => void };

export type RetryTarget = Target;

// These are production estimates. The local replay runs independently.
export function estimate(step: 2 | 3 | 4 | "motion", scan: boolean, count = 1, offset = 0) {
  const seconds = step === 2 ? 80 : step === 3 ? 45 : step === 4 ? (scan ? 480 : 840)
    : 180 + Math.ceil((count - 1) / 2) * 60;
  const total = seconds + Math.round(offset * (step === 4 ? 8 : 3)) * 5;
  return (total >= 60 ? Math.floor(total / 60) + " 分" : "") + (total % 60 ? " " + total % 60 + " 秒" : "钟");
}

async function imageVariant(asset: Asset, variant: number) {
  const image = new Image();
  image.src = assetSource(asset);
  await image.decode();
  const canvas = document.createElement("canvas");
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw Error("canvas");
  ctx.filter = [
    "saturate(1.25) contrast(1.08) brightness(1.04) hue-rotate(-7deg)",
    "saturate(.88) brightness(1.06) hue-rotate(12deg)",
    "contrast(1.14) saturate(1.08) brightness(.95) hue-rotate(-13deg)",
  ][variant % 3];
  ctx.drawImage(image, 0, 0);
  const blob = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(value => value ? resolve(value) : reject(Error("encode")), "image/webp", .96));
  return new File([blob], asset.id + (blob.type === "image/webp" ? ".webp" : ".png"), {type: blob.type});
}

function colorVariant(field: PackageColor, variant: number) {
  const current = field.value ?? "";
  if (field.options) {
    const choices = field.options.filter(option => option !== current);
    return choices[variant % choices.length];
  }
  function tint(text: string) {
    const rgb = colorChannels(paint(text)) ?? [172, 101, 52];
    const light = rgb[0]*.3 + rgb[1]*.59 + rgb[2]*.11 > 140;
    const strength = [.16, .27, .10][variant % 3];
    const target = light ? [61, 26, 13] : [255, 219, 170];
    const values = target.map((v,i) => Math.round(rgb[i]*(1-strength)+v*strength));
    if (rgb[3] < 255 && (field.gradient || field.opacity === undefined)) return "rgba("+values.join(", ")+", "+rgb[3]/255+")";
    return "#" + values.map(v=>v.toString(16).padStart(2,"0")).join("");
  }
  if (field.gradient) return current.replace(/#[a-f0-9]{6,8}|rgba?\([^)]+\)/gi,tint);
  return tint(current);
}

type Candidate = { url: string; commit: () => Promise<boolean> };
export function RegenerateDialog({ target, close }: {target: Target; close: ()=>void}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [version,setVersion] = useState(0);
  const [candidate,setCandidate] = useState<Candidate>();
  const [failed,setFailed] = useState(false);
  const [saving,setSaving] = useState(false);
  useEffect(()=>{
    const dialog = ref.current!;
    dialog.showModal();
    return ()=>dialog.close();
  },[]);
  useEffect(()=>{
    let disposed = false;
    let objectUrl = "";
    async function generate():Promise<Candidate> {
      if (target.kind === "image") {
        const file = await imageVariant(target.asset,version);
        if (!disposed) objectUrl = URL.createObjectURL(file);
        return {url:objectUrl,commit:()=>target.apply(file)};
      }
      if (target.kind === "motion") {
        const next = target.version + version + 1;
        const url = await recordMotion(target.original ?? target.scene,target.edit,next,target.inputs);
        return {url,commit:async()=>{target.apply(url,next);return true;}};
      }
      const url = colorVariant(target.field,version);
      if (!url || url === target.field.value) throw Error("fixed");
      return {url,commit:async()=>{target.apply({value:url,opacity:target.field.opacity});return true;}};
    }
    void generate().then(next=>{if (!disposed) setCandidate(next);}).catch(()=>{if (!disposed) setFailed(true);});
    return ()=>{disposed = true;if(objectUrl) URL.revokeObjectURL(objectUrl);};
  },[target,version]);

  const title = target.kind === "image" ? target.asset.title : target.kind === "color" ? target.field.label : target.scene.motion?.title;
  function preview(next: boolean) {
    const url = next ? candidate?.url : undefined;
    if(next && !url) return <p role="status">{failed ? "生成失败，当前版本已保留" : "生成中…"}</p>;
    if(target.kind === "image") return <Artwork asset={url ? {...target.asset,src:url} : target.asset} />;
    if(target.kind === "motion") return <video src={url ?? motionUrl(target.scene.motion!.file)} muted playsInline controls />;
    const value = url ?? target.field.value;
    return <><span style={{background:paint(value),opacity:(target.field.opacity??100)/100}}/><code>{value ?? "待补齐"}</code></>;
  }
  return <dialog className={styles.regenerate} ref={ref} aria-label="重新生成" onCancel={e=>{e.preventDefault();if(!saving)close();}}>
    <h3>重新生成 · {title}</h3>
    <p>{target.kind==="motion" ? "本地光效预览 · 预计用时约 3 分钟，采用后需重新审核。" : target.kind==="image" ? "本地调色预览，保留原图构图和透明区域。" : "基于当前色值或可选预设生成，保留透明度。"}</p>
    <div>{[false,true].map(next=><figure key={String(next)}><figcaption>{next?"新版本":"当前版本"}</figcaption>{preview(next)}</figure>)}</div>
    <footer>
      <button className={styles.utility} disabled={saving} onClick={close}>保留当前版本</button>
      <button className={styles.utility} disabled={saving || (!candidate && !failed)} onClick={()=>{setCandidate(undefined);setFailed(false);setVersion(v=>v+1);}}>再生成一次</button>
      <button className={styles.primary} disabled={!candidate || saving} onClick={async()=>{
        if(!candidate)return;
        setSaving(true);
        if(await candidate.commit()) close();
        else {setSaving(false);setCandidate(undefined);setFailed(true);}
      }}>采用新版本</button>
    </footer>
  </dialog>;
}

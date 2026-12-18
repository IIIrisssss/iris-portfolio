import { useEffect, useRef, useState } from "react";
import type { ReviewPackage } from "./TurntableReviewData";
import type { Asset } from "./TurntableWorkbenchAssets";
import { SceneArtwork, type LogoFiles, type SceneEdit } from "./TurntableSceneEdit";
import { TurntableReviewPreview } from "./TurntableReviewPreview";
import type { MotionDraft } from "./TurntableMotion";
import styles from "./TurntableOverview.module.css";
import workbench from "./TurntableWorkbench.module.css";

type Single = { image:Asset; edit?:SceneEdit; group:string };
export function TurntableOverview({data, edits, logos, motionDraft, images, selected, openScene, back}: {
  data: ReviewPackage;
  edits: Record<string,SceneEdit>;
  logos: LogoFiles;
  motionDraft: MotionDraft;
  images: Asset[];
  selected: string;
  openScene: (id:string)=>void;
  back: ()=>void;
}) {
  const [single,setSingle] = useState(false);
  const [large,setLarge] = useState<Single>();
  const dialog = useRef<HTMLDialogElement>(null);
  const board = useRef<HTMLDivElement>(null);
  useEffect(()=>{ if(large) dialog.current?.showModal(); },[large]);
  useEffect(()=>{
    if (single) return;
    const card = board.current?.querySelector('[aria-current="true"]');
    if (card) card.scrollIntoView({block:"nearest", inline:"nearest"});
  }, [selected, single]);
  const scenes = data.groups.flatMap(group=>group.scenes.map(scene=>({scene,group:group.title})));
  const singles = new Map<string,Single>();
  for (const {scene,group} of scenes) {
    for (const image of scene.images) {
      const edit = edits[scene.preview.id]?.sources?.[image.id];
      if (image.unavailable && !edit?.replacement) continue;
      // A shared file can have an independent composition on another page.
      const key = edit ? scene.id+"/"+image.id : image.id;
      if (!singles.has(key)) singles.set(key,{image,edit,group:group+" · "+scene.title});
    }
  }
  const covered = new Set(Array.from(singles.values(),item=>item.image.id));
  for (const image of images) if (!covered.has(image.id)) singles.set(image.id,{image,group:"生成素材"});
  const pending = scenes.filter(({scene})=>scene.motion && !motionDraft[scene.id]?.approved).length;
  return <div className={styles.overview} data-overview="">
    <header className={styles.bar}>
      <div role="group" aria-label="全局预览内容">
        <button aria-pressed={!single} onClick={()=>{setSingle(false);board.current?.scrollTo(0,0);}}>全部场景 {scenes.length}</button>
        <button aria-pressed={single} onClick={()=>{setSingle(true);board.current?.scrollTo(0,0);}}>全部单图 {singles.size}</button>
      </div>
      <small>{single ? "点击单图放大，查看本轮换图和图层修改。" : "点击查看单页。场景以素材包截图为主，换图和图层请在「全部单图」核对。"}</small>
    </header>
    <div className={styles.board} ref={board}>
      <div className={styles.grid} data-single={single}>
        {single ? Array.from(singles,([key,item])=>
          <button key={key} type="button" onClick={()=>setLarge(item)} aria-label={"放大单图 "+item.image.title}>
            <div className={styles.single}><SceneArtwork asset={item.image} edit={item.edit} logos={logos}/></div>
            <strong>{item.image.title}</strong><small>{item.group}{item.edit && " · 已修改"}</small>
          </button>
        ) : scenes.map(({scene,group})=>{
          const id = scene.preview.id;
          const motion = scene.motion;
          return <button key={id} type="button" onClick={()=>openScene(id)} aria-current={id===selected} aria-label={"查看场景 "+group+" "+scene.title}>
            <TurntableReviewPreview scene={scene} asset={scene.preview} edit={edits[id]} logos={logos} className={styles.device}/>
            <strong>{scene.title}</strong>
            <small>{group}{(scene.baseOnly || scene.illustrative) && " · 示意图"}</small>
            {motion && <span data-ready={!!motionDraft[scene.id]?.approved}>{motion.unavailable ? "动效待生成" : motionDraft[scene.id]?.approved ? "动效已通过" : "动效待审核"}</span>}
          </button>;
        })}
      </div>
    </div>
    <footer className={styles.foot}>
      <button className={workbench.utility} onClick={back}>返回单页预览</button>
      <p role="status">{pending>0 && <span>还有 {pending} 项动效未通过审核。 </span>}核对完成后，点击右上角「发布素材包」导出本地发布记录。</p>
    </footer>
    <dialog ref={dialog} className={styles.lightbox} onClose={()=>setLarge(undefined)} aria-label="单图预览">
      {large && <>
        <header><strong>{large.image.title}</strong><button className={workbench.utility} onClick={()=>dialog.current?.close()}>关闭</button></header>
        <SceneArtwork asset={large.image} edit={large.edit} logos={logos}/>
      </>}
    </dialog>
  </div>;
}

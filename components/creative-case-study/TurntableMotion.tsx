import { MotionFiles, motionUrl } from "./TurntableMotionFiles";
export { motionUrl };
import type { ReviewPackage, ReviewScene } from "./TurntableReviewData";
import { assetSource } from "./TurntableWorkbenchAssets";
import type { SceneEdit } from "./TurntableSceneEdit";
import styles from "./TurntableWorkbench.module.css";

export type MotionDraft = Record<string, { video?: string; name?: string; version?: number; approved?: boolean }>;
const wheelSlots: Record<string, [string, string, string]> = {
  main: ["转盘 IP", "spinWheelIPZip", "转盘 IP"],
  feed: ["沉浸式卡片", "data.lynx_feed_banner_pictures.0.animation.lottie", "异形卡动效封面"],
  cold1: ["冷启横幅 1", "bannerAnim01Zip", "横幅"],
  cold2: ["冷启横幅 2", "bannerAnim02Zip", "横幅"],
  cold3: ["冷启横幅 3", "bannerAnim03Zip", "横幅"],
  coldEnd: ["冷启分享终态", "bannerShareAnimZip", "横幅"],
  reflow: ["回流主卡", "ReflowBigCardMainVideo", "回流视频封面"],
};
export function withMotions(data: ReviewPackage | undefined, wheel: boolean, draft: MotionDraft) {
  if (!data) return;
  return { ...data, groups: data.groups.map(group => ({ ...group, scenes: group.scenes.map(scene => {
    const slot = wheel && wheelSlots[scene.id];
    const video = draft[scene.id]?.video;
    if (!slot && !video) return scene;
    const motion = scene.motion ?? { title: slot ? slot[0] : scene.title, note: slot ? slot[1] : "", unavailable: true, file: "" };
    return { ...scene, motion: video ? { ...motion, file: video, unavailable: false, note: draft[scene.id]?.name ? "已上传 · " + draft[scene.id].name : "本地光效预览" } : motion };
  }) })) };
}

// Record a short local light pass over the actual asset, without changing its shape.
export async function recordMotion(scene: ReviewScene, edit?: SceneEdit, variant = 0) {
  const source = scene.images.find(i => !i.unavailable && i.title.includes(wheelSlots[scene.id]?.[2])) ?? scene.preview;
  const image = new Image();
  image.src = edit?.sources?.[source.id]?.replacement ?? assetSource(source);
  await image.decode();
  const video = variant && scene.motion && !scene.motion.unavailable ? document.createElement("video") : null;
  if (video && scene.motion) {
    video.muted = true;
    video.playsInline = true;
    video.src = motionUrl(scene.motion.file);
    await video.play();
    image.width = video.videoWidth;
    image.height = video.videoHeight;
  }
  const duration = video && Number.isFinite(video.duration) ? video.duration * 1000 : 2200;
  const canvas = document.createElement("canvas");
  const ratio = Math.min(1, 720 / Math.max(image.width, image.height));
  const w = canvas.width = Math.max(2, Math.round(image.width * ratio / 2) * 2);
  const h = canvas.height = Math.max(2, Math.round(image.height * ratio / 2) * 2);
  const ctx = canvas.getContext("2d");
  if (!ctx || !canvas.captureStream || !window.MediaRecorder) throw Error("unsupported");
  const stream = canvas.captureStream(24);
  try {
    const recorder = new MediaRecorder(stream, { videoBitsPerSecond: 1400000 });
    const chunks: Blob[] = [];
    return await new Promise<string>((resolve, reject) => {
      recorder.ondataavailable = event => chunks.push(event.data);
      recorder.onerror = () => reject(Error("record"));
      recorder.onstop = () => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(Error("read"));
        if (!chunks.some(c => c.size)) return reject(Error("empty"));
        reader.readAsDataURL(new Blob(chunks, { type: recorder.mimeType.split(";")[0] }));
      };
      recorder.start();
      const start = performance.now();
      const draw = () => {
        const t = Math.min(1, (performance.now() - start) / duration);
        ctx.fillStyle = "#24211f";
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(video ?? image, 0, 0, w, h);
        const x = w * (-.6 + (variant%2 ? 1-t : t) * 2);
        const glow = ctx.createLinearGradient(x, 0, x + .4*w, h*.09);
        glow.addColorStop(0, "#fff0");
        glow.addColorStop(.5, ["#fff6cf59","#ffe2b876","#c8edff66"][variant%3]);
        glow.addColorStop(1, "#fff0");
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = "#fff9db";
        for (let i = 1; i <= 18; i++) {
          const px = ((i+variant)*.618 % 1)*w;
          const py = ((i*.37 % 1)*.76 + .2 - t*.12)*h;
          const r = Math.min(w,h)*.018*Math.sin(t*Math.PI)*Math.max(0, Math.sin(i+t*10));
          ctx.beginPath();
          for(let j=0;j<8;j++) {
            const radius = j%2 ? r*.21 : r;
            ctx.lineTo(px+radius*Math.cos(j*Math.PI/4),py+radius*Math.sin(j*Math.PI/4));
          }
          ctx.fill();
        }
        if (t < 1 && recorder.state === "recording") window.setTimeout(draw, 41);
        else if (recorder.state === "recording") recorder.stop();
      };
      draw();
    });
  } finally { video?.pause(); stream.getTracks().forEach(track => track.stop()); }
}

export type MotionControl = {
  scenes: ReviewScene[];
  draft: MotionDraft;
  busy: string[];
  failed: string[];
  generate: (scenes: ReviewScene[]) => void;
  estimate: string;
  regenerate: (scene: ReviewScene) => void;
  upload: (scene: ReviewScene, file: File) => void;
  uploading?: string;
  notice?: { id: string; text: string };
  approve: (id: string, approved: boolean) => void;
};

export function MotionList({ model, selected, onSelect }: {model: MotionControl; selected?: string; onSelect?: (id:string)=>void}) {
  const { scenes, busy, failed, draft } = model;
  const missing = scenes.filter(s=>s.motion?.unavailable);
  const ready = scenes.length - missing.length;
  const approved = scenes.filter(s=>draft[s.id]?.approved).length;
  const ordered = scenes.filter(s=>s.id === selected).concat(scenes.filter(s=>s.id !== selected));
  return <section className={styles.motionList} aria-label="动效审核">
    <header><strong aria-live="polite">已就绪 {ready}/{scenes.length} · 已通过 {approved}</strong>
      {missing.length > 0 && <button className={styles.primary} disabled={!!busy.length} onClick={()=>model.generate(missing)}>
        {model.uploading ? "读取视频中…" : busy.length ? "生成中…" : "生成动效 · " + missing.length}</button>}
    </header>
    <small>每批动效预计约 {model.estimate}。可上传 MP4、WebM 或 MOV，单个最大 50 MB。</small>
    {missing.length > 0 && <small>使用本地素材生成扫光和星光预览，保留已有视频。</small>}
    {selected && !scenes.some(s=>s.id===selected) && <small>当前场景无独立动效，以下为其他场景。</small>}
    <div>{ordered.map(s=>{
      const motion = s.motion!;
      const approved = draft[s.id]?.approved;
      return <article key={s.id} data-current={selected===s.id}>
        <div className={styles.motionName}><strong>{motion.title}</strong>
          <span data-approved={!!approved}>{model.uploading===s.id ? "读取中…" : failed.includes(s.id) ? "生成失败" : busy.includes(s.id) ? "生成中…" : motion.unavailable ? "待生成" : approved ? "已通过" : "待审核"}</span>
        </div>
        {(!motion.unavailable || motion.note) && <small>{motion.note}</small>}
        {!motion.unavailable && <video controls muted playsInline preload="metadata" aria-label={motion.title} src={motionUrl(motion.file)} />}
        <div className={styles.motionFiles}><MotionFiles scene={s} model={model}/></div>
        {model.notice?.id === s.id && <small role="status">{model.notice.text}</small>}
        <header>
          {onSelect && s.id !== selected && <button className={styles.utility} onClick={()=>onSelect(s.id)}>定位</button>}
          {motion.unavailable && <button className={styles.utility} disabled={!!busy.length} onClick={()=>model.generate([s])}>{failed.includes(s.id) ? "重试" : "单独生成"}</button>}
          {!motion.unavailable && <button className={styles.utility} disabled={!!busy.length} onClick={()=>model.regenerate(s)}>重新生成</button>}
          {!motion.unavailable && <button className={approved ? styles.utility : styles.primary} disabled={busy.includes(s.id)} onClick={()=>model.approve(s.id,!approved)}>{approved ? "撤回通过" : "审核通过"}</button>}
        </header>
      </article>;
    })}</div>
  </section>;
}

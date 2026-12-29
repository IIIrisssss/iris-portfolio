import { TurntableAssetIcon } from "./TurntableAssetIcon";
import type { MotionControl } from "./TurntableMotion";
import type { ReviewScene } from "./TurntableReviewData";
import styles from "./TurntableWorkbench.module.css";

export function motionUrl(file: string) {
  return file.startsWith("data:video/") ? file : "/api/turntable-preview/" + encodeURIComponent(file);
}

export function motionPreviewUrl(file: string) {
  const transparent = /^review-motion-(?:(?:jp-wheel-)?(?:main|cold[123])|(?:jp-scan-)?feed)\.mp4$/.test(file);
  return motionUrl(transparent || file === "review-motion-br-reflow-v5-current.mp4" ? file.replace(/\.mp4$/, "-overlay.webm") : file);
}

const formats = ["video/mp4", "video/webm", "video/quicktime"];

export async function readMotion(file: File) {
  if (!formats.includes(file.type) || !file.size) throw Error("请选择 MP4、WebM 或 MOV 视频");
  if (file.size > 50 * 1024 * 1024) throw Error("请选择 50 MB 以内的视频");
  const url = URL.createObjectURL(file);
  const video = document.createElement("video");
  try {
    await new Promise<void>((resolve,reject) => {
      const fail = () => reject(Error("浏览器无法播放这个文件，请换用 H.264 MP4 或 WebM 视频"));
      const timer = window.setTimeout(fail, 15000);
      video.onerror = () => { clearTimeout(timer); fail(); };
      video.onloadeddata = () => {
        clearTimeout(timer);
        if (!video.videoWidth || !video.videoHeight || video.error) fail();
        else resolve();
      };
      video.muted = true;
      video.playsInline = true;
      video.preload = "auto";
      video.src = url;
    });
  } finally {
    video.onloadeddata = video.onerror = null;
    video.removeAttribute("src");
    video.load();
    URL.revokeObjectURL(url);
  }
  return new Promise<string>((resolve,reject)=>{
    const reader = new FileReader();
    reader.onload = ()=>resolve(String(reader.result));
    reader.onerror = ()=>reject(Error("视频读取失败"));
    reader.readAsDataURL(file);
  });
}

// A data URI can exceed a browser's download URL limit. Keep the link short
// while downloading the exact bytes from the local upload or recording.
function downloadLocalVideo(link: HTMLAnchorElement, file: string) {
  const comma = file.indexOf(",");
  const type = file.slice(5, file.indexOf(";"));
  const chunks: Uint8Array<ArrayBuffer>[] = [];
  const block = 65536;
  for (let i = comma + 1; i < file.length; i += block) {
    const raw = atob(file.slice(i, i + block));
    const part = new Uint8Array(raw.length);
    for (let n = 0; n < raw.length; n++) part[n] = raw.charCodeAt(n);
    chunks.push(part);
  }
  const url = URL.createObjectURL(new Blob(chunks, {type}));
  link.href = url;
  window.setTimeout(() => {
    if (link.href === url) link.href = file;
    URL.revokeObjectURL(url);
  }, 30000);
}

export function MotionFiles({scene, model, compact = false}: {scene: ReviewScene; model: MotionControl; compact?: boolean}) {
  const motion = scene.motion;
  if (!motion) return null;
  const ready = !motion.unavailable;
  const action = ready ? "上传替换动效" : "上传动效";
  const disabled = !!model.busy.length || !model.imageReviews.get(scene.id)?.confirmed;
  const ext = (motion.file.startsWith("data:video/webm") || motion.file.endsWith(".webm")) ? "webm" : motion.file.startsWith("data:video/quicktime") ? "mov":"mp4";
  const name = model.draft[scene.id]?.name ?? motion.title + "." + (motion.archive ? "zip" : ext);
  return <>
    <label className={styles.uploadMotion} title={action + " · MP4、WebM、MOV，最大 50 MB"}>
      <TurntableAssetIcon name="upload" />{!compact && (ready ? "上传替换" : "上传视频")}
      <input className={styles.srOnly} type="file" aria-label={action+" "+motion.title} disabled={disabled}
        accept={formats.join(",")} onChange={e=>{
          const file = e.currentTarget.files?.[0];
          e.currentTarget.value = "";
          if(file) model.upload(scene,file);
        }} />
    </label>
    {ready && <a className={styles.downloadMotion} title="下载动效" aria-label={"下载动效 "+motion.title}
      download={name} href={motionUrl(motion.archive ?? motion.file)}
      onClick={event=>{ if (motion.file.startsWith("data:video/")) downloadLocalVideo(event.currentTarget, motion.file); }}><TurntableAssetIcon name="download"/>{!compact && "下载"}</a>}
  </>;
}

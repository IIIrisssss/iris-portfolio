import { createPortal } from "react-dom";
import { TurntableAssetIcon } from "./TurntableAssetIcon";
import { TurntableModeSwitch } from "./TurntableModeSwitch";
import { useEffect, useRef, useState, type CSSProperties, type Dispatch, type ReactNode, type SetStateAction } from "react";
import { TurntableReviewPreview } from "./TurntableReviewPreview";
import { MotionFiles, motionUrl, motionPreviewUrl } from "./TurntableMotionFiles";
export { motionUrl, motionPreviewUrl };
import type { ReviewPackage, ReviewScene } from "./TurntableReviewData";
import { Artwork, assetSource } from "./TurntableWorkbenchAssets";
import type { SceneEdit } from "./TurntableSceneEdit";
import styles from "./TurntableWorkbench.module.css";

export type MotionDraft = Record<string, { video?: string; name?: string; version?: number; approved?: boolean; confirmedImages?: string; videoImages?: string }>;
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
    // Some campaigns share the last cold-start banner with the final state.
    const slot = wheel && (!data.motionSlots || data.motionSlots.includes(scene.id)) && wheelSlots[scene.id];
    const video = draft[scene.id]?.video;
    if (!slot && !video) return scene;
    const motion = scene.motion ?? { title: slot ? slot[0] : scene.title, note: slot ? slot[1] : "", unavailable: true, file: "" };
    return { ...scene, motion: video ? { ...motion, file: video, archive: undefined, unavailable: false, note: draft[scene.id]?.name ? "已上传 · " + draft[scene.id].name : "本地光效预览" } : motion };
  }) })) };
}

const motionImageKeys: Record<string, string> = {
  main: "IPImage",
  gift: "GiftOpeningGiftCoverBeforeOpenImage",
  cold1: "BannerAnim01Image",
  cold2: "BannerAnim02Image",
  cold3: "BannerAnim03Image",
  coldEnd: "BannerAnim03Image",
  reflow: "ReflowBigCardVideoPoster",
};

export function motionImageInputs(scene: ReviewScene, scenes: ReviewScene[]) {
  const key = motionImageKeys[scene.id];
  const primary = scene.images.find(image => image.key === key)
    ?? (scene.id === "feed" ? scene.images.find(image => /animation[._]cover_image$/.test(image.key)) : undefined);
  const inputs = (primary ? [primary] : scene.images.filter(image => !image.fixed && !image.unavailable))
    .map(image => ({ scene, image }));
  if (!inputs.length) inputs.push({ scene, image: { ...scene.preview, key: "" } });
  if (scene.id === "gift") {
    const opened = scenes.find(item => item.id === "opened");
    const image = opened?.images.find(item => item.key === "GiftOpeningGiftCoverAfterOpenImage");
    if (opened && image) inputs.push({ scene: opened, image });
  }
  return inputs;
}

function imageEdits({ scene, image }: ReturnType<typeof motionImageInputs>[number]) {
  const edit = scene.currentEdit;
  const source = edit?.sources?.[image.id] ?? (image.id === scene.preview.id ? edit : undefined);
  return {
    sceneReplacement: edit?.replacement,
    replacement: source?.replacement,
    x: source?.x || undefined,
    y: source?.y || undefined,
    scale: source?.scale === 100 ? undefined : source?.scale,
    composition: source?.composition,
  };
}

export function applyMotionImageReview(data: ReviewPackage | undefined, draft: MotionDraft) {
  const scenes = data?.groups.flatMap(group => group.scenes) ?? [];
  const reviews = new Map(scenes.filter(scene => scene.motion).map(scene => {
    const motion = scene.motion!;
    const entry = draft[scene.id];
    const inputs = motionImageInputs(scene, scenes);
    const available = (scene.id !== "gift" || inputs.length === 2) &&
      inputs.every(({scene: owner, image}) => !image.unavailable || !!owner.currentEdit?.sources?.[image.id]?.replacement);
    const signature = JSON.stringify(inputs.map(input => [input.image.id, input.image.src ?? "", imageEdits(input)]));
    const edited = inputs.some(input => Object.values(imageEdits(input)).some(value => value !== undefined));
    const stale = entry?.videoImages ? entry.videoImages !== signature : !!entry?.video || edited;
    const confirmed = available && entry?.confirmedImages === signature;
    if (stale || !confirmed) scene.motion = { ...motion, unavailable: true, stale };
    return [scene.id, { inputs, signature, available, confirmed }] as const;
  }));
  return reviews;
}

export type MotionImageReviews = ReturnType<typeof applyMotionImageReview>;

// Record a short local light pass over the actual asset, without changing its shape.
export async function recordMotion(scene: ReviewScene, edit?: SceneEdit, variant = 0, inputs = motionImageInputs(scene, [scene])) {
  const source = inputs[0]?.image ?? scene.preview;
  const image = new Image();
  const sourceEdit = edit?.sources?.[source.id] ?? (source.id === scene.preview.id ? edit : undefined);
  image.src = edit?.replacement ?? sourceEdit?.replacement ?? assetSource(source);
  await image.decode();
  const closingInput = scene.id === "gift" ? inputs[1] : undefined;
  const opened = closingInput ? new Image() : undefined;
  const openedEdit = closingInput?.scene.currentEdit?.sources?.[closingInput.image.id];
  if (opened && closingInput) {
    opened.src = closingInput.scene.currentEdit?.replacement ?? openedEdit?.replacement ?? assetSource(closingInput.image);
    await opened.decode();
  }
  const video = !opened && variant && scene.motion && !scene.motion.unavailable ? document.createElement("video") : null;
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
        if (video) ctx.drawImage(video, 0, 0, w, h);
        else {
          const useOpened = opened && t >= .5;
          const frame = useOpened ? opened : image;
          const frameEdit = useOpened ? openedEdit : sourceEdit;
          const fit = Math.min(w / frame.naturalWidth, h / frame.naturalHeight) * ((frameEdit?.scale ?? 100) / 100);
          const width = frame.naturalWidth * fit;
          const height = frame.naturalHeight * fit;
          ctx.drawImage(frame, (w - width) / 2 + w * (frameEdit?.x ?? 0) / 100,
            (h - height) / 2 + h * (frameEdit?.y ?? 0) / 100, width, height);
        }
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

export function useMotionImagePreparation(setDraft: Dispatch<SetStateAction<MotionDraft>>) {
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  const [preparing, setPreparing] = useState<string[]>([]);

  useEffect(() => {
    const pending = timers.current;
    return () => pending.forEach(clearTimeout);
  }, []);

  function prepare(id: string, signature: string) {
    if (timers.current.has(id)) return;
    setPreparing(previous => [...previous, id]);
    timers.current.set(id, setTimeout(() => {
      timers.current.delete(id);
      setDraft(previous => ({
        ...previous, [id]: { ...previous[id], confirmedImages: signature, approved: false },
      }));
      setPreparing(previous => previous.filter(item => item !== id));
    }, 1200));
  }

  function reset() {
    timers.current.forEach(clearTimeout);
    timers.current.clear();
    setPreparing([]);
  }

  return { preparing, prepare, reset };
}

export type MotionControl = {
  scenes: ReviewScene[];
  imageReviews: MotionImageReviews;
  confirmImages: (id: string) => void;
  preparingImages: string[];
  imageBusy: boolean;
  openImage: (image: ReviewScene["preview"]) => void;
  replaceImage: (image: ReviewScene["preview"], file: File) => Promise<boolean>;
  regenerateImage: (image: ReviewScene["preview"]) => void;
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

type SceneMotion = NonNullable<ReviewScene["motion"]>;

function SoloPreview({ motion, sceneId, playButton, toggle, loop }: {
  motion: SceneMotion; sceneId: string; playButton: ReactNode; toggle: () => void; loop: boolean;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [expanded, setExpanded] = useState(false);
  const [duration, setDuration] = useState(0);
  const [time, setTime] = useState(0);
  useEffect(() => {
    const sync = () => setExpanded(document.fullscreenElement === panel.current);
    document.addEventListener("fullscreenchange", sync);
    return () => document.removeEventListener("fullscreenchange", sync);
  }, []);
  const clock = (t: number) => Math.floor(t / 60) + ":" + String(Math.floor(t % 60)).padStart(2, "0");
  return <div className={styles.soloPanel} ref={panel}>
    <div className={styles.soloStage}>
      <video ref={video} className={styles.motionStandalone} data-motion-preview={sceneId}
        src={motionPreviewUrl(motion.file)} muted playsInline loop={loop} preload="metadata"
        aria-label={motion.title} onClick={toggle}
        onDurationChange={e => setDuration(Number.isFinite(e.currentTarget.duration) ? e.currentTarget.duration : 0)}
        onTimeUpdate={e => setTime(e.currentTarget.currentTime)} />
    </div>
    <div className={styles.soloControls}>
      {expanded && playButton}
      <input type="range" min="0" max={duration} step="0.01" value={time} disabled={!duration}
        style={{ "--played": (duration ? time / duration * 100 : 0) + "%" } as CSSProperties}
        aria-label={motion.title + "播放进度"} aria-valuetext={clock(time) + " / " + clock(duration)}
        onChange={e => {
          const t = e.currentTarget.valueAsNumber;
          if (video.current) video.current.currentTime = t;
          setTime(t);
        }} />
      <span>{clock(time)} / {clock(duration)}</span>
      {typeof document !== "undefined" && document.fullscreenEnabled && <button type="button" aria-label={expanded ? "退出全屏" : "全屏查看动效"}
        onClick={() => void (expanded ? document.exitFullscreen() : panel.current?.requestFullscreen())?.catch(() => video.current?.requestFullscreen?.().catch(() => {}))}>
        <svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d={expanded ? "M3 7h4V3m6 0v4h4M3 13h4v4m6 0v-4h4" : "M3 7V3h4m6 0h4v4M3 13v4h4m6 0h4v-4"} />
        </svg>
      </button>}
    </div>
  </div>;
}

export function MotionScenePlayer({ motion, children, controls, standalone, active = true, loop = true }: {
  motion: SceneMotion;
  controls?: HTMLElement | null;
  standalone?: string;
  loop?: boolean;
  active?: boolean;
  children?: (playingMotion?: SceneMotion) => ReactNode;
}) {
  const container = useRef<HTMLDivElement>(null);
  const [showVideo, setShowVideo] = useState(false);
  const [status, setStatus] = useState<"idle" | "loading" | "playing" | "paused" | "error">("idle");

  // The two views mount different video elements but share a playback position and intent.
  const playback = useRef({ paused: false, time: 0 });
  useEffect(() => {
    const video = container.current?.querySelector<HTMLVideoElement>("video[data-motion-preview]");
    if (!video || !active) return;
    const state = playback.current;
    let disposed = false;
    video.muted = true;
    video.loop = loop;
    const restore = () => {
      if (state.time && state.time < video.duration) video.currentTime = state.time;
      if (state.paused) {
        setStatus("paused");
        setShowVideo(true);
      }
    };
    if (video.readyState >= 1) restore();
    else video.addEventListener("loadedmetadata", restore, { once: true });
    if (!state.paused) {
      setStatus("loading");
      void video.play().catch(error => {
        if (!disposed && !state.paused && error.name !== "AbortError")
          setStatus(error.name === "NotAllowedError" ? "paused" : "error");
      });
    }
    return () => {
      disposed = true;
      video.removeEventListener("loadedmetadata", restore);
      if (video.readyState >= 1) state.time = video.currentTime;
      video.pause();
    };
  }, [active, standalone, loop, motion.file]);

  function toggle() {
    const video = container.current?.querySelector<HTMLVideoElement>("video[data-motion-preview]");
    if (!video) { setStatus("error"); return; }
    if (!video.paused) {
      playback.current.paused = true;
      video.pause();
    }
    else {
      playback.current.paused = false;
      if (video.error) video.load();
      setStatus("loading");
      void video.play().catch(error => { if (error.name !== "AbortError") setStatus("error"); });
    }
  }

  const playButton = <button type="button" className={styles.motionPlay} data-toolbar={!!controls}
    title={status === "loading" ? "加载中，点击暂停" : status === "playing" ? "暂停" : "播放"}
    aria-label={status === "playing" ? "暂停场景动效" : status === "loading" ? "正在加载动效" : "播放场景动效"}
    onClick={toggle}>
    {status === "loading" ? <span className={styles.motionSpinner} aria-hidden="true" /> :
      <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true">
        {status === "playing" ? <path d="M7 5h3v14H7zm7 0h3v14h-3z" /> : <path d="M8 5.8a.8.8 0 0 1 1.2-.7l10.1 6.2a.8.8 0 0 1 0 1.4L9.2 18.9a.8.8 0 0 1-1.2-.7Z" transform="translate(-.8 0)" />}
      </svg>}
  </button>;

  return <div ref={container} className={styles.motionPlayer}
    onPlayingCapture={() => { setShowVideo(true); setStatus("playing"); }}
    onWaitingCapture={event => {
      if (event.target instanceof HTMLVideoElement && !event.target.paused) setStatus("loading");
    }}
    onPauseCapture={e => { if (e.target instanceof HTMLVideoElement && e.target.paused) setStatus("paused"); }}
    onErrorCapture={event => {
      if (event.target instanceof HTMLVideoElement) { setShowVideo(false); setStatus("error"); }
    }}>
    {standalone ? <SoloPreview motion={motion} sceneId={standalone} playButton={playButton} toggle={toggle} loop={loop} /> : children && <div className={styles.motionPlaybackLayers}>
      <div aria-hidden={showVideo}>{children()}</div>
      <div data-visible={showVideo} aria-hidden={!showVideo}>{children(motion)}</div>
    </div>}
    {controls === undefined ? playButton : controls && createPortal(playButton, controls)}
    {status === "error" && <small className={styles.motionPlaybackError} role="status">加载失败，点击重试</small>}
  </div>;
}

function MotionCardPreview({ scene, motion, active }: { scene: ReviewScene; motion: SceneMotion; active: boolean }) {
  const [isolated, setIsolated] = useState(false);

  const [toolbar, setToolbar] = useState<HTMLDivElement | null>(null);

  return <div className={styles.motionBody} hidden={!active}>
    <div className={styles.motionCardControls}>
      <div ref={setToolbar} />
      <TurntableModeSwitch label="动效预览方式" value={isolated ? "motion" : "scene"}
        options={[["scene", "手机场景"], ["motion", "单独动效"]]}
        onChange={value => setIsolated(value === "motion")} />
    </div>
    <div className={isolated ? styles.soloPreview : styles.motionScenePreview}>
      <MotionScenePlayer active={active} motion={motion} controls={toolbar} standalone={isolated ? scene.id : undefined}>
        {playingMotion => <TurntableReviewPreview asset={scene.preview} scene={scene} edit={scene.currentEdit} logos={scene.logos ?? {}} motion={playingMotion} manualMotion />}
      </MotionScenePlayer>
    </div>
  </div>;
}

export function MotionList({ model, selected, onSelect, inScene = false }: {model: MotionControl; selected?: string; onSelect?: (id:string)=>void; inScene?: boolean}) {
  const { scenes, busy, failed } = model;
  const [inspectImages, setInspectImages] = useState<Record<string, boolean>>({});
  const missing = scenes.filter(s=>s.motion?.unavailable && model.imageReviews.get(s.id)?.confirmed);
  const ready = scenes.filter(scene => !scene.motion?.unavailable && model.imageReviews.get(scene.id)?.confirmed).length;
  const approved = scenes.filter(scene => !scene.motion?.unavailable && model.imageReviews.get(scene.id)?.confirmed && model.draft[scene.id]?.approved).length;
  const ordered = scenes.filter(s=>s.id === selected).concat(scenes.filter(s=>s.id !== selected));
  return <section className={styles.motionList} aria-label="动效审核">
    <header><strong aria-live="polite">动效审核 <small>就绪 {ready}/{scenes.length}　已确认 {approved}/{scenes.length}</small></strong>
      {missing.length > 0 && <button className={styles.primary} disabled={!!busy.length} onClick={()=>model.generate(missing)}>
        {model.uploading ? "读取视频中…" : busy.length ? "生成中…" : "生成动效 · " + missing.length}</button>}
    </header>
    {missing.length > 0 && <small>每批预计 {model.estimate}</small>}
    {selected && !scenes.some(s=>s.id===selected) && <small>当前场景无动效，以下为其他场景。</small>}
    <div>{ordered.map(s=>{
      const motion = s.motion!;
      const images = model.imageReviews.get(s.id);
      const preparing = model.preparingImages.includes(s.id);
      const confirmed = !motion.unavailable && images?.confirmed && !!model.draft[s.id]?.approved;
      const previewOpen = !inScene && !motion.unavailable && images?.confirmed && !inspectImages[s.id];

      return <article key={s.id} data-motion-card={inScene ? undefined : s.id} data-current={selected===s.id}>
        <div className={styles.motionName}><strong>{motion.title}</strong>
          <span role="status" data-approved={confirmed}>{model.uploading===s.id ? "读取中…" : failed.includes(s.id) ? "生成失败" : busy.includes(s.id) ? "生成中…" : preparing ? "准备预览中…" : motion.stale ? "待重新生成" : !images?.confirmed ? "待确认图片" : motion.unavailable ? "待生成" : confirmed ? "已确认" : "待审核"}</span>
        </div>

        {images && !previewOpen && <div className={styles.motionImageReview}>
          <div className={styles.motionImageGrid} data-pair={images.inputs.length > 1}>
            {images.inputs.map(({scene, image}) => {
              const edit = scene.currentEdit?.replacement ? scene.currentEdit : scene.currentEdit?.sources?.[image.id];
              const current = edit?.replacement ? { ...image, src: edit.replacement } : image;
              const disabled = model.imageBusy || !!busy.length || preparing;
              return <figure key={image.id}>
                <button type="button" className={styles.motionImageZoom} aria-label={`放大查看 ${image.title}`}
                  onClick={() => model.openImage(current)}>
                  <Artwork asset={image} edit={edit}/>
                  <span className={styles.motionZoomIcon}><TurntableAssetIcon name="zoom" /></span>
                </button>
                <div className={styles.motionImageMeta}>
                  <figcaption>{image.title}</figcaption>
                  <div className={styles.motionImageActions}>
                    <label className={styles.motionIcon} title="替换图片" data-disabled={disabled}>
                      <TurntableAssetIcon name="upload" />
                      <input type="file" className={styles.srOnly} aria-label={`替换 ${image.title}`}
                        accept="image/png,image/jpeg,image/webp,image/svg+xml" disabled={disabled}
                        onChange={event => {
                          const file = event.currentTarget.files?.[0];
                          event.currentTarget.value = "";
                          if (file) void model.replaceImage(image, file);
                        }} />
                    </label>
                    <button type="button" className={styles.motionIcon} disabled={disabled} title="重新生图"
                      aria-label={`重新生图 ${image.title}`} onClick={() => model.regenerateImage(current)}>
                      <TurntableAssetIcon name="replay" />
                    </button>
                  </div>
                </div>
              </figure>;
            })}
          </div>
          {!images.available && <small>请补齐动效用图</small>}
        </div>}
        {!inScene && images?.confirmed && !motion.unavailable &&
          <MotionCardPreview key={motion.file} scene={s} motion={motion} active={!!previewOpen} />}

        {model.notice?.id === s.id && <small role="status">{model.notice.text}</small>}
        <footer className={styles.motionFooter} data-preview={!inScene}>
          <div className={styles.motionToolbar}>
            {!inScene && images?.confirmed && !motion.unavailable && <button type="button" className={styles.motionIcon}
              aria-label={previewOpen ? "返回用图" : "返回播放器"} title={previewOpen ? "返回用图" : "返回播放器"}
              onClick={() => setInspectImages(previous => ({ ...previous, [s.id]: !previous[s.id] }))}>
              <TurntableAssetIcon name={previewOpen ? "image" : "view"} />
            </button>}
            {images?.confirmed && <MotionFiles scene={s} model={model} compact />}
            {!motion.unavailable && images?.confirmed && <button type="button" className={styles.motionIcon}
              title="重新生成动效" aria-label="重新生成动效" disabled={!!busy.length}
              onClick={()=>model.regenerate(s)}><TurntableAssetIcon name="replay" /></button>}
            {!motion.unavailable && <span className={styles.motionQc} title="AI 质检已通过" aria-label="AI 质检已通过">
              <TurntableAssetIcon name="verified" />
            </span>}
            {onSelect && s.id !== selected && <button type="button" className={styles.motionIcon} title="定位" aria-label="定位"
              onClick={()=>onSelect(s.id)}><TurntableAssetIcon name="locate" /></button>}
          </div>
          {!images?.confirmed && <button type="button" className={styles.primary}
            disabled={!images?.available || model.imageBusy || !!busy.length || preparing}
            onClick={() => { setInspectImages(previous => ({ ...previous, [s.id]: false })); model.confirmImages(s.id); }}>
            {preparing ? <><span className={styles.motionSpinner} aria-hidden="true" />准备中</> : "确认用图"}
          </button>}
          {motion.unavailable && images?.confirmed && <button type="button" className={styles.primary}
            disabled={!!busy.length} onClick={()=>model.generate([s])}>
            {failed.includes(s.id) ? "重试" : motion.stale ? "重新生成" : "生成动效"}
          </button>}
          {!motion.unavailable && images?.confirmed && (previewOpen || inScene) &&
            <button type="button" className={confirmed ? styles.utility : styles.primary} disabled={busy.includes(s.id)}
              onClick={() => model.approve(s.id, !confirmed)}>{confirmed ? "撤回通过" : "审核通过"}</button>}
        </footer>
      </article>;
    })}</div>
  </section>;
}

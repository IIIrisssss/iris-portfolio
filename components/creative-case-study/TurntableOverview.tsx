import { TurntableAssetIcon } from "./TurntableAssetIcon";
import studio from "./TurntableStudio.module.css";
import { memo, useEffect, useRef, useState, type CSSProperties } from "react";
import type { ReviewPackage, ReviewScene } from "./TurntableReviewData";
import type { LogoFiles, SceneEdit } from "./TurntableSceneEdit";
import { TurntableReviewPreview } from "./TurntableReviewPreview";
import styles from "./TurntableOverview.module.css";

const jpScanReflow = {
    file: "review-motion-jp-scan-reflow.mp4", title: "V5 · 进行中动效", note: "",
  };

const SceneTile = memo(function SceneTile({ scene, group, edit, logos, inheritedMotion }: {
  scene: ReviewScene; group: string; edit?: SceneEdit; logos: LogoFiles; inheritedMotion?: ReviewScene["motion"];
}) {
  const tile = useRef<HTMLElement>(null);
  const [near, setNear] = useState(false);
  const [visible, setVisible] = useState(false);
  const [loadedFile, setLoadedFile] = useState<string>();
  const candidate = scene.motion && !scene.motion.unavailable ? scene.motion : inheritedMotion;
  const motion = candidate && !candidate.unavailable ? candidate : undefined;
  const motionFile = motion?.file;

  useEffect(() => {
    if (!tile.current) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setNear(true);
        observer.disconnect();
      }
    }, { rootMargin: "480px 0px" });
    observer.observe(tile.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!motionFile || !tile.current) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) setLoadedFile(motionFile);
      setVisible(entry.isIntersecting);
    });
    observer.observe(tile.current);
    return () => observer.disconnect();
  }, [motionFile]);

  useEffect(() => {
    if (!near || !motionFile || loadedFile !== motionFile) return;
    const video = tile.current?.querySelector("video");
    if (!video) return;
    const syncPlayback = () => {
      if (visible && !document.hidden) void video.play().catch(() => {});
      else video.pause();
    };
    syncPlayback();
    document.addEventListener("visibilitychange", syncPlayback);
    return () => document.removeEventListener("visibilitychange", syncPlayback);
  }, [near, motionFile, loadedFile, visible]);

  return <article ref={tile} className={styles.tile} aria-label={scene.title}>
    {near ? <TurntableReviewPreview scene={scene} asset={scene.preview} edit={edit} logos={logos} className={styles.device}
      motion={motionFile && loadedFile === motionFile ? motion : undefined} manualMotion /> : <div className={styles.device} aria-hidden="true" style={{aspectRatio: "390 / 826"}} />}
    <strong>{scene.title}</strong>
    <small>{group}</small>
  </article>;
});

export function TurntableOverview({ data, edits, logos, back }: {
  data: ReviewPackage;
  edits: Record<string, SceneEdit>;
  logos: LogoFiles;
  back: () => void;
}) {
  const [zoom, setZoom] = useState(100);
  const scenes = data.groups.flatMap(group => group.scenes.map(scene => ({ scene, group: group.title })));
  const thirdColdStart = scenes.find(({ scene }) => scene.id === "cold3" && scene.market === "jp" && !scene.scan)?.scene.motion;
  return <div className={styles.overview} data-overview="">
    <header className={styles.bar}>
      <button type="button" className={studio.backButton} title="返回设计审核" aria-label="返回设计审核" onClick={back}><TurntableAssetIcon name="back" /></button>
      <span>{scenes.length} 个场景</span>
      <div className={styles.zoom} role="group" aria-label="画布缩放">
        <button type="button" aria-label="缩小画布" disabled={zoom <= 60} onClick={() => setZoom(zoom - 20)}>−</button>
        <button type="button" aria-label="恢复画布比例" disabled={zoom === 100} onClick={() => setZoom(100)}>{zoom}%</button>
        <button type="button" aria-label="放大画布" disabled={zoom >= 240} onClick={() => setZoom(zoom + 20)}>+</button>
      </div>
    </header>
    <div className={styles.board} tabIndex={0} aria-label="全场景画布">
      <div className={styles.grid} style={{ "--scene-width": `${11.4 * zoom / 100}rem` } as CSSProperties}>
        {scenes.map(({ scene, group }) =>
          <SceneTile key={scene.id} scene={scene} group={group} edit={edits[scene.preview.id]} logos={logos}
            inheritedMotion={scene.id === "cold4" ? thirdColdStart
              : scene.id === "reflow" && scene.market === "jp" && scene.scan ? jpScanReflow : undefined} />
        )}
      </div>
    </div>
  </div>;
}

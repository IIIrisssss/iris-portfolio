"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import type { ReviewScene } from "./TurntableReviewData";
import { assetSource } from "./TurntableWorkbenchAssets";
import { paint } from "./TurntablePackageColors";
import styles from "./TurntableJpTaskPage.module.css";

export function TurntableJpTaskPage({ scene, focus, highlight, layer }: {
  scene: ReviewScene;
  focus?: string;
  highlight?: string;
  layer: (image: ReviewScene["images"][number]) => ReactNode;
}) {
  const viewport = useRef<HTMLDivElement>(null);
  const location = scene.images.find(item => item.id === focus)?.slot ??
    scene.regions?.find(region => highlight && (region.bg === highlight || region.field === highlight))?.box;
  const locationTop = location?.[1];
  const locationHeight = location?.[3];
  const multi = scene.id === "taskMulti";
  const newPage = multi || scene.preview.id.endsWith("-newyear-task");
  const pageId = multi ? `review-page-jp-eoy-${scene.scan ? "scan" : "wheel"}-newyear-task` : scene.preview.id;
  const scrollTop = locationTop ?? (multi ? 382 / 13.02 : undefined);
  const scrollHeight = locationHeight ?? (multi ? 166 / 13.02 : undefined);
  const marker = location && <span key={focus || highlight} data-location-pulse className={styles.marker} aria-hidden="true" data-task-location={focus || highlight}
    style={{left: location[0] + "%", top: location[1] + "%", width: location[2] + "%", height: location[3] + "%"}} />;

  useEffect(() => {
    const element = viewport.current;
    if (!element || scrollTop === undefined || scrollHeight === undefined) return;
    const top = element.scrollHeight * scrollTop / 100;
    const bottom = top + element.scrollHeight * scrollHeight / 100;
    if ((multi && locationTop === undefined) || top < element.scrollTop || bottom > element.scrollTop + element.clientHeight) {
      element.scrollTop = top - element.clientHeight * 0.2;
    }
  }, [scrollTop, scrollHeight, multi, locationTop]);

  if (newPage) {
    const cardContext = multi ? scene : scene.taskCardContext;
    const tone = (key: string, fallback: string) => {
      const selected = scene.changes?.[key] ?? scene.palette?.find(field => field.key === key) ?? cardContext?.palette?.find(field => field.key === key);
      return paint(selected?.value ?? null, key, selected?.opacity) || fallback;
    };
    const start = tone("ProgressBarFinishColor", "#ff8311");
    const end = tone("ProgressBarFinishEndColor", "#ffd647");
    const track = tone("ProgressBarUnfinishColor", "#f8f8f8");
    const field = (suffix: string, fallback: string) => {
      const region = cardContext?.regions?.find(item => item.field === "jpWheelTaskCard" + suffix);
      return region?.value ?? region?.copy ?? fallback;
    };
    const cardBackground = tone("cardBgColor", "#efb01d");
    const sharedCard = !multi && scene.contextImages?.find(image =>
      image.key === "TaskCardImage" && image.id.includes(scene.scan ? "-task-scan-" : "-task-wheel-"));
    const cardImage = multi ? scene.images.find(image => image.key === "TaskCardImage") : sharedCard;
    const otherImages = scene.images.filter(image => image.key !== "TaskCardImage");
    return <div ref={viewport} className={styles.viewport} tabIndex={0} aria-label="日本新年任务页，可上下滚动">
      <div className={styles.sheet} data-figma-task-page style={{background: `url("${assetSource({...scene.preview, id:pageId})}") center / 100% 100% no-repeat`}}>
        {cardContext && <section className={styles.invite} data-live-task-card aria-label="任务入口卡 TaskCard"
          style={{"--task-card-bg":cardBackground,"--task-card-reward":tone("cardRewardColor","#d82e34"),
            "--task-card-btn":tone("cardBtnBgColor","#ffffff"),"--task-card-btn-text":tone("cardBtnTextColor","#b7820d")} as CSSProperties}>
          <small className={styles.timer}>◷ 23:58:38</small>
          <h3>{field("Title", "友達にマイ QR コードをスキャンしてもらうと獲得 最大")}</h3>
          <em>{field("Reward", "2,100,000 円分")}</em><b>{field("Button", "プレイ")}</b>
        </section>}
        {cardImage && <div className={styles.art}>{layer(cardImage)}</div>}
        {otherImages.map(image => {
          if (!image.slot) return null;
          const [x,y,w,h] = image.slot;
          return <div key={image.id} className={styles.art}>
            <span className={styles.artPatch} style={{left:x+"%",top:y+"%",width:w+"%",height:h+"%"}}/>
            {layer(image)}
          </div>;
        })}
        {!multi && <div className={styles.verticalProgress} aria-label="任务页 · 高触达卡 · 纵向进度条" style={{background:track, top: (scene.regions?.[0]?.box[1] ?? 0) + "%"}}>
          <span style={{background:`linear-gradient(90deg, ${start}, ${end})`}}/>
        </div>}
        {marker}
      </div>
    </div>;
  }
  return <div ref={viewport} className={styles.viewport} tabIndex={0} aria-label="日本新年任务页，可上下滚动">
    <div className={styles.sheet}>
      <div className={styles.status}><b>13:13</b><span>‹</span><strong>TikTok<small>Lite</small></strong><em>◆ 3</em></div>
      <section className={styles.balance}>
        <small>獲得ポイント ⓘ</small><h2>2,000 円分 <small>= 🅟 2,000</small></h2><b className={styles.exchange}>交換</b>
        <footer>交換に利用できます</footer>
      </section>
      <section className={styles.invite}>
        <small className={styles.timer}><span aria-hidden="true">◷</span>23:58:38</small>
        <h3>友達にマイ QR コードをスキャンしてもらうと獲得 最大</h3>
        <em>2,100,000 円分</em>
        <b>プレイ</b>
      </section>
      <section className={styles.event}>
        <h2>期間限定イベント</h2>
        <div><h3>ボールを蹴って最大</h3><em>🅟 100,000</em><small>あと200スターで達成</small><b>続ける</b></div>
        <div><h3>ルーレットを回して獲得</h3><em>🅟 100,000</em><small>Ab***gh が獲得</small><b>参加</b></div>
      </section>
      <section className={styles.code}>
        <h3>友達の紹介コードを入力して<br/>最大<em>1,400円分</em>をゲットしよう</h3><b>確定</b><p>コードを入力</p>
      </section>
      <section className={styles.getter}>
        <h3>ポイントゲッター<br/><em>5,500円分</em> 獲得チャンス!</h3><b>参加する</b>
      </section>
      <div className={styles.next}>◷ 47:59:59</div>
      {[...new Map([...scene.images, ...scene.contextImages ?? []].map(image => [image.id, image])).values()].map(image => <div key={image.id} className={styles.art}>{layer(image)}</div>)}
      {marker}
    </div>
  </div>;
}

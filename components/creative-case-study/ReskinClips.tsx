"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { useCaseText } from "./useCaseText";
import s from "./ReskinClips.module.css";

export function ReskinClips() {
  const t = useCaseText();
  const dialog = useRef<HTMLDialogElement>(null);
  const [active, setActive] = useState<number | null>(null);
  const clips = [
    ["concepts", "0:10", t("主视觉选稿", "Key art selection"), t("选定风格和角色参考图，对比三版转盘主视觉。", "Choose style and character references and compare three designs.")],
    ["scenes", "0:12", t("拆图与场景延展", "Scene adaptation"), t("从选定的主视觉拆出背景和角色，查看各场景的延展结果。", "Separate the background and character, then review the adapted scenes.")],
    ["edit-v3", "0:26", t("单图编辑与调色", "Layers and colour"), t("缩放分享图，分层添加日文、白色描边和品牌标识，再调整主页资产卡的底色。", "Resize the share image, add Japanese text and a logo, then adjust the balance card colour on the home screen.")],
    ["overview-v2", "0:17", t("动效审核与全局预览", "Motion and preview"), t("确认动效后，在 23 个场景中对照查看动画和静态页面。", "Approve the animation and review motion alongside static artwork across 23 scenes.")],
  ];
  const selected = active === null ? null : clips[active];

  return (
    <section id="reskin-clips" aria-labelledby="clips-title" className={s.clips}>
      <h3 id="clips-title">{t("功能短片 · 日本新年转盘", "Feature clips · Japan New Year wheel")}</h3>
      <div className={s.grid}>
        {clips.map(([id, time, title], index) => (
          <button type="button" key={id} aria-haspopup="dialog" onClick={() => {
            setActive(index);
            dialog.current?.showModal();
          }}>
            <span className={s.cover}>
              <Image unoptimized src={`/reskin-clips/${id}.jpg`} alt="" width={800} height={500} />
              <span aria-hidden="true">▶　{time}</span>
            </span>
            {title}
          </button>
        ))}
      </div>
      <dialog ref={dialog} className={s.player} aria-label={selected?.[2] ?? t("功能短片","Feature clips")}
        onClose={() => setActive(null)} onClick={e => { if (e.target === e.currentTarget) dialog.current?.close(); }}>
        {selected && active !== null && <div>
          <header>
            <strong>{active+1} / 4　{selected[2]}</strong>
            <button type="button" aria-label={t("关闭视频", "Close video")} onClick={() => dialog.current?.close()}>×</button>
          </header>
          <video key={selected[0]} controls playsInline autoPlay muted aria-label={selected[2]} aria-describedby="clip-description"
            src={`/reskin-clips/${selected[0]}.mp4`} />
          <footer>
            <p id="clip-description">{selected[3]}</p>
            <button type="button" onClick={()=>setActive((active+1)%clips.length)}>
              {active===clips.length-1 ? t("回到第一段", "First clip") : t("下一段", "Next clip")} →
            </button>
          </footer>
        </div>}
      </dialog>
    </section>
  );
}

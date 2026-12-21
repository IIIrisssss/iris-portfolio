"use client";

import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { type CSSProperties, type ReactNode, useEffect, useState } from "react";
import { type CaseText, useCaseText } from "./useCaseText";
import { manualDays, platformDays, qrDays, savedDays, timeReduction, wheelDays } from "./reskinEffort";
import s from "./ReskinComparison.module.css";
import { FeedArtwork, flowViews, ReskinFlow } from "./ReskinFlow";

function archive(name: string) {
  return `/api/turntable-preview/review-image-${name}.webp`;
}

function layers(t: CaseText) {
  return [
    { id: "pagebg01image", name: t("背景", "Backdrop"), note: t("把舞台暗部留给进度和奖励信息。", "The dark area behind the reward panel keeps the numbers readable.") },
    { id: "pagetitleimage", name: t("标题", "Title"), note: t("葡语标题放在两侧导航按钮之间。", "The Portuguese title fits between the navigation controls.") },
    { id: "spinwheelbaseimage", name: t("底座", "Base"), note: t("底座承接盘面，南瓜装饰留在右侧。", "The stand sits behind the wheel, with pumpkins on the right.") },
    { id: "spinwheelimage", name: t("盘面", "Wheel"), note: t("指针朝上，六个奖项各占一个扇区。", "The pointer sits at the top, with one prize in each segment.") },
    { id: "ipimage", name: t("角色", "Character"), note: t("小狗可以搭着盘沿，手里的金币要避开奖项。", "The dog overlaps the rim while the coin stays clear of the prizes.") },
    { id: "buttonimage03image", name: t("主按钮", "Spin button"), note: t("主按钮下方给剩余次数留出一行。", "There’s a line of space below the button for the remaining spins.") },
  ];
}

function WheelScene({ focus, count }: { focus: number; count: number }) {
  const t = useCaseText();
  const files = layers(t);
  return (
    <div className={s.screen} data-playing={count < files.length} role="img" aria-label={t("巴西万圣节转盘主页合成示意", "Brazil Halloween wheel layout study")}>
      {files.map(({ id }, index) => (
        <div key={id} data-layer={id} data-visible={index < count} data-focused={focus === index}
          className={s.layer} aria-hidden="true">
          <Image unoptimized fill src={archive(id)} alt="" />
          {id === "spinwheelimage" && (
            <div className={s.prizes}>
              {["6.000", "2.000", "200", "200", "?", "8.000"].map((amount, i) => (
                <span key={i} style={{transform: `rotate(${30 + 60 * i}deg)`}}>
                  {amount}<Image width={20} height={20} unoptimized src={archive(i === 4 ? "asseticon03image" : "assetareaendasseticon")} alt="" />
                </span>
              ))}
            </div>
          )}
        </div>
      ))}
      <div aria-hidden="true" className={s.fixedUi}>
        <span>‹</span><span>?</span>
        <div><b>44P</b><em>Sacar</em><small>Faltam 33P para sacar</small><i /></div>
        <small>Giros restantes · 3</small>
      </div>
    </div>
  );
}

function Assembly() {
  const t = useCaseText();
  const files = layers(t);
  const [selected, select] = useState(-1);
  const [count, setCount] = useState(files.length);
  const playing = count < files.length;
  const focus = playing ? count - 1 : selected;
  const current = files[focus];

  useEffect(() => {
    if (!playing) return;
    const timer = window.setTimeout(() => setCount(n => n + 1), 1050);
    return () => window.clearTimeout(timer);
  }, [playing, count]);

  return <>
    <header>
      <div>
        <p className={s.kicker}>{t("巴西 · 万圣节转盘", "Brazil · Halloween wheel")}</p>
        <h2 id="compare-title">{t("把六张切图放回转盘页，金币会挡住奖项吗？", "Six assets, one wheel. Does the coin cover a prize?")}</h2>
      </div>
      <button type="button" className={s.action} onClick={() => {
        select(-1);
        setCount(playing ? files.length : 1);
      }}>
        <svg viewBox="0 0 16 16" aria-hidden="true" fill="currentColor">
          <path d={playing ? "M3 3h10v10H3z" : "M3 1.5v13L14 8Z"}/>
        </svg>
        {playing ? t("显示完整页面", "Show full page") : t("播放合成过程", "Play assembly")}
      </button>
    </header>
    <div className={s.assembly}>
      <div className={s.source}>
        <div className={s.caption}><span>Before</span><strong>{t("逐张检查切图", "Check each file")}</strong></div>
        <div className={s.files} role="group" aria-label={t("在预览中定位素材", "Locate artwork on the page")}>
          {files.map(({ id, name }, i) => (
            <button type="button" key={id} data-file={id} aria-pressed={focus === i}
              onClick={() => { setCount(files.length); select(selected === i ? -1 : i); }}>
              <span><Image src={archive(id)} alt="" fill unoptimized /></span>{name}
            </button>
          ))}
        </div>
        <p className={s.hint} aria-live={playing ? "off" : "polite"}>
          {current ? <><b>{current.name}</b>{current.note}</> :
            t("点选切图，在转盘页查看对应位置。", "Select an asset to see where it belongs on the wheel page.")}
        </p>
      </div>
      <div className={s.comp}>
        <div className={s.caption}><span>After</span><strong>{t("在页面里验收", "Review in context")}</strong></div>
        <WheelScene count={count} focus={focus} />
      </div>
    </div>
    <p className={s.note}>{t("我和研发把每张切图对应到固定的素材位。换图时，就能一起检查角色、奖项和按钮之间的关系。", "I mapped each asset to a fixed slot with engineering. With the layers together I can check the character, prizes and controls in context.")}</p>
  </>;
}

function Detail() {
  const t = useCaseText();
  const [split, setSplit] = useState(58);
  const [marked, setMarked] = useState(false);
  const before = t("修改前", "Original");
  const after = t("修改后", "Revised");
  const label = t("拖动分隔线，对比开盖图修改前后", "Drag to compare the original and revised open boxes");
  return <>
    <header>
      <div>
        <p className={s.kicker}>{t("日本 · 烟花夜景 · 开盒复测", "Japan · Fireworks · Unboxing review")}</p>
        <h2 id="compare-title">{t("同一只礼盒，开盖后哪里变了？", "Same box, open lid. What changed?")}</h2>
      </div>
    </header>
    <div className={s.inspection}>
      <div className={s.reference}>
        <Image unoptimized width={1560} height={1280} src={archive("trial-new-jp-before")} alt={t("闭盒图，正面有一个锁孔，右侧是蓝色星星", "Closed box with a single keyhole and a blue star")} />
        <p>{t("闭盒参考图", "Closed box reference")}</p>
        <strong>{t("先看闭盒时的细节。", "Look at the closed box first.")}</strong>
        <p>{t("我用闭盒图作为开盖图的生成参考，再逐一核对两帧里的装饰。", "I used the closed box as the reference for the open one, then checked for continuity.")}</p>
        <button type="button" className={s.action} aria-pressed={marked}
          onClick={() => { setMarked(!marked); if (!marked) setSplit(62); }}>
          <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <circle cx="8.5" cy="8.5" r="6"/><path d="m13 13 5 5"/>
          </svg>
          {marked ? t("隐藏标记", "Hide marks") : t("标出两处变化", "Reveal two changes")}
        </button>
      </div>
      <div className={s.compareBox}>
        <div className={s.endpoints}>
          <button type="button" onClick={() => setSplit(100)} aria-pressed={split === 100}>Before <span>{before}</span></button>
          <button type="button" onClick={() => setSplit(50)} aria-pressed={split === 50}>{t("居中", "Center")}</button>
          <button type="button" onClick={() => setSplit(0)} aria-pressed={split === 0}>After <span>{after}</span></button>
        </div>
        <div className={s.wipe} style={{"--split": split + "%"} as CSSProperties}>
          <Image unoptimized fill src={archive("trial-new-jp-after")} alt={t("修改后的开盖礼盒", "Revised open box")} />
          <div className={s.original}>
            <Image unoptimized fill src={archive("trial-jp-old")} alt={t("修改前的开盖礼盒", "Original open box")} />
          </div>
          {marked && <div className={s.marks} aria-hidden="true"><i>1</i><i>2</i></div>}
          <span className={s.divider} aria-hidden="true">
            <svg viewBox="0 0 30 30" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="m11 10-5 5 5 5m8-10 5 5-5 5" />
            </svg>
          </span>
          <input aria-label={label} aria-valuetext={`${before} ${split}%, ${after} ${100-split}%`} type="range" min="0" max="100"
            value={split} onChange={event => setSplit(event.target.valueAsNumber)} />
        </div>
        <p className={s.legend} aria-live="polite">{marked ?
          t("① 锁孔只随盒盖移动　② 右下角的星星保持蓝色", "① The keyhole stays on the lid. ② The lower star stays blue.") :
          t("左右拖动对比，或点击两侧标签查看整张图。", "Drag to compare or select Before or After for the full image.")}</p>
      </div>
    </div>
  </>;
}

function DayUnits({ days }: { days: number }) {
  return (
    <div className={s.units} aria-hidden="true" style={{ gridTemplateColumns: `repeat(${manualDays}, 1fr)` }}>
      {Array.from({ length: days }, (_, day) => <i key={day} className={day >= wheelDays ? s.qrDay : undefined} />)}
    </div>
  );
}

function Effort() {
  const t = useCaseText();
  return <>
    <header>
      <div>
        <p className={s.kicker}>{t("转盘与扫码助力 · 单人工作量估算", "Prize wheel and QR invites · One designer’s estimate")}</p>
        <h2 id="compare-title">{t(`两套玩法换肤，预计用时缩短 ${timeReduction}`, `An estimated ${timeReduction} less time for both reskins`)}</h2>
      </div>
    </header>
    <div className={s.poster} id="reskin-efficiency">
      <div className={s.graph}>
        <div className={s.bar}>
          <div className={s.caption}><span>Before</span><strong>{t("分开制作", "Separate production")}</strong></div>
          <DayUnits days={manualDays} />
          <p>{t(`转盘 ${wheelDays} 天，扫码助力 ${qrDays} 天。`, `${wheelDays} days for the wheel and ${qrDays} for QR invites.`)}</p>
          <b>{manualDays} <small>{t("天", "days")}</small></b>
        </div>
        <div className={s.bar}>
          <div className={s.caption}><span>After</span><strong>{t("共用主视觉", "Shared key art")}</strong></div>
          <DayUnits days={platformDays} />
          <p>{t("沿用同一套造型和版式规则，包含调整与验收。", "Reuse the character and layout rules, including edits and review.")}</p>
          <b>{platformDays} <small>{t("天", "days")}</small></b>
        </div>
      </div>
      <figure className={s.duo}>
        <FeedArtwork item="wheel" />
        <FeedArtwork item="scan" />
        <figcaption>{t("巴西万圣节 · 同一造型，两种动作", "Halloween in Brazil · One look, two poses")}</figcaption>
      </figure>
    </div>
    <p className={s.note}>{t(`按一位设计师完成两套标准换肤估算，合计节省约 ${savedDays} 个工作日。`, `One designer can save about ${savedDays} working days across the two standard reskins.`)}</p>
  </>;
}

const earlierViews = ["layers", "detail", "time"] as const;

function LocalComparison({ children }: { children: ReactNode }) {
  const t = useCaseText();
  const param = useSearchParams().get("compare");
  const earlier = earlierViews.find(id => id === param);
  const draft = earlier ?? flowViews.find(id => id === param);
  const mode = draft ?? "steps";
  const options = earlier ? earlierViews : flowViews;
  const labels = earlier
    ? [t("A · 页面合成", "A · Assembly"), t("B · 细节对比", "B · Detail"), t("C · 人效对比", "C · Effort")]
    : [t("D · 流程对照", "D · Steps"), t("E · 玩法复用", "E · Reuse"), t("F · 单图返修", "F · Revision")];
  return <>
    <section className={s.compare} id="comparison" aria-labelledby="compare-title">
      {draft && (
        <div className={s.choices} role="group" aria-label={t("切换对比方案", "Compare designs")}>
          {options.map((id, i) => (
            <button key={id} type="button" aria-pressed={mode === id} onClick={() => {
              const url = new URL(window.location.href);
              url.searchParams.set("compare", id);
              window.history.replaceState(null, "", url);
            }}>
              {labels[i]}
            </button>
          ))}
        </div>
      )}
      {mode === "layers" ? <Assembly /> :
        mode === "detail" ? <Detail /> :
        mode === "time" ? <Effort /> : <ReskinFlow view={mode} showExamples />}
    </section>
    {mode !== "time" && children}
  </>;
}

export function ReskinComparison({ local, children }: { local: boolean; children: ReactNode }) {
  if (local) return <LocalComparison>{children}</LocalComparison>;
  return <>
    <section className={s.compare} id="comparison" aria-labelledby="compare-title"><ReskinFlow view="steps" /></section>
    {children}
  </>;
}

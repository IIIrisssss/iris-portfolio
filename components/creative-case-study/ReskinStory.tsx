"use client";

import { useState } from "react";
import { PhoneFrame } from "./TurntablePhonePreview";
import { SceneLayers } from "./TurntableSceneLayers";
import type { ReviewScene } from "./TurntableReviewData";
import { useCaseText } from "./useCaseText";
import scenes from "./reskinStoryScenes.json";
import styles from "./ReskinStory.module.css";

type Example = [keyof typeof scenes, string, string, string, string];

// The task page is a 390 × 1302 sheet inside a 390 × 844 viewport.
function focusArea(name: keyof typeof scenes) {
  if (name === "wheelOg") return {box: scenes.wheelOg.images.find(i => i.key === "ShareImage")!.slot, radius: 1.5};
  if (name === "wheelJpNewYearTask") {
    const scale = scenes.wheelJpNewYearTask.preview.size[1] / 844;
    return {box: [4.1, 29.3702 * scale, 91.8, 12.74962 * scale], radius: 4.1};
  }
  if (name === "wheelMain") return scenes.wheelMain.regions.find(r => r.bg === "AssetAreaCardBgColor");
  // Guide and payout use the underlying wheel layer for dimming.
}

export function Preview({ name, highlight }: { name: keyof typeof scenes; highlight?: boolean }) {
  const area = highlight ? focusArea(name) : undefined;
  const scene = { ...scenes[name], motion: null } as ReviewScene;
  if (scene.id === "guide" || scene.id === "settlement") {
    scene.home = { ...scenes.wheelMain, motion: null } as ReviewScene;
  }
  return <PhoneFrame className={styles.phone}>
    <SceneLayers scene={scene} />
    {area && <span className={styles.focus} style={{
      left: area.box[0]+"%", top: area.box[1]+"%", width: area.box[2]+"%", height: area.box[3]+"%",
      borderRadius: area.radius+"cqw",
    }} />}
  </PhoneFrame>;
}

export function Rhythm({ checks }: { checks?: Record<string, string> }) {
  const translate = useCaseText();
  const t = checks ? (zh: string, _en: string) => zh : translate;
  const [active, setActive] = useState<number | null>(null);
  const levels = [t("弱", "Low"), t("较弱", "Subtle"), t("中", "Medium"), t("强", "High"), t("最强", "Peak")];
  const items: [keyof typeof scenes, string, number, string, string, string][] = [
    ["wheelOg", t("站外分享图", "Share image"), 4,
      t("将金币嵌入转盘奖格，直观呈现抽奖收益。", "Place coins in the prize slots to show what a spin can win."),
      t("强化奖励感知", "Reward visibility"), t("让受邀用户一眼看懂抽奖能赢金币，激发参与意愿。", "Help invitees see the incentive to join at a glance.")],
    ["wheelJpNewYearTask", t("任务页卡片", "Task card"), 2,
      t("保留转盘轮廓和指针，左侧留给任务条件与按钮。", "Keep the wheel and pointer distinct, with room for instructions and the button on the left."),
      t("降低玩法识别成本", "Game recognition"), t("让用户在小尺寸下也能认出转盘，快速定位参与入口。", "Help players recognise the wheel and find the entry point even at a small size.")],
    ["wheelGuide", t("首次引导", "First spin"), 3,
      t("压暗盘面，用手势和提示文案聚焦抽奖按钮。", "Dim the wheel and direct attention to the spin button with a hand cue and a prompt."),
      t("引导首次操作", "First action"), t("明确下一步点击位置，降低新用户首次抽奖的操作门槛。", "Make the next step clear so new players can complete their first spin.")],
    ["wheelMain", t("积分进度条", "Point progress"), 1,
      t("顶部常驻细进度条，明确标注「还差 33P 可兑换」。", "Keep a slim bar at the top and show the 33 points still needed to redeem."),
      t("保持进度可见", "Progress visibility"), t("用户在固定位置就能确认兑换差额，无需中断抽奖。", "Let players check the gap to redemption without interrupting play.")],
    ["wheelSettlement", t("奖励到账", "Payout"), 5,
      t("到账金额居中放大，底部用密集金币烘托奖励规模。", "Enlarge the payout amount and fill the lower screen with coins to convey the size of the reward."),
      t("强化奖励获得感", "Reward satisfaction"), t("让用户明确感知实际收益，放大到账瞬间的正向反馈。", "Make the payout unmistakable and heighten the satisfaction of winning.")],
  ];
  const interaction = (index: number) => ({
    onPointerEnter: (event: React.PointerEvent) => {
      if (event.pointerType === "mouse") setActive(index);
    },
    onPointerLeave: (event: React.PointerEvent) => {
      if (event.pointerType === "mouse") setActive(null);
    },
    onClick: (event: React.MouseEvent) => {
      if (event.detail && window.matchMedia("(hover: hover)").matches) setActive(index);
      else setActive(previous => previous === index ? null : index);
    },
  });
  const plotWidth = items.length * 100;
  const y = (i: number) => 110 - 20 * items[i][2];
  const path = items.map((_,i) => i ? `C${i*100} ${y(i-1)} ${i*100} ${y(i)} ${i*100+50} ${y(i)}` : `M50 ${y(0)}`).join(" ");
  return <section className={styles.story} id="reskin-rhythm" aria-labelledby="reskin-rhythm-title">
    <p className={styles.label}>{t("设计复盘 · 日本新年转盘", "Design reflection · Japan New Year wheel")}</p>
    <h2 id="reskin-rhythm-title">{t("不同阶段的视觉强度与设计取舍", "Visual emphasis at each stage")}</h2>
    <p className={styles.intro}>{t("AI 负责视觉资产的规模化生产，设计师则基于业务目标、用户行为与信息优先级，判断不同场景所需要的视觉强度。", "Before generating variants with AI, I set the visual emphasis for each user goal. I highlight the incentive at entry, keep tasks easy to follow and celebrate the payout.")}</p>
    <div className={styles.key}><strong>{t("视觉强度", "Visual intensity")}</strong><span>{t("五档强度为设计判断，悬停或轻触曲线节点、手机预览查看重点区域", "Five design ratings. Hover over or tap a point or phone to highlight the relevant area.")}</span></div>
    <div className={styles.scroll}>
      <div className={styles.plot} style={{gridTemplateColumns: `repeat(${items.length},minmax(0,1fr))`}} onBlur={e => {if (!e.currentTarget.contains(e.relatedTarget)) setActive(null)}}>
        <svg aria-hidden="true" viewBox={`0 0 ${plotWidth} 100`} preserveAspectRatio="none">
          {[10,30,50,70,90].map(n => <path key={n} d={`M0 ${n}H${plotWidth}`} stroke="var(--reskin-line)" strokeDasharray="2 4" vectorEffect="non-scaling-stroke" />)}
          <path d={path} fill="none" stroke="var(--reskin-accent)" strokeWidth="2" vectorEffect="non-scaling-stroke"/>
        </svg>
        {items.map(([name,title,level,choice,goal,benefit],i) =>
          <div className={styles.column} key={title} data-active={active===i}>
            <div className={styles.heading}>
              <button type="button" style={{top:y(i)}} aria-label={title + " · " + levels[level-1]} aria-pressed={active===i}
                {...interaction(i)}
                onFocus={e => { if (e.currentTarget.matches(":focus-visible")) setActive(i); }}
                onKeyDown={e => { if (e.key === "Escape") setActive(null); }}>
                <span className={styles.point}>{levels[level-1]}</span>
              </button>
              <strong>{title}</strong>
            </div>
            <div className={styles.stage} aria-hidden="true">
              <div className={styles.device}>
                <Preview name={name} highlight />
                <button type="button" className={styles.hit} tabIndex={-1} aria-label={title} {...interaction(i)} />
              </div>
            </div>
            {checks ? <>
              <p><strong>{goal}</strong>{choice}</p>
              <p>验收 · {checks[name]}</p>
            </> : <><p>{choice}</p><p><strong>{goal}</strong>{benefit}</p></>}
          </div>)}
      </div>
    </div>
  </section>;
}

export function ReskinStory({ rules = false }: { rules?: boolean }) {
  const t = useCaseText();
  if (!rules) return <Rhythm />;
  const id = "reskin-rules";
  const fields = [t("保留特征", "Keep"), t("延展要求", "Adapt"), t("验收标准", "Check")];
  const examples: Example[] = [
    ["wheelMain", t("转盘主页", "Prize wheel"), t("红金配色", "Red and gold"), t("招财猫靠边，单独生成盘面。", "Move the cat aside. Generate the wheel separately."), t("指针和奖格无遮挡。", "Keep the pointer and prizes visible.")],
    ["scanQr", t("扫码邀请", "QR invite"), t("舞台框景", "Stage frame"), t("角色分站两侧，中心留给二维码。", "Place the cats on either side of the code."), t("码区四周保留净空。", "Leave a clear margin around the code.")],
    ["scanOg", t("分享卡片", "Share card"), t("新年纹样", "Festive motifs"), t("横版构图，标题居左，角色居右。", "Place the headline on the left and the cat on the right."), t("缩小后标题仍清晰。", "Check the headline at feed size.")],
    ["scanReflow", t("回流封面", "Invite landing"), t("折扇与招财猫", "Fan and cat"), t("插画上移，下方留给奖励和邀请码。", "Move the art up to make room for the reward and code."), t("插画不压住文案。", "Keep artwork clear of the text.")],
    ["scanJpNewYearTask", t("任务入口", "Task entry"), t("扫码动作", "Scanning pose"), t("简化背景，突出手中的手机。", "Simplify the backdrop to bring out the phone."), t("小图也能看清动作。", "Check the pose at thumbnail size.")],
    ["scanSuccess", t("奖励弹窗", "Reward dialog"), t("金币与角色", "Coin and cat"), t("插画收在顶部，金额独立居中。", "Keep the illustration above the centred amount."), t("奖励金额最醒目。", "Make the amount stand out first.")],
  ];
  return (
    <section className={styles.story} id={id} aria-labelledby={id + "-title"}>
      <p className={styles.label}>{t("日本新年 · AI 素材延展", "Japan New Year · AI asset adaptation")}</p>
      <h2 id={id + "-title"}>{t("同一套新年视觉在六个场景中的延展", "One New Year theme across six scenes")}</h2>
      <p className={styles.intro}>{t("我先确定哪些特征要保留，再为每个场景写下 AI 延展要求和验收标准。", "For each screen, I specified what to keep, what AI should change and what to check before delivery.")}</p>
      <div className={styles.grid}>
        <div className={styles.legend} aria-hidden="true">{fields.map(f => <b key={f}>{f}</b>)}</div>
        {examples.map(([name, title, ...values]) => (
          <div key={name} className={styles.example}>
            <h3>{title}</h3>
            <div className={styles.preview}><Preview name={name} /></div>
            <dl>{values.map((v,i) => <div key={fields[i]}><dt>{fields[i]}</dt><dd>{v}</dd></div>)}</dl>
          </div>
        ))}
      </div>
    </section>
  );
}

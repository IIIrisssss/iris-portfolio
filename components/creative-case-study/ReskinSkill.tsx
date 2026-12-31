"use client";

import { useCaseText } from "./useCaseText";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import page from "./AiReskinCaseStudy.module.css";
import workbench from "./TurntableWorkbench.module.css";
import studio from "./TurntableStudio.module.css";
import s from "./ReskinSkill.module.css";

const stepIcons = [
  "M5 4h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-5 3v-3a2 2 0 0 1-1-2V6a2 2 0 0 1 2-2ZM7 9h10M7 13h6",
  "M8 5H6a2 2 0 0 0-2 2v13h16V7a2 2 0 0 0-2-2h-2M8 3h8v4H8zM8 13l3 3 5-5",
  "M21 10a9 9 0 0 0-15-5L3 8m0-5v5h5M3 14a9 9 0 0 0 15 5l3-3m0 5v-5h-5M9 12l2 2 4-4",
  "M3 7h3m6 0h9M3 17h9m6 0h3M12 7a3 3 0 1 1-6 0 3 3 0 1 1 6 0ZM18 17a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z",
];

function getMarketData(t: ReturnType<typeof useCaseText>) {
  const assets = [
    { name: t("开盒前", "Closed box"), file: "giftcoverbeforeopen", source: t("图 1 本国原图 · 图 2 主视觉", "1 · Local artwork / 2 · Key visual") },
    { name: t("开盒后", "Open box"), file: "giftcoverafteropen", source: t("图 1、2 同上", "Same references 1 and 2") },
    { name: t("奖励横幅", "Reward banner"), file: "rewardbannerbackground", source: t("图 1 本国原图 · 图 2 主视觉", "1 · Local artwork / 2 · Key visual") },
  ];

  const markets = [
    { id: "jp", label: t("日本", "Japan"), theme: t("EOY 年末年初", "New Year") },
    { id: "br", label: t("巴西", "Brazil"), theme: t("万圣节", "Halloween") },
    { id: "us", label: t("美国", "US"), theme: t("春日寻宝", "Spring Treasure Hunt") },
  ];
  const alternateMarkets = [
    { id: "new-jp", label: t("日本", "Japan"), theme: t("烟花夜景", "Fireworks") },
    { id: "new-br", label: t("巴西", "Brazil"), theme: t("航海", "Sailing") },
    { id: "new-us", label: t("美国", "US"), theme: t("爱心", "Hearts") },
  ];
  // Recreate the stale prompt with a separate UI layer over the same open box.
  const checks = [
    {
      title: t("第一轮 · 引导手势残留", "Pass 1 · Tap cue still visible"),
      finding: t("第二张原始参考图中，宝箱打开后没有引导手势。生成图却保留了手势，容易让人误以为还要再点一次。我已按参考图调整，只在开盒前显示手势。", "The second reference image shows the open box without a tap cue. The generated image kept the cue, suggesting another tap was needed. I matched the reference by showing the cue only before opening."),
      images: [
        {file:"jp-round3", name:t("手势残留", "Hand still visible"), hand:true},
        {file:"jp-round3", name:t("手势已移除", "Hand removed")},
      ],
    },
    {
      title: t("第二轮 · 锁孔重复", "Pass 2 · Duplicate keyhole"),
      finding: t("再次生成时，手势已消失，但箱身多了一个锁孔。我把锁片固定在箱盖上，箱身前沿保持平整。", "The next run removed the tap cue but added a second keyhole. I anchored the lock to the lid and kept the front rail smooth."),
      images: [
        {file:"jp-old", name:t("双锁孔", "Two keyholes")},
        {file:"jp-round3", name:t("单锁孔", "One keyhole")},
      ],
    },
    {
      coinDetail: true,
      title: t("第三轮 · 金币画风与参考图不符", "Pass 3 · Coin style mismatch"),
      finding: t("日本参考图用深色线条勾出币缘和 P 字，生成图却主要靠高光表现轮廓。我按原图的线条粗细和颜色重新生成了金币。", "The Japanese reference uses dark lines around the rim and the P. The generated coins relied on highlights instead. I regenerated them using the reference line weights and colours."),
      images: [
        {file:"jp-round3", name:t("修复前的金币画风", "Coin style before revision")},
        {file:"new-jp-after", name:t("修复后的金币画风", "Revised coin style")},
      ],
    },
  ];
  return { assets, markets, alternateMarkets, checks };
}

function Sample({file, name, banner=false, hand=false}: {file:string, name:string, banner?:boolean, hand?:boolean}) {
  const t = useCaseText();
  const spring = file.startsWith("us-spring-");
  const url = "/reskin-skill/" + file + (spring && banner ? ".svg" : ".webp");
  const viewer = useRef<HTMLDialogElement>(null);
  const artwork = file === "jp-reward"
    ? <Image unoptimized src="/reskin-skill/jp-reward.png" alt={name} width={320} height={320}/>
    : <Image unoptimized src={url} alt={name} width={banner ? 1400 : spring ? (file.endsWith("before") ? 1385 : 1371) : 1560} height={banner ? 384 : spring ? (file.endsWith("before") ? 1136 : 1147) : file.endsWith("before") || file==="br-after" ? 1280 : 1304}/>;
  const picture = file === "jp-round3" ? <span className={s.handPreview}>
    {artwork}
    {hand && <Image unoptimized src="/reskin-skill/new-jp-before.webp" alt="" width={1560} height={1280}/>}
  </span> : artwork;
  return <>
    <button type="button" className={s.thumbnail} aria-haspopup="dialog" aria-label={t("查看原图 ·", "View original · ") + name}
      onClick={() => viewer.current?.showModal()}>{picture}</button>
    <dialog ref={viewer} className={s.viewer} aria-label={name}
      onClick={event => { if (event.target === event.currentTarget) event.currentTarget.close(); }}>
      <button className={s.dismiss} type="button" onClick={() => viewer.current?.close()}>
        <span aria-hidden="true">×</span> {t("关闭", "Close")}
      </button>
      {picture}
    </dialog>
  </>;
}
function TrialImage({ market, index }: { market: ReturnType<typeof getMarketData>["markets"][number], index: number }) {
  const t = useCaseText();
  const { assets } = getMarketData(t);
  const prefix = market.id === "us" ? "us-spring" : market.id;
  return <Sample key={prefix} file={prefix+"-"+["before","after","banner-gradient"][index]}
    name={market.label+" · "+market.theme+" · "+assets[index].name} banner={index===2}/>;
}

function MarketResults({alternate}: {alternate: boolean}) {
  const t = useCaseText();
  const { markets, alternateMarkets } = getMarketData(t);

  return <div className={s.results} aria-label={t("三个市场的试跑对比", "Trials across three markets")}>
    <div className={s.matrix} aria-live="polite">
      <div><span>{t("市场", "Market")}</span><span>{t("开盒前", "Closed box")}</span><span>{t("开盒后", "Open box")}</span><span>{t("奖励横幅", "Reward banner")}</span></div>
      {(alternate?alternateMarkets:markets).map(m=><div key={m.id}>
        <div><b>{m.label}</b>{m.theme}</div>
        <TrialImage market={m} index={0}/><TrialImage market={m} index={1}/>
        <div className={s.bannerCell}>
          <TrialImage market={m} index={2}/>
        </div>
      </div>)}
    </div>

  </div>;
}

export function ReskinSkill() {
  const t = useCaseText();
  const { assets, alternateMarkets, checks } = getMarketData(t);
  const market = alternateMarkets[0];
  const groups = [
    {
      title: t("新玩法接入", "New game setup"),
      examples: [
        [t("这套玩法有哪些地方能换肤？", "Which parts can change?"), t("对照页面和素材包，标出固定布局和可替换的图层。", "Compare the screens and asset pack to identify fixed layouts and replaceable layers.")],
        [t("还缺哪些参考图？", "Which references are missing?"), t("核对主视觉、角色和奖励图，列出必须补齐的素材。", "Check the key art, character and reward references for missing inputs.")],
        [t("先出一版配置草稿", "Draft the settings"), t("按现有字段整理生成提示词、输入图片和成图去向。", "Map prompts, input images and outputs to the current fields.")],
      ],
    },
    {
      title: t("组件新增与联动", "Components and dependencies"),
      examples: [
        [t("给转盘加一组开盒素材", "Add a gift box to the wheel"), t("先确定闭盒图，再用它生成开盒图，保持箱身一致。", "Use the approved closed box as a reference for the open frame.")],
        [t("这批弹窗能一起做吗？", "Can we adapt these dialogs together?"), t("统一确认共用元素，单独标出尺寸和裁切要求不同的图。", "Confirm shared elements once and flag differences in size or cropping.")],
        [t("换图时，颜色能一起改吗？", "Can the colours change with the artwork?"), t("更新 AI 颜色配置，逐项指定从参考图取色、从候选色中选取或沿用原值。", "Update each AI colour setting to sample a reference image, choose from a palette or keep the original value.")],
      ],
    },
    {
      title: t("试跑与验收", "Testing and review"),
      examples: [
        [t("开盖时锁孔多了一个", "A second keyhole appears"), t("对照首尾帧，核对实际传入的参考图和生成顺序。", "Compare both frames and check the actual references and generation order.")],
        [t("只修开盒图，保留其他素材", "Fix only the open box"), t("获准试跑后，修正出错的规则，复测箱身、装饰和透明边缘。", "With approval, fix the faulty rule and retest the box, trim and transparent edges.")],
        [t("下次怎么避免同样的问题？", "How can we prevent a repeat?"), t("记录验证过的规则和适用范围，下次遇到同类素材再复用。", "Save verified rules with their scope and reuse them on matching assets.")],
      ],
    },
  ];

  const stages = [
    t("提出需求", "Request"), t("确认方案", "Plan"),
    t("自动复测", "Retest"), t("更新配置", "Apply"),
  ];
  const fields = ["GiftOpeningGiftCoverBeforeOpenImage", "GiftOpeningGiftCoverAfterOpenImage", "GiftOpeningRewardBannerBackgroundImage"];
  const dialogue = [
    [
      t("转盘新增了开盒前、开盒后和奖励横幅三个字段。帮我补齐生图提示词。", "We added fields for the closed box, open box and reward banner. Can you write the prompts?"),
      t("目前两张图独立生成，箱体细节可能不一致。请研发增加生成依赖，让开盒图引用闭盒成图。", "The two images are generated independently, so the box details may differ. Please ask engineering to add a dependency so the open box uses the closed box as a reference."),
      t("研发已添加依赖，请核对配置。", "Engineering has added the dependency. Please verify the settings."),
      t("已确认。生成开盒图时，系统会将闭盒成图作为第 4 张参考图。", "Verified. The closed box is now the fourth reference image for the open box."),
    ],
    [
      t("奖励横幅只配置了背景图。页面叠加的文字用什么颜色？", "The reward banner settings only include a background image. What colour is the text over it?"),
      t("白字。", "White."),
      t("为保证白字清晰，我会从主视觉中提取深色，生成渐变底图，文字区域保持足够的对比度。用哪个主题试跑？", "I’ll sample dark tones from the key art for a gradient that keeps the white text legible. Which theme should I test?"),
      t("用日本的烟花夜景。", "Use Japan’s fireworks theme."),
      t("已选用日本烟花夜景主题。我会按预设规则自动复测三轮，先检查开盒后是否还显示点击手势。", "Japan’s fireworks theme is selected. I’ll automatically run the three built-in checks, starting with the tap cue after opening."),
    ],
    checks.map(check => check.title),
    [
      t("三轮复测完成。手势只在开盒前出现，锁孔只在箱盖上，金币的描边也更接近日本参考图。请确认这版修复稿。", "All three checks are complete. The tap cue appears only before opening, the lock is on the lid and the coin outlines now more closely match the Japanese reference. Please review the corrected artwork."),
      t("这版可以。只更新开盒前后的提示词，横幅沿用原配置。", "Looks good. Update just the two box prompts and keep the existing banner."),
      t("已核对两个字段。现在发布，还是先存草稿？", "Both fields are verified. Publish now or keep the draft?"),
    ],
  ];
  const player = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState({step:0, line:0});
  const { step, line } = position;
  const [paused, setPaused] = useState(false);
  const [visible, setVisible] = useState(false);
  const [alternate,setAlternate] = useState(true);
  const [comparison, setComparison] = useState(false);
  const [decision, setDecision] = useState<"draft" | "publish" | null>(null);
  const lastLine = line === dialogue[step].length - 1;
  const finished = step === 3 && lastLine;

  useEffect(() => {
    const node = player.current;
    if (!node) return;
    let inView = false;
    const update = () => setVisible(inView && !document.hidden);
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting && entry.intersectionRatio >= .35;
      update();
    }, {rootMargin:"-10% 0px -10% 0px", threshold:0.35});
    observer.observe(node.querySelector("[data-chat]") ?? node);
    document.addEventListener("visibilitychange", update);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", update);
    };
  }, []);

  useEffect(() => {
    if (!visible || paused || finished) return;
    const timer = window.setTimeout(() => {
      setPosition(lastLine ? {step: step+1, line:0} : {step, line:line+1});
    }, step === 2 ? 6000 : lastLine || step === 1 ? 4500 : 3400);
    return () => window.clearTimeout(timer);
  }, [visible, paused, finished, lastLine, step, line]);

  function seek(target: number, at = dialogue[target].length - 1) {
    setPaused(true);
    setComparison(false);
    setAlternate(true);
    setDecision(null);
    setPosition({step:target, line:at});
  }

  function replay() {
    seek(0,0);
    setPaused(false);
  }

  return (
    <section id="reskin-skill" className={page.board} aria-labelledby="skill-title">
      <header className={page.boardIntro}>
        <p className={page.boardKicker}>{t("设计规则复用", "Reusable design rules")}</p>
        <h2 id="skill-title">{t("换肤 Skill", "Reskin Skill")}</h2>
        <p className={page.boardDescription}>{t("我把设计师的换肤经验写成可复用的规则，让 AI 识别可替换的素材、保留固定布局，并在交付前检查画面。", "I turned recurring design decisions into rules for what can change, what must stay consistent and what to check before handoff.")}</p>
      </header>
      <div className={s.capabilities}>
        <div className={s.groups}>
          {groups.map(({title,examples}) => (
            <section key={title}>
              <h3>{title}</h3>
              <dl>
                {examples.map(([request, rule]) => (
                  <div key={request}>
                    <dt>{request.replace(/[。.]$/, "")}</dt>
                    <dd>{rule}</dd>
                  </div>
                ))}
              </dl>
            </section>
          ))}
        </div>
      </div>
      <div className={`${studio.theme} ${s.heading}`}>
        <h3 className={s.example}>{t("应用案例 · 为转盘新增开盒组件", "Case study · Adding a gift box to the wheel")}</h3>
        <span>{t("历史案例改编 · 模拟演示", "Adapted from past work · Simulation")}</span>
      </div>
      <div ref={player} className={`${studio.theme} ${s.demo}`}
        onClickCapture={event => {
          if ((event.target as Element).closest('[aria-haspopup="dialog"]')) setPaused(true);
        }}>
        <div className={s.toolbar}>
          <ol className={s.steps} aria-label={t("演示步骤", "Demo steps")}>
            {stages.map((label,i) => <li key={label}>
              <button type="button" aria-current={i === step ? "step" : undefined}
                onClick={() => seek(i)}>
                <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d={stepIcons[i]}/>
                </svg>
                {label}
              </button>
            </li>)}
          </ol>
        </div>
        <div className={s.body}>
          <div className={s.chat} translate="no" data-chat="" aria-live="polite" aria-relevant="additions">
            {step === 2 ? <>
              <strong>{t("换肤 Skill · 三轮自动复测", "Reskin Skill · Three automatic test passes")}</strong>
              {dialogue[2].map((title,i) => (
                <button className={s.pass} type="button" key={title} aria-pressed={line===i} onClick={()=>seek(2,i)}>
                  <b>{title}</b>
                  <span>{i<=line || paused ? checks[i].finding : t("查看本轮记录", "View pass")}</span>
                </button>
              ))}
            </> : dialogue[step].slice(0,line+1).map((message,i)=>{
              const designer = step===0 ? i%2===0 : i%2===1;
              return <div className={s.message} data-designer={designer} key={step+"-"+i}>
                <b>{designer ? t("设计师", "Designer") : t("换肤 Skill", "Reskin Skill")}</b>
                <p>{message}</p>
              </div>;
            })}
            {finished && (decision ? <div className={s.answer} role="status">
              <b>{decision==="publish" ? t("模拟发布完成 · 2 项配置", "Simulated publication · 2 settings") : t("演示结束 · 仅保留草稿", "Demo complete · Draft only")}</b>
              <p>{t("演示未写入后台，线上配置没有变化。", "No live settings were changed.")}</p>
            </div> : <div className={s.choice}>
              <button className={workbench.utility} type="button" onClick={()=>setDecision("draft")}>{t("只存草稿", "Keep draft")}</button>
              <button className={workbench.primary} type="button" onClick={()=>setDecision("publish")}>{t("模拟发布", "Simulate publish")}</button>
            </div>)}
            <div className={s.actions}>
              {!finished && <button type="button" className={workbench.utility} onClick={replay}>{t("从头播放", "Restart")}</button>}
              <button type="button" className={`${workbench.primary} ${s.primary}`}
                onClick={finished ? replay : () => setPaused(!paused)}>
                {finished ? t("重新播放", "Replay") : paused ? t("继续播放", "Resume") : t("暂停播放", "Pause")}
              </button>
            </div>
          </div>
          <div key={step === 2 ? "pass-" + line : step} className={s.canvas} translate="no" data-step={step}>
            {step===3 ? <div className={s.previewBar}>
              <div className={s.rounds} role="group" aria-label={t("预览范围","Preview scope")}>
              {[t("本次素材","This batch"),t("三国对比","All markets")].map((label,i)=>
                <button type="button" key={label} aria-pressed={comparison===!!i}
                  onClick={()=>setComparison(!!i)}>{label}</button>)}
              </div>
              {comparison && <div className={s.filters} role="group" aria-label={t("切换试跑主题", "Choose trial themes")}>
                {[t("节日主题", "Holidays"),t("其他主题", "Other themes")].map((name,i)=><button key={name} type="button" aria-pressed={alternate===Boolean(i)} onClick={()=>setAlternate(Boolean(i))}>{name}</button>)}
              </div>}
            </div> : <div className={s.previewTitle}>
              <strong>{[t("组件与字段","Component fields"), t("开盒预览","Opening sequence"), t("修复对比","Revision comparison")][step]}</strong>
              <span>{t("日本 · 烟花夜景","Japan · Fireworks")}</span>
            </div>}
            {step===3 && comparison ? <MarketResults alternate={alternate}/> : step===2 ? <>
              {checks[line].coinDetail && (
                <div className={s.coinReference}>
                  <Sample file="jp-reward" name={t("日本激励物参考图", "Japanese reward reference")}/>
                  <div>
                    <strong>{t("日本激励物参考图", "Japanese reward reference")}</strong>
                    <p>{t("币缘与 P 字均有深色描边", "Dark outlines around the rim and the P")}</p>
                  </div>
                </div>
              )}
              <div className={s.art} data-coins={checks[line].coinDetail}>
                {checks[line].images.map((sample,i)=><figure key={sample.file+i}>
                  <div className={s.image}><Sample {...sample}/></div>
                  {checks[line].coinDetail && (
                    <svg className={s.coinDetail} viewBox="430 510 390 244" role="img" aria-label={sample.name + t("，放大四倍", ", four times magnification")}>
                      <image href={"/reskin-skill/"+sample.file+".webp"} width="1560" height="1304"/>
                    </svg>
                  )}
                  <figcaption>{i===0 ? t("修复前","Before") : t("修复后","After")}
                    {!checks[line].coinDetail && <span>{sample.name}</span>}
                  </figcaption>
                </figure>)}
              </div>
              {checks[line].coinDetail && <p>{t("局部放大 4× · 对照原图查看描边风格", "4× detail · Compare the linework with the reference")}</p>}
            </> : step===0 ? <>
              <div className={s.mapping}>
                {assets.map(({name},i)=><div key={fields[i]}>
                  <TrialImage market={market} index={i}/>
                  <div><b>{name}</b><code>{fields[i]}</code></div>
                </div>)}
              </div>
              {lastLine && <p>{t("开盒图已关联闭盒成图", "The open box now references the closed box.")}</p>}
            </> : <>
              <div className={s.art} data-batch="">
                {assets.map(({name,file},i)=><figure key={file}>
                  <div className={s.image}><TrialImage market={market} index={i}/></div>
                  <figcaption>{step===3 && i===2 ? t("奖励横幅 · 沿用原配置","Reward banner · Unchanged") : name}</figcaption>
                </figure>)}
              </div>
            </>}
          </div>
        </div>
      </div>
    </section>
  );
}

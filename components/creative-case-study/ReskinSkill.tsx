"use client";

import { useCaseText } from "./useCaseText";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import page from "./AiReskinCaseStudy.module.css";
import studio from "./TurntableStudio.module.css";
import s from "./ReskinSkill.module.css";

function getMarketData(t: ReturnType<typeof useCaseText>) {
  const assets = [
    { name: t("开盒前", "Closed box"), file: "giftcoverbeforeopen", source: t("图 1 本国原图 · 图 2 主视觉", "1 · Local artwork / 2 · Key visual") },
    { name: t("开盒后", "Open box"), file: "giftcoverafteropen", source: t("图 1、2 同上", "Same references 1 and 2") },
    { name: t("奖励横幅", "Reward banner"), file: "rewardbannerbackground", source: t("图 1 本国原图 · 图 2 主视觉", "1 · Local artwork / 2 · Key visual") },
  ];

  const markets = [
    { id: "jp", label: t("日本", "Japan"), theme: t("EOY 年末年初", "New Year") },
    { id: "br", label: t("巴西", "Brazil"), theme: t("万圣节", "Halloween") },
    { id: "us", label: t("美国", "US"), theme: t("圣诞节", "Christmas") },
  ];
  const alternateMarkets = [
    { id: "new-jp", label: t("日本", "Japan"), theme: t("烟花夜景", "Fireworks") },
    { id: "new-br", label: t("巴西", "Brazil"), theme: t("航海", "Sailing") },
    { id: "new-us", label: t("美国", "US"), theme: t("爱心", "Hearts") },
  ];
  const checks = [
    ["jp-old", t("修改前", "Original"), t("开盖后多了一个锁孔，右侧装饰也变了色。", "The open box has an extra keyhole and the right decoration changes colour.")],
    ["new-jp-after", t("第一轮 · 采用", "Pass 1 · Selected"), t("只留一个锁孔，左右装饰和奖励描边都清晰。", "One keyhole, both decorations intact and a clear prize outline.")],
    ["jp-round2", t("第二轮 · 同配置复跑", "Pass 2 · Same settings"), t("装饰保留了，背后衬形的边缘却多了一层光雾。", "Both decorations remain but a faint halo appears.")],
    ["jp-round3", t("第三轮 · 收紧透明边缘", "Pass 3 · Refined edges"), t("光雾消失了，奖励描边也跟着变浅。", "The halo is gone but the prize outline fades.")],
  ];
  return { assets, markets, alternateMarkets, checks };
}

function Sample({file, name, banner=false}: {file:string, name:string, banner?:boolean}) {
  const t = useCaseText();
  const url = "/api/turntable-preview/review-image-trial-" + file + ".webp";
  const viewer = useRef<HTMLDialogElement>(null);
  const picture = <Image unoptimized src={url} alt={name} width={banner?1400:1560} height={banner?384:file.endsWith("before")?1280:1304}/>;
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
  return <Sample file={market.id+"-"+["before","after","banner-gradient"][index]}
    name={market.label+" · "+market.theme+" · "+assets[index].name} banner={index===2}/>;
}

function MarketResults({selected}: {selected: string}) {
  const t = useCaseText();
  const { markets, alternateMarkets } = getMarketData(t);
  const [alternate,setAlternate] = useState(false);
  return <div className={s.results} aria-label={t("三个市场的试跑对比", "Trials across three markets")}>
    <strong>{t("同一套开盒规则，换个市场会怎样？", "How does the same unboxing rule travel across markets?")}</strong>
    <div className={s.rounds} role="group" aria-label={t("切换试跑主题", "Choose trial themes")}>
      {[t("节日主题", "Holidays"),t("其他主题", "Other themes")].map((name,i)=><button key={name} type="button" aria-pressed={alternate===Boolean(i)} onClick={()=>setAlternate(Boolean(i))}>{name}</button>)}
    </div>
    <div className={s.matrix} aria-live="polite">
      <div><span>{t("市场与主题", "Market and theme")}</span><span>{t("开盒前", "Closed box")}</span><span>{t("开盒后", "Open box")}</span><span>{t("奖励横幅", "Reward banner")}</span></div>
      {(alternate?alternateMarkets:markets).map(m=><div key={m.id} data-picked={m.id===selected}>
        <div><b>{m.label}</b>{m.theme}</div>
        <TrialImage market={m} index={0}/><TrialImage market={m} index={1}/>
        <div className={s.bannerCell}>
          <TrialImage market={m} index={2}/>
        </div>
      </div>)}
    </div>
    <p>{t("横幅展示无字底图，实际使用时由客户端叠加白字。", "The app adds white type to the blank banner. ")}{!alternate && t("美国圣诞横幅用美国切图，配色参考日本圣诞主视觉。", "The US Christmas banner uses US artwork and the Japanese Christmas palette.")}</p>
    <p>{t("历次后台试跑样本 · 点击图片放大", "Archived trials · Select an image to enlarge")}</p>
  </div>;
}

function JapanReview() {
  const t = useCaseText();
  const { checks } = getMarketData(t);
  return <div className={s.results}>
    <strong>{t("日本 · 烟花夜景｜三轮复测", "Japan · Fireworks / Three passes")}</strong>
    <div className={s.checks}>
      {checks.map(([file,label,reason],i)=><figure key={file} data-picked={i===1}>
        <Sample file={file} name={t("日本烟花夜景 ·", "Japan · Fireworks · ")+label}/>
        <figcaption><b>{label}</b>{reason}</figcaption>
      </figure>)}
    </div>
    <p>{t("历史试跑原图 · 点击放大查看细节", "Original trials · Select to enlarge")}</p>
  </div>;
}

function Diagram({ index, trial, before }: { index: number; trial?: number; before?: boolean }) {
  if (index === 2) return <svg viewBox="0 0 200 50" aria-hidden="true"><path d="M199 2H25a23 23 0 0 0 0 46h174Z" fill="#fff" stroke="#222" strokeWidth="2"/></svg>;
  return <svg viewBox="0 -19 200 184" aria-hidden="true" stroke="#222" strokeWidth="2" strokeLinejoin="round">
    <path d="M36 72h128v77H36z" fill="#fff"/>
    <path d="M87 72h26v77H87z" fill="#fff"/>
    {index === 1 && [66,100,134].map((x,i)=><g key={x} transform={`translate(${x},${i===1?60:69})`}><circle r="17" fill="#fff"/>{trial===1 ? <text y="6" textAnchor="middle" stroke="none" fill="#222" fontSize="17" fontWeight="bold">{before?"★":"P"}</text> : <path fill="#222" stroke="none" d="M0-11 3-3 11 0 3 3 0 11-3 3-11 0-3-3Z"/>}</g>)}
    <g transform={index ? "translate(6 -34) rotate(15 100 58)" : undefined}>
      <path fill="#fff" d="M100 54Q46 53 63 27Q78 10 100 54Q122 10 137 27Q154 53 100 54Z"/>
      <rect x="29" y="52" width="142" height="28" rx="5" fill="#fff"/>
      <path fill="#fff" d="M84 52h32v28H84Z"/>
      {trial===2 && <g><rect x="88" y="55" width="24" height="23" rx="5" fill="#fff"/><path d="M100 64v7" strokeWidth="4"/><circle cx="100" cy="64" r="4"/></g>}
    </g>
    {trial===2 && before && <g><rect x="88" y="88" width="24" height="23" rx="5" fill="#fff"/><path d="M100 97v7" strokeWidth="4"/><circle cx="100" cy="97" r="4"/></g>}
    <path fill="#fff" stroke="#222" strokeWidth="1.6" d="m60 100 4 10 10 4-10 4-4 10-4-10-10-4 10-4Zm80 0 4 10 10 4-10 4-4 10-4-10-10-4 10-4Z"/>
    {trial===0 && before && [60,140].map(x=><g key={x}><circle cx={x} cy="114" r="18" fill="#fff"/><text x={x} y="121" textAnchor="middle" fontSize="20" stroke="none" fill="#222" fontWeight="bold">P</text></g>)}
  </svg>;
}

export function ReskinSkill({ local }: { local: boolean }) {
  const t = useCaseText();
  const { assets, markets, checks } = getMarketData(t);
  const requestTitle = t("新增整套开盒素材", "Add a complete unboxing sequence");

  const trials = [
    { check: t("闭盒图上只有主题纹样，奖励只在开盒后出现。", "Only the theme pattern should appear on the closed box. The prize appears once it opens."), label: t("奖励提前出现", "Early reward"), issue: t("盒子还没打开，奖励图案已经印在了盒面上。", "The reward is already printed on the lid."), fix: t("从闭盒步骤移除奖励参考图。盒面只取主视觉纹样，开盒后再引入奖励。", "Remove the prize reference from the first frame. Use the key art for the pattern and add the reward in the last frame.") },
    { check: t("对照当前地区的奖励原图，逐一核对轮廓和标记。", "Compare each silhouette and mark with the local reward artwork."), label: t("奖励地区错配", "Wrong region"), issue: t("日本任务里出现了巴西版奖励，礼盒画风却没有明显问题。", "The Japanese task shows a Brazilian prize even though the box looks right."), fix: t("把奖励从通用素材中单独拆出，按任务地区绑定参考图。只重跑开盒图。", "Bind the reward to the task region separately and rerun the open box.") },
    { check: t("切换开合状态，确认只有一个锁孔且跟随同一部件。", "Toggle the lid and verify that one keyhole moves with it."), label: t("锁孔重复", "Duplicate keyhole"), issue: t("开盖时，原本只有一处的锁孔同时出现在盒盖和盒身上。", "The keyhole appears on both the lid and the body as the box opens."), fix: t("以闭盒成图为基准，明确锁孔属于哪个部件。开盖只改变部件的位置。", "Reference the finished closed box and anchor the lock to the lid alone.") },
  ];

  // Public builds use a schematic illustration without exposing the local archive.
  const capabilities = [
    [t("接入新玩法", "Add a game"), t("“帮我把这套玩法接进工作台。”", "“Can you bring this game into the workbench?”"), t("拆解素材包，区分固定内容和换肤区域，生成配置草稿。", "Separate fixed and themeable assets, then draft a configuration.")],
    [t("延展新组件", "Extend a component"), t("“转盘新增了三个开盒点位，帮我接一下。”", "“Add the three new gift-box assets to the wheel.”"), t("开盒前和开盒后是同一段动效的首尾帧。我会先生成首帧，再拿它生成尾帧。奖励横幅可以同时做。", "The closed and open boxes are the first and last frames. I’ll generate the first, then use it as a reference for the last. The reward banner can run in parallel.")],
    [t("适配不同市场", "Adapt by market"), t("“把日本版换成巴西版。”", "“Adapt the Japanese version for Brazil.”"), t("匹配当地角色、奖励和文案，核对版式与地区素材。", "Match local characters, rewards and copy, then check layouts and regional assets.")],
    [t("检查静态图与动效", "Check art and motion"), t("“帮我看看开盖时哪里不对。”", "“What looks off when the lid opens?”"), t("逐项检查尺寸、透明边缘、裁切和前后帧的一致性。", "Check size, transparency, cropping and consistency between frames.")],
    [t("自动修复与复测", "Repair and retest"), t("“开盒后箱子变色了，帮我修好。”", "“The box changes colour when it opens. Can you fix it?”"), t("定位偏差，调整规则，只重跑受影响的素材，比较三轮结果。", "Locate the mismatch, adjust the rule, rerun affected assets and compare three passes.")],
    [t("判断颜色生成方式", "Set colour rules"), t("“素材包里多了几个颜色字段，帮我接进工作台。”", "“Connect these new colour fields to the workbench.”"), t("我看了每个字段的用途和取值限制。固定色沿用原值，按钮文字只能从黑白两色里选。按钮底色跟随主题，我会写好生成提示词，配出一版颜色。", "I checked the purpose and limits of each field. Fixed colours stay the same. Button text can be black or white, and I’ll write a prompt for a theme-based fill.")],
    [t("跨场景联动", "Link shared components"), t("“这几个弹窗用的是同一个按钮，能一起改吗？”", "“Can we update this button across all three pop-ups?”"), t("我核对了后台配置，分享、助力成功和结算弹窗共用这个按钮。我会把三处底色关联起来。以后只需改一次，三处同步更新。", "Sharing, successful invites and settlement use the same button. I’ll link the fills so a single change updates all three.")],
    [t("自动试色与复测", "Test a palette"), t("“按钮再淡一点，文字还要看得清。”", "“Make the button lighter but keep the label legible.”"), t("我会调浅共用底色，在三个弹窗里分别试色。如果有一处文字对比度不足，我会在允许的黑白两色中重新选色，再检查其他两处，最多追加两轮复测。", "I’ll test a lighter fill in all three pop-ups. If contrast falls short, I’ll switch between black and white labels and recheck all three for up to two more rounds.")],
    [t("更新后台配置", "Update settings"), t("“用这一版，只更新开盒图。”", "“Use this version and update only the gift box.”"), t("将确认的规则和参考图写入指定字段，单独授权后再发布。", "Write approved rules and references to the selected fields. Publishing requires separate approval.")],
  ];

  const replay = [
    [t("修复重复锁孔", "Fix duplicate keyholes"), t("开盖后多了一个锁孔。让开盖图引用闭盒成图，锁孔只随盒盖移动。复查时，两侧装饰也保留了。", "An extra keyhole appeared on opening. Referencing the closed box keeps it attached to the lid and preserves the decorations.")],
    [t("复跑检查稳定性", "Check stability"), t("沿用相同输入和规则再跑一次。锁孔正常，但检测到背后衬形边缘多了一层光雾。", "The same inputs fixed the keyhole again, but a faint halo appeared around the background shape.")],
    [t("修复边缘并回查", "Refine the edge"), t("收紧透明边缘要求。光雾消失，奖励描边却变浅了。对比三轮，保留第一轮。", "Stricter transparency rules removed the halo but weakened the prize outline. Keep the first version.")],
  ];

  const [step, setStep] = useState(0);
  const [market, setMarket] = useState(markets[0]);
  const [customTheme, setTheme] = useState(markets[0].theme);
  const theme = local ? market.label + " · " + market.theme : customTheme;
  const [gesture, setGesture] = useState(true);
  const [decoration, setDecoration] = useState(true);
  const [reward, setReward] = useState(t("当前地区奖励参考图", "Regional reward reference"));
  const [round, setRound] = useState(0);
  const [reviewing, setReviewing] = useState(local);
  const [showMarkets, setShowMarkets] = useState(true);
  const [pass, setPass] = useState(3);
  const running = step===2 && pass<3;
  const log = local ? replay : trials.map(item=>[item.label,item.fix]);
  useEffect(() => {
    if (!running) return;
    const timer = window.setTimeout(() => setPass(n=>n+1), 3200);
    return () => window.clearTimeout(timer);
  }, [running,pass]);
  const sequence = [0, 1, 2];
  const trialId = sequence[running ? pass : round] ?? sequence[0];
  const trial = trials[trialId];
  const summary = [
    [gesture ? t("保留引导手势", "Keep hand cue") : t("去除引导手势", "Remove hand cue"), decoration ? t("沿用主题装饰", "Keep theme details") : t("不加周围装饰", "Remove extra details")].join(" · "),
    t("引用闭盒成图", "Reference the closed box") + " · " + reward,
    t("沿用主视觉深色，生成无字横向渐变底图", "Use dark tones from the key art for a horizontal gradient without text"),
  ];
  const nextLabels = [t("分析需求 →", "Analyse request →"), t("确认并自动复测三轮 →", "Confirm and test three passes →"), t("一键更新到后台配置", "Apply settings"), t("重新演示", "Replay demo")];
  function advance() {
    setRound(0);
    if (step===1) { setReviewing(local); setPass(0); }
    if (step===2) setShowMarkets(true);
    setStep((step + 1) % 4);
  }
  return (
    <section id="reskin-skill" className={page.board} aria-labelledby="skill-title">
      <header className={page.boardIntro}>
        <p className={page.boardKicker}>{t("设计规则验证 · 换肤 Skill 演示", "Design rule testing · Skill demo")}</p>
        <h2 id="skill-title">{t("为什么礼盒打开后，多了一个锁孔？", "Why did the open gift box have two keyholes?")}</h2>
        <p className={page.boardDescription}>{t("开盒前后两张图单独看都像成品，连起来却出现了跳变。我把设计师判断两帧是否连贯的方法写进换肤规则，用这个案例演示如何复查。", "Each frame looked finished on its own. Played together, the details jumped. I turned the continuity checks I use as a designer into rules and tested them on this pair.")}</p>
      </header>
      {local && <details className={page.method}>
        <summary>{t("演示补充 · 规则与对话示例", "Demo notes and example requests")}</summary>
        <div className={`${studio.theme} ${s.intro}`}>
          <dl className={s.capabilities}>
            <div><dt>{t("接入新玩法", "Add a game")}</dt><dd>{t("对照已有玩法拆解素材包，找出能复用的规则和需要单独设计的部分，生成配置草稿。", "Compare the asset pack with existing games, identify reusable rules and draft the settings for unique elements.")}</dd></div>
            <div><dt>{t("新增组件", "Add a component")}</dt><dd>{t("判断哪些内容固定、哪些随主题变化，为每张素材匹配参考图，排出生成顺序。", "Separate fixed details from theme variations, assign references and define the generation order.")}</dd></div>
            <div><dt>{t("适配不同市场", "Adapt by market")}</dt><dd>{t("按地区匹配角色、奖励和文案，检查换语言后文字是否超出原版式。", "Match the characters, rewards and copy to each region. Check for overflow after translation.")}</dd></div>
            <div><dt>{t("接入新增颜色字段", "Add colour fields")}</dt><dd>{t("AI 从素材包或后台配置识别新字段，判断是沿用原值、从限定色中选择，还是按主题生成新色，并关联跨场景共用的颜色。", "Classify each field as fixed, restricted or theme-based, then link shared colours across scenes.")}</dd></div>
            <div><dt>{t("验收静态图与动效", "Review stills and motion")}</dt><dd>{t("检查尺寸、裁切和透明边缘，对照动效首尾帧，找出造型、颜色或位置的跳变。", "Check size, cropping and alpha edges. Compare the first and last frames for shifts in shape, colour or position.")}</dd></div>
            <div><dt>{t("更新后台配置", "Update settings")}</dt><dd>{t("将确认的生成规则和参考图写入指定字段，保留无关配置。正式发布前单独确认。", "Save approved rules and references to the right fields, preserving unrelated settings. Confirm separately before publishing.")}</dd></div>
          </dl>
          <div className={s.autonomy}>
            <b>{t("自动修复与三轮复测", "Automated fixes and three test passes")}</b>
            <p>{t("设计师确认方案后，就可以先去做其他工作。AI 自行找错、调整规则，只重跑受影响的部分，最后一次交回推荐版本、前后对比、修复记录和未解决的问题。", "Once the designer confirms the plan, the agent checks for errors, updates the rules and reruns affected assets. It returns a recommendation, comparisons, a repair log and outstanding issues.")}</p>
            <p><strong>{t("以按钮配色为例", "Button colours. ")}</strong>　{t("AI 为跟随主题的底色写好提示词并生成颜色，再从限定的黑白两色中选出更清晰的字色。同一按钮在多个弹窗中共用一套配色，改一次就能同步。", "The agent generates a themed fill, then picks black or white for readability. Shared buttons update across all pop-ups.")}</p>
            <p>{t("AI 把配色放回各个弹窗试用。首轮发现文字对比度不足时，会自动调色，最多再复测两轮。设计师可以直接采用通过验证的配色，也可以继续对话调色，或直接修改提示词。", "The agent tests contrast in each pop-up. If needed, it adjusts the colours and repeats the checks up to twice. The designer can accept the result, request changes or edit the prompt directly.")}</p>
            <p>{t("常规修复无需逐轮确认。遇到重大问题，AI 会主动说明原因和处理方向，只有需要设计取舍时才暂停询问。", "Routine fixes run automatically. The agent explains major issues and pauses when a design decision is needed.")}</p>
          </div>
        </div>
        <details className={`${studio.theme} ${s.services}`}>
          <summary>{t("这些需求可以怎么提？查看", "See ")} {capabilities.length} {t("个对话示例", " sample requests")}</summary>
          <dl className={s.capabilities}>
            {capabilities.map(([title, request, detail]) => (
              <div key={title}><dt>{title}</dt><dd>{request}</dd><dd>{detail}</dd></div>
            ))}
          </dl>
        </details>
      </details>}
      <div className={`${studio.theme} ${s.heading}`}>
        <h3 className={s.example}>{t("使用示例 · 为转盘新增开盒组件", "Demo · Adding a gift box to the wheel")}</h3>
        <span>{t("案例回放 · 不实时生图或写入后台", "Replay only · No live generation or changes")}</span>
      </div>
      <div className={`${studio.theme} ${s.demo}`}>
        <div className={s.steps} aria-label={t("Skill 使用步骤", "Skill steps")}>
          {[t("提出需求", "Request"), t("确认方案", "Plan"), t("自动复测", "Retest"), t("更新配置", "Apply")].map((label,i)=>
            <span key={label} aria-current={i===step?"step":undefined}><b>0{i+1}　</b>{label}</span>)}
        </div>
        <div className={s.body}>
          <div className={s.copy}>
            <strong className={s.stepRole}>{[t("设计师 · 调用换肤 Skill", "Designer · Invoke the Skill"), t("AI · 按规则分析素材", "Agent · Analyse assets"), t("AI · 自动修复与复测", "Agent · Repair and retest"), t("设计师 · 查看更新结果", "Designer · Review changes")][step]}</strong>
            <h4 aria-live="polite">{step===0 ? requestTitle : step===1 ? t("识别到 3 个点位，其中 2 个是同一段动效的首尾帧。", "Three assets found. Two are the first and last frames of one animation.") : step===2 ? (running ? t("自动复测中 ·", "Retesting · ")+(pass+1)+" / 3" : reviewing ? t("三轮复测完成，推荐第一轮", "Three passes complete. Pass 1 recommended.") : t("三轮复测完成 · 查看修复记录", "Tests complete · Review repairs")) : t("已模拟更新", "Simulated update to ") + assets.length + t("项后台配置", " settings")}</h4>
            {step===0 && <>
              <p className={s.plan}>{t("“用换肤 Skill 帮我给转盘加一套开盒素材，包括开盒前、开盒后和奖励横幅。开盖前后要像同一个箱子，奖励跟着地区换。”", "“Add a closed box, an open box and a reward banner to the wheel. Keep the same box in both frames and match the reward to the region.”")}</p>
              {local ? <div className={s.marketPicker}>
                <span>{t("选择试跑案例", "Choose a trial")}</span>
                <div className={s.rounds} role="group" aria-label={t("选择市场", "Market")}>
                  {markets.map(m=><button key={m.id} type="button" aria-pressed={market.id === m.id} onClick={()=>setMarket(m)}>{m.label}</button>)}
                </div>
              </div> : <label>{t("活动主题", "Campaign theme")}<input value={theme} placeholder={t("输入主题，例如夏日海岛", "Try a summer island")} maxLength={30} onChange={e=>setTheme(e.target.value)} /></label>}
            </>}
            {step===1 && <>
              <p className={s.request}>{theme.trim()} · {requestTitle}</p>
              <div className={s.analysis}>
                <b>{t("AI 判断要用哪些参考图？", "Which references should we use?")}</b>
                <p><b>{t("图 1 和图 2", "Images 1 and 2. ")}</b>　{t("三个点位各用自己的本国原图定版式和轮廓。图 2 固定用新生成的主视觉，统一配色、印花和画风。", "Each local original sets the layout and silhouette. The new key visual defines the colours, patterns and style.")}</p>
                <p><b>{t("图 3 按需选", "Optional image 3. ")}</b>　{t("这次只换主题和激励物，不涉及角色 IP。只有开盒后露出奖励，所以只给尾帧加图 3「", "Only the open box reveals a prize. Add this reference to the last frame only 「")}{reward}」。</p>
                <p><b>{t("先闭盒，再开盖", "Closed box first. ")}</b>　{t("尾帧还要用图 4 引用首帧成图，保持箱身、印花和锁孔一致。", "Use the first frame as image 4 so the box, pattern and keyhole stay consistent.")}</p>
                <p><b>{t("横幅可并行", "Banner in parallel. ")}</b>　{t("客户端固定使用白字。AI 从主视觉取深色，生成横向渐变底图，检查最亮处与白字的对比度是否达到 4.5∶1。", "The app overlays white copy. Generate a dark horizontal gradient and check the lightest point for a contrast ratio of at least 4.5 to 1.")}</p>
              </div>
                <label><input type="checkbox" checked={gesture} onChange={e=>setGesture(e.target.checked)}/>{t("保留开盒前的引导手势", "Keep the hand cue on the closed box")}</label>
                <label><input type="checkbox" checked={decoration} onChange={e=>setDecoration(e.target.checked)}/>{t("两张图共用主视觉中的小装饰", "Use the same decorative details in both frames")}</label>
              <label>{t("奖励来源", "Reward source")}<select value={reward} onChange={e=>setReward(e.target.value)}>
                <option>{t("当前地区奖励参考图", "Regional reward reference")}</option><option>{t("本次活动专属奖励图", "Campaign-specific reward")}</option>
              </select></label>
              <p className={s.plan}>{t("确认后，AI 会把参考图来源、顺序和首尾帧依赖自动写入后台草稿，再自行检查、修复并复测三轮。你不用逐张绑定。", "After confirmation, the agent records the references, order and frame dependencies in a draft and runs three rounds of checks.")}</p>
            </>}
            {running && <>
              <p className={s.request}>{local ? t("复测过程回放 · 日本烟花夜景", "Replay · Fireworks in Japan") : t("开盒修复流程示意", "Unboxing repair demo")} {t("· 已模拟绑定参考图，无需逐轮确认", " · Simulated references linked. No manual confirmation between passes.")}</p>
              <ol className={s.log} aria-live="polite">
                {log.map(([title,detail],i)=><li key={title} aria-current={i===pass?"step":undefined} data-done={i<pass}>
                  <b>{i<pass?"✓ ": "0"+(i+1)+"　"}{title}</b>
                  {i<=pass && <p>{detail}</p>}
                </li>)}
              </ol>
            </>}
            {step===2 && !running && <>
              <div className={s.rounds} role="group" aria-label={t("历史试跑问题", "Past issues")}>
                {local && <button type="button" aria-pressed={reviewing} onClick={()=>setReviewing(true)}>{t("日本三轮实测", "Japan · 3 passes")}</button>}
                {sequence.map((id,i)=><button type="button" key={id} aria-pressed={!reviewing && round===i} onClick={()=>{setReviewing(false);setRound(i)}}>{trials[id].label}</button>)}
              </div>
              {reviewing ? <div className={s.review} aria-live="polite">
                <p><b>{t("修复", "Fix. ")}</b>{t("开盖图改为引用闭盒成图，解决了锁孔重复和装饰变色的问题。", "Referencing the closed box fixed the extra keyhole and colour shift.")}</p>
                <p><b>{t("复测", "Retest. ")}</b>{t("第二轮出现光雾，第三轮去掉光雾后，奖励描边变浅。", "Pass 2 introduced a halo. Pass 3 removed it but weakened the outline.")}</p>
                <p><b>{t("取舍", "Decision. ")}</b>{t("第一轮的描边清晰、边缘干净。这个案例最终只更新开盒前后两项规则。", "Pass 1 had clean edges and a clear outline. Update only the rules for the two box states.")}</p>
              </div> : <div aria-live="polite" className={s.review}>
                <p><b>{t("问题", "Issue. ")}</b>{trial.issue}</p>
                <p><b>{t("修正", "Change. ")}</b>{trial.fix}</p>
                <p><b>{t("复查", "Check. ")}</b>{trial.check}</p>
              </div>}
              <button type="button" className={s.replay} onClick={()=>{setPass(0);setReviewing(local)}}>{t("↻ 回放自动复测过程", "↻ Replay tests")}</button>
              <p className={s.request}>{t("本次模拟 ·", "Simulation · ")} {theme.trim()} {t("· 将更新", " · Update ")}{assets.map(a=>a.name).join("、")}</p>
            </>}
            {step===3 && <>
              <p className={s.request}>{theme.trim()} · {requestTitle}</p>
              <dl className={s.review}>
                {assets.map(({name},i)=><div key={name}>
                  <dt>{name}</dt>
                  <dd>{summary[i]}</dd>
                </div>)}
              </dl>
              <p className={s.request}>{t("参考图和生成顺序已随方案自动配置。验收后，AI 同步更新复测通过的规则，发布仍需单独授权。", "References and dependencies are in place. Approved rules can now be synced. Publishing requires separate permission.")}</p>
              {local && <div className={s.rounds} role="group" aria-label={t("查看更新结果", "Review results")}>
                <button type="button" aria-pressed={showMarkets} onClick={()=>setShowMarkets(true)}>{t("三国对比", "All markets")}</button>
                <button type="button" aria-pressed={!showMarkets} onClick={()=>setShowMarkets(false)}>{t("本次素材", "This batch")}</button>
              </div>}
            </>}
            <div className={s.actions}>
              {step>0 && step<3 && <button type="button" onClick={()=>setStep(step-1)}>{running?t("调整方案", "Edit plan"):t("上一步", "Back")}</button>}
              {step===3 && local && <button type="button" onClick={()=>{setStep(2);setReviewing(true)}}>{t("回看复盘", "Review tests")}</button>}
              {running ? <button type="button" onClick={()=>setPass(3)}>{t("跳过回放，看结果 →", "Skip to results →")}</button> : <button type="button" className={studio.filled} disabled={!theme.trim()} onClick={advance}>{nextLabels[step]}</button>}
            </div>
          </div>
          <div className={s.canvas} data-step={step}>
            {running && local ? <>
              <strong>{t("日本 · 烟花夜景｜第", "Japan · Fireworks / Pass ")} {pass+1} {t("轮", " of 3")}</strong>
              <div className={s.art}>
                {[pass, pass+1].map(i=><figure key={i}>
                  <div className={s.image}><Image unoptimized width={1560} height={1304} src={"/api/turntable-preview/review-image-trial-"+checks[i][0]+".webp"} alt={checks[i][1]}/></div>
                  <figcaption>{[t("修改前", "Original"),t("第一轮", "Pass 1"),t("第二轮", "Pass 2"),t("第三轮", "Pass 3")][i]}</figcaption>
                </figure>)}
              </div>
              <p>{checks[pass+1][2]}</p>
            </> : step===3 && local && showMarkets ? <MarketResults selected={market.id}/> : step===2 && reviewing ? <JapanReview/> : step===2 ? <>
              <strong className={s.example}>{t("历史试跑复盘 ·", "Trial review · ")} {trial.label}</strong>
              <div className={s.art}>
                {[true,false].map(before=><figure key={String(before)}>
                  <div className={s.image}><Diagram index={trialId===0?0:1} trial={trialId} before={before}/></div>
                  <figcaption>{before?t("修正前", "Before"):t("修正后", "After")}</figcaption>
                </figure>)}
              </div>
              <p>{t("根据历史问题重绘的示意图", "Illustrated reconstruction of a past issue")}{trialId===1?t("，符号仅示意地区差异", ". Icons indicate regional differences only"):""}</p>
              {!running && sequence.length>1 && <button type="button" className={s.next} onClick={()=>setRound((round+1)%sequence.length)}>{round===sequence.length-1?t("回看第一个问题 ↺", "First issue ↺"):t("下一个问题 →", "Next issue →")}</button>}
            </> : <>
            {step===1 && <strong className={s.flowTitle}>{t("生成顺序与参考图", "Generation order and references")}</strong>}
            <div className={s.art}>
              {assets.map(({name,file,source},i)=>
                <figure key={file}>
                  {step===1 && <b className={s.frame}>{i===0?t("首帧 · 开盒前", "Start · Closed"):i===1?t("尾帧 · 开盒后", "End · Open"):t("并行生成 · 奖励横幅", "Parallel · Banner")}</b>}
                  <div className={s.image}>
                    {local ? <TrialImage market={market} index={i}/> : <Diagram index={i}/>}
                  </div>
                  <figcaption>{step===0 ? name : step===1 ? (i===1 ?  <>{source}<br/>{t("图 3", "3 · ")} {reward === t("当前地区奖励参考图", "Regional reward reference")?t("地区奖励", "Regional reward"):t("专属奖励", "Campaign reward")} {t("· 图 4 首帧成图", " · 4 · First frame")}</> : source) : name + t("· 已更新", " · Updated")}</figcaption>
                </figure>)}
            </div>
            <p key={step}>{local?theme+t("· 后台试跑", " · Trial run"):t("素材示意", "Sample artwork")} · {step===0 ? t("本次涉及", "Includes ") + assets.length + t("项素材", " assets") : step===1 ? t("横幅只生成底图，文字由客户端叠加", "Banner background only. The app adds white text.") : t("模拟更新结果", "Simulated update")}</p>
            </>}
          </div>
        </div>
      </div>
    </section>
  );
}

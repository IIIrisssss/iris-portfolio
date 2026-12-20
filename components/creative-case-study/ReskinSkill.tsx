"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import page from "./AiReskinCaseStudy.module.css";
import studio from "./TurntableStudio.module.css";
import s from "./ReskinSkill.module.css";

const capabilities = [
  ["接入新玩法", "“帮我把这套玩法接进工作台。”", "拆解素材包，区分固定内容和换肤区域，生成配置草稿。"],
  ["延展新组件", "“转盘新增了三个开盒点位，帮我接一下。”", "开盒前和开盒后是同一段动效的首尾帧。我会先生成首帧，再拿它生成尾帧。奖励横幅可以同时做。"],
  ["适配不同市场", "“把日本版换成巴西版。”", "匹配当地角色、奖励和文案，核对版式与地区素材。"],
  ["检查静态图与动效", "“帮我看看开盖时哪里不对。”", "逐项检查尺寸、透明边缘、裁切和前后帧的一致性。"],
  ["自动修复与复测", "“开盒后箱子变色了，帮我修好。”", "定位偏差，调整规则，只重跑受影响的素材，比较三轮结果。"],
  ["判断颜色生成方式", "“素材包里多了几个颜色字段，帮我接进工作台。”", "我看了每个字段的用途和取值限制。固定色沿用原值，按钮文字只能从黑白两色里选。按钮底色跟随主题，我会写好生成提示词，配出一版颜色。"],
  ["跨场景联动", "“这几个弹窗用的是同一个按钮，能一起改吗？”", "我核对了后台配置，分享、助力成功和结算弹窗共用这个按钮。我会把三处底色关联起来。以后只需改一次，三处同步更新。"],
  ["自动试色与复测", "“按钮再淡一点，文字还要看得清。”", "我会调浅共用底色，在三个弹窗里分别试色。如果有一处文字对比度不足，我会在允许的黑白两色中重新选色，再检查其他两处，最多追加两轮复测。"],
  ["更新后台配置", "“用这一版，只更新开盒图。”", "将确认的规则和参考图写入指定字段，单独授权后再发布。"],
];

const replay = [
  ["修复重复锁孔", "开盖后多了一个锁孔。让开盖图引用闭盒成图，锁孔只随盒盖移动。复查时，两侧装饰也保留了。"],
  ["复跑检查稳定性", "沿用相同输入和规则再跑一次。锁孔正常，但检测到背后衬形边缘多了一层光雾。"],
  ["修复边缘并回查", "收紧透明边缘要求。光雾消失，奖励描边却变浅了。对比三轮，保留第一轮。"],
];

const assets = [
  { name: "开盒前", file: "giftcoverbeforeopen", source: "图 1 本国原图 · 图 2 主视觉" },
  { name: "开盒后", file: "giftcoverafteropen", source: "图 1、2 同上" },
  { name: "奖励横幅", file: "rewardbannerbackground", source: "图 1 本国原图 · 图 2 主视觉" },
];

const markets = [
  { id: "jp", label: "日本", theme: "EOY 年末年初" },
  { id: "br", label: "巴西", theme: "万圣节" },
  { id: "us", label: "美国", theme: "圣诞节" },
];
const alternateMarkets = [
  { id: "new-jp", label: "日本", theme: "烟花夜景" },
  { id: "new-br", label: "巴西", theme: "航海" },
  { id: "new-us", label: "美国", theme: "爱心" },
];
const checks = [
  ["jp-old", "修改前", "开盖后多了一个锁孔，右侧装饰也变了色。"],
  ["new-jp-after", "第一轮 · 采用", "只留一个锁孔，左右装饰和奖励描边都清晰。"],
  ["jp-round2", "第二轮 · 同配置复跑", "装饰保留了，背后衬形的边缘却多了一层光雾。"],
  ["jp-round3", "第三轮 · 收紧透明边缘", "光雾消失了，奖励描边也跟着变浅。"],
];
function Sample({file, name, banner=false}: {file:string, name:string, banner?:boolean}) {
  const url = "/api/turntable-preview/review-image-trial-" + file + ".webp";
  const viewer = useRef<HTMLDialogElement>(null);
  const picture = <Image unoptimized src={url} alt={name} width={banner?1400:1560} height={banner?384:file.endsWith("before")?1280:1304}/>;
  return <>
    <button type="button" className={s.thumbnail} aria-haspopup="dialog" aria-label={"查看原图 · " + name}
      onClick={() => viewer.current?.showModal()}>{picture}</button>
    <dialog ref={viewer} className={s.viewer} aria-label={name}
      onClick={event => { if (event.target === event.currentTarget) event.currentTarget.close(); }}>
      <button className={s.dismiss} type="button" onClick={() => viewer.current?.close()}>
        <span aria-hidden="true">×</span> 关闭
      </button>
      {picture}
    </dialog>
  </>;
}
function TrialImage({ market, index }: { market: typeof markets[number], index: number }) {
  return <Sample file={market.id+"-"+["before","after","banner-gradient"][index]}
    name={market.label+" · "+market.theme+" · "+assets[index].name} banner={index===2}/>;
}

function MarketResults({selected}: {selected: string}) {
  const [alternate,setAlternate] = useState(false);
  return <div className={s.results} aria-label="三个市场的试跑对比">
    <strong>同一套开盒规则，换个市场会怎样？</strong>
    <div className={s.rounds} role="group" aria-label="切换试跑主题">
      {["节日主题","其他主题"].map((name,i)=><button key={name} type="button" aria-pressed={alternate===Boolean(i)} onClick={()=>setAlternate(Boolean(i))}>{name}</button>)}
    </div>
    <div className={s.matrix} aria-live="polite">
      <div><span>市场与主题</span><span>开盒前</span><span>开盒后</span><span>奖励横幅</span></div>
      {(alternate?alternateMarkets:markets).map(m=><div key={m.id} data-picked={m.id===selected}>
        <div><b>{m.label}</b>{m.theme}</div>
        <TrialImage market={m} index={0}/><TrialImage market={m} index={1}/>
        <div className={s.bannerCell}>
          <TrialImage market={m} index={2}/>
        </div>
      </div>)}
    </div>
    <p>横幅展示无字底图，实际使用时由客户端叠加白字。{!alternate && "美国圣诞横幅用美国切图，配色参考日本圣诞主视觉。"}</p>
    <p>历次后台试跑样本 · 点击图片放大</p>
  </div>;
}

function JapanReview() {
  return <div className={s.results}>
    <strong>日本 · 烟花夜景｜三轮复测</strong>
    <div className={s.checks}>
      {checks.map(([file,label,reason],i)=><figure key={file} data-picked={i===1}>
        <Sample file={file} name={"日本烟花夜景 · "+label}/>
        <figcaption><b>{label}</b>{reason}</figcaption>
      </figure>)}
    </div>
    <p>历史试跑原图 · 点击放大查看细节</p>
  </div>;
}

const requestTitle = "新增整套开盒素材";

const trials = [
  { check: "闭盒图上只有主题纹样，奖励只在开盒后出现。", label: "奖励提前出现", issue: "盒子还没打开，奖励图案已经印在了盒面上。", fix: "从闭盒步骤移除奖励参考图。盒面只取主视觉纹样，开盒后再引入奖励。" },
  { check: "对照当前地区的奖励原图，逐一核对轮廓和标记。", label: "奖励地区错配", issue: "日本任务里出现了巴西版奖励，礼盒画风却没有明显问题。", fix: "把奖励从通用素材中单独拆出，按任务地区绑定参考图。只重跑开盒图。" },
  { check: "切换开合状态，确认只有一个锁孔且跟随同一部件。", label: "锁孔重复", issue: "开盖时，原本只有一处的锁孔同时出现在盒盖和盒身上。", fix: "以闭盒成图为基准，明确锁孔属于哪个部件。开盖只改变部件的位置。" },
];

// Public builds use a schematic illustration without exposing the local archive.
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
  const [step, setStep] = useState(0);
  const [market, setMarket] = useState(markets[0]);
  const [customTheme, setTheme] = useState(markets[0].theme);
  const theme = local ? market.label + " · " + market.theme : customTheme;
  const [gesture, setGesture] = useState(true);
  const [decoration, setDecoration] = useState(true);
  const [reward, setReward] = useState("当前地区奖励参考图");
  const [round, setRound] = useState(0);
  const [reviewing, setReviewing] = useState(local);
  const [showMarkets, setShowMarkets] = useState(true);
  const [pass, setPass] = useState(3);
  const running = step===2 && pass<3;
  const log = local ? replay : trials.map(t=>[t.label,t.fix]);
  useEffect(() => {
    if (!running) return;
    const timer = window.setTimeout(() => setPass(n=>n+1), 3200);
    return () => window.clearTimeout(timer);
  }, [running,pass]);
  const sequence = [0, 1, 2];
  const trialId = sequence[running ? pass : round] ?? sequence[0];
  const trial = trials[trialId];
  const summary = [
    [gesture ? "保留引导手势" : "去除引导手势", decoration ? "沿用主题装饰" : "不加周围装饰"].join(" · "),
    "引用闭盒成图" + " · " + reward,
    "沿用主视觉深色，生成无字横向渐变底图",
  ];
  const nextLabels = ["分析需求 →", "确认并自动复测三轮 →", "一键更新到后台配置", "重新演示"];
  function advance() {
    setRound(0);
    if (step===1) { setReviewing(local); setPass(0); }
    if (step===2) setShowMarkets(true);
    setStep((step + 1) % 4);
  }
  return (
    <section id="reskin-skill" className={page.board} aria-labelledby="skill-title">
      <header className={page.boardIntro}>
        <p className={page.boardKicker}>玩法换肤 Skill</p>
        <h2 id="skill-title">让不同玩法复用同一套换肤经验</h2>
        <p className={page.boardDescription}>我把转盘、金猪等玩法中反复用到的设计判断写成了 Skill。设计师在对话中提供素材包或配置项，既可以让 AI 为新玩法搭建整套换肤流程，也可以只处理已有玩法中的一个问题。</p>
      </header>
      <div className={`${studio.theme} ${s.intro}`}>
        <dl className={s.capabilities}>
          <div><dt>接入新玩法</dt><dd>对照已有玩法拆解素材包，找出能复用的规则和需要单独设计的部分，生成配置草稿。</dd></div>
          <div><dt>新增组件</dt><dd>判断哪些内容固定、哪些随主题变化，为每张素材匹配参考图，排出生成顺序。</dd></div>
          <div><dt>适配不同市场</dt><dd>按地区匹配角色、奖励和文案，检查换语言后文字是否超出原版式。</dd></div>
          <div><dt>接入新增颜色字段</dt><dd>AI 从素材包或后台配置识别新字段，判断是沿用原值、从限定色中选择，还是按主题生成新色，并关联跨场景共用的颜色。</dd></div>
          <div><dt>验收静态图与动效</dt><dd>检查尺寸、裁切和透明边缘，对照动效首尾帧，找出造型、颜色或位置的跳变。</dd></div>
          <div><dt>更新后台配置</dt><dd>将确认的生成规则和参考图写入指定字段，保留无关配置。正式发布前单独确认。</dd></div>
        </dl>
        <div className={s.autonomy}>
          <b>自动修复与三轮复测</b>
          <p>设计师确认方案后，就可以先去做其他工作。AI 自行找错、调整规则，只重跑受影响的部分，最后一次交回推荐版本、前后对比、修复记录和未解决的问题。</p>
          <p><strong>以按钮配色为例</strong>　AI 为跟随主题的底色写好提示词并生成颜色，再从限定的黑白两色中选出更清晰的字色。同一按钮在多个弹窗中共用一套配色，改一次就能同步。</p>
          <p>AI 把配色放回各个弹窗试用。首轮发现文字对比度不足时，会自动调色，最多再复测两轮。设计师可以直接采用通过验证的配色，也可以继续对话调色，或直接修改提示词。</p>
          <p>常规修复无需逐轮确认。遇到重大问题，AI 会主动说明原因和处理方向，只有需要设计取舍时才暂停询问。</p>
        </div>
      </div>
      <details className={`${studio.theme} ${s.services}`}>
        <summary>这些需求可以怎么提？查看 {capabilities.length} 个对话示例</summary>
        <dl className={s.capabilities}>
          {capabilities.map(([title, request, detail]) => (
            <div key={title}><dt>{title}</dt><dd>{request}</dd><dd>{detail}</dd></div>
          ))}
        </dl>
      </details>
      <div className={`${studio.theme} ${s.heading}`}>
        <h3 className={s.example}>使用示例 · 为转盘新增开盒组件</h3>
        <span>案例回放 · 不实时生图或写入后台</span>
      </div>
      <div className={`${studio.theme} ${s.demo}`}>
        <div className={s.steps} aria-label="Skill 使用步骤">
          {["提出需求", "确认方案", "自动复测", "更新配置"].map((label,i)=>
            <span key={label} aria-current={i===step?"step":undefined}><b>0{i+1}　</b>{label}</span>)}
        </div>
        <div className={s.body}>
          <div className={s.copy}>
            <strong className={s.stepRole}>{["设计师 · 调用换肤 Skill", "AI · 按规则分析素材", "AI · 自动修复与复测", "设计师 · 查看更新结果"][step]}</strong>
            <h4 aria-live="polite">{step===0 ? requestTitle : step===1 ? "识别到 3 个点位，其中 2 个是同一段动效的首尾帧。" : step===2 ? (running ? "自动复测中 · "+(pass+1)+" / 3" : reviewing ? "三轮复测完成，推荐第一轮" : "三轮复测完成 · 查看修复记录") : "已模拟更新 " + assets.length + " 项后台配置"}</h4>
            {step===0 && <>
              <p className={s.plan}>“用换肤 Skill 帮我给转盘加一套开盒素材，包括开盒前、开盒后和奖励横幅。开盖前后要像同一个箱子，奖励跟着地区换。”</p>
              {local ? <div className={s.marketPicker}>
                <span>选择试跑案例</span>
                <div className={s.rounds} role="group" aria-label="选择市场">
                  {markets.map(m=><button key={m.id} type="button" aria-pressed={market===m} onClick={()=>setMarket(m)}>{m.label}</button>)}
                </div>
              </div> : <label>活动主题<input value={theme} placeholder="输入主题，例如夏日海岛" maxLength={30} onChange={e=>setTheme(e.target.value)} /></label>}
            </>}
            {step===1 && <>
              <p className={s.request}>{theme.trim()} · {requestTitle}</p>
              <div className={s.analysis}>
                <b>AI 判断要用哪些参考图？</b>
                <p><b>图 1 和图 2</b>　三个点位各用自己的本国原图定版式和轮廓。图 2 固定用新生成的主视觉，统一配色、印花和画风。</p>
                <p><b>图 3 按需选</b>　这次只换主题和激励物，不涉及角色 IP。只有开盒后露出奖励，所以只给尾帧加图 3「{reward}」。</p>
                <p><b>先闭盒，再开盖</b>　尾帧还要用图 4 引用首帧成图，保持箱身、印花和锁孔一致。</p>
                <p><b>横幅可并行</b>　客户端固定使用白字。AI 从主视觉取深色，生成横向渐变底图，检查最亮处与白字的对比度是否达到 4.5∶1。</p>
              </div>
                <label><input type="checkbox" checked={gesture} onChange={e=>setGesture(e.target.checked)}/>保留开盒前的引导手势</label>
                <label><input type="checkbox" checked={decoration} onChange={e=>setDecoration(e.target.checked)}/>两张图共用主视觉中的小装饰</label>
              <label>奖励来源<select value={reward} onChange={e=>setReward(e.target.value)}>
                <option>当前地区奖励参考图</option><option>本次活动专属奖励图</option>
              </select></label>
              <p className={s.plan}>确认后，AI 会把参考图来源、顺序和首尾帧依赖自动写入后台草稿，再自行检查、修复并复测三轮。你不用逐张绑定。</p>
            </>}
            {running && <>
              <p className={s.request}>{local ? "复测过程回放 · 日本烟花夜景" : "开盒修复流程示意"} · 已模拟绑定参考图，无需逐轮确认</p>
              <ol className={s.log} aria-live="polite">
                {log.map(([title,detail],i)=><li key={title} aria-current={i===pass?"step":undefined} data-done={i<pass}>
                  <b>{i<pass?"✓ ": "0"+(i+1)+"　"}{title}</b>
                  {i<=pass && <p>{detail}</p>}
                </li>)}
              </ol>
            </>}
            {step===2 && !running && <>
              <div className={s.rounds} role="group" aria-label="历史试跑问题">
                {local && <button type="button" aria-pressed={reviewing} onClick={()=>setReviewing(true)}>日本三轮实测</button>}
                {sequence.map((id,i)=><button type="button" key={id} aria-pressed={!reviewing && round===i} onClick={()=>{setReviewing(false);setRound(i)}}>{trials[id].label}</button>)}
              </div>
              {reviewing ? <div className={s.review} aria-live="polite">
                <p><b>修复</b>开盖图改为引用闭盒成图，解决了锁孔重复和装饰变色的问题。</p>
                <p><b>复测</b>第二轮出现光雾，第三轮去掉光雾后，奖励描边变浅。</p>
                <p><b>取舍</b>第一轮的描边清晰、边缘干净。这个案例最终只更新开盒前后两项规则。</p>
              </div> : <div aria-live="polite" className={s.review}>
                <p><b>问题</b>{trial.issue}</p>
                <p><b>修正</b>{trial.fix}</p>
                <p><b>复查</b>{trial.check}</p>
              </div>}
              <button type="button" className={s.replay} onClick={()=>{setPass(0);setReviewing(local)}}>↻ 回放自动复测过程</button>
              <p className={s.request}>本次模拟 · {theme.trim()} · 将更新{assets.map(a=>a.name).join("、")}</p>
            </>}
            {step===3 && <>
              <p className={s.request}>{theme.trim()} · {requestTitle}</p>
              <dl className={s.review}>
                {assets.map(({name},i)=><div key={name}>
                  <dt>{name}</dt>
                  <dd>{summary[i]}</dd>
                </div>)}
              </dl>
              <p className={s.request}>参考图和生成顺序已随方案自动配置。验收后，AI 同步更新复测通过的规则，发布仍需单独授权。</p>
              {local && <div className={s.rounds} role="group" aria-label="查看更新结果">
                <button type="button" aria-pressed={showMarkets} onClick={()=>setShowMarkets(true)}>三国对比</button>
                <button type="button" aria-pressed={!showMarkets} onClick={()=>setShowMarkets(false)}>本次素材</button>
              </div>}
            </>}
            <div className={s.actions}>
              {step>0 && step<3 && <button type="button" onClick={()=>setStep(step-1)}>{running?"调整方案":"上一步"}</button>}
              {step===3 && local && <button type="button" onClick={()=>{setStep(2);setReviewing(true)}}>回看复盘</button>}
              {running ? <button type="button" onClick={()=>setPass(3)}>跳过回放，看结果 →</button> : <button type="button" className={studio.filled} disabled={!theme.trim()} onClick={advance}>{nextLabels[step]}</button>}
            </div>
          </div>
          <div className={s.canvas} data-step={step}>
            {running && local ? <>
              <strong>日本 · 烟花夜景｜第 {pass+1} 轮</strong>
              <div className={s.art}>
                {[pass, pass+1].map(i=><figure key={i}>
                  <div className={s.image}><Image unoptimized width={1560} height={1304} src={"/api/turntable-preview/review-image-trial-"+checks[i][0]+".webp"} alt={checks[i][1]}/></div>
                  <figcaption>{["修改前","第一轮","第二轮","第三轮"][i]}</figcaption>
                </figure>)}
              </div>
              <p>{checks[pass+1][2]}</p>
            </> : step===3 && local && showMarkets ? <MarketResults selected={market.id}/> : step===2 && reviewing ? <JapanReview/> : step===2 ? <>
              <strong className={s.example}>历史试跑复盘 · {trial.label}</strong>
              <div className={s.art}>
                {[true,false].map(before=><figure key={String(before)}>
                  <div className={s.image}><Diagram index={trialId===0?0:1} trial={trialId} before={before}/></div>
                  <figcaption>{before?"修正前":"修正后"}</figcaption>
                </figure>)}
              </div>
              <p>根据历史问题重绘的示意图{trialId===1?"，符号仅示意地区差异":""}</p>
              {!running && sequence.length>1 && <button type="button" className={s.next} onClick={()=>setRound((round+1)%sequence.length)}>{round===sequence.length-1?"回看第一个问题 ↺":"下一个问题 →"}</button>}
            </> : <>
            {step===1 && <strong className={s.flowTitle}>生成顺序与参考图</strong>}
            <div className={s.art}>
              {assets.map(({name,file,source},i)=>
                <figure key={file}>
                  {step===1 && <b className={s.frame}>{i===0?"首帧 · 开盒前":i===1?"尾帧 · 开盒后":"并行生成 · 奖励横幅"}</b>}
                  <div className={s.image}>
                    {local ? <TrialImage market={market} index={i}/> : <Diagram index={i}/>}
                  </div>
                  <figcaption>{step===0 ? name : step===1 ? (i===1 ?  <>{source}<br/>图 3 {reward.startsWith("当前")?"地区奖励":"专属奖励"} · 图 4 首帧成图</> : source) : name + " · 已更新"}</figcaption>
                </figure>)}
            </div>
            <p key={step}>{local?theme+" · 后台试跑":"素材示意"} · {step===0 ? "本次涉及 " + assets.length + " 项素材" : step===1 ? "横幅只生成底图，文字由客户端叠加" : "模拟更新结果"}</p>
            </>}
          </div>
        </div>
      </div>
    </section>
  );
}

"use client";

import Image from "next/image";
import { Suspense, use, useState } from "react";
import { useCaseText } from "./useCaseText";
import s from "./AiReskinCaseStudy.module.css";

export function ReskinAgentPreview({ agentUrl }: { agentUrl?: Promise<string | undefined> }) {
  const t = useCaseText();
  const [market, setMarket] = useState<"BR" | "JP">("BR");
  const examples = {
    BR: {
      label: t("巴西 · 圣诞节", "Brazil · Christmas"),
      question: t("圣诞转盘，画一片雪景怎么样？", "A snowy backdrop for the Christmas wheel?"),
      answer: t("巴西的圣诞节正值盛夏。试试把彩灯挂在棕榈树上，用柑橘切片做盘面，保留圣诞红和绿。", "Christmas falls in summer in Brazil. Try lights on palm trees and a citrus wheel in festive reds and greens."),
      art: [t("盛夏圣诞节", "Summer Christmas"), t("柑橘切片", "Citrus slice"), t("圣诞花衬衫", "Holiday shirt")],
    },
    JP: {
      label: t("日本 · 新年", "Japan · New Year"),
      question: t("怎么让人一眼看出是日本新年？", "How could the wheel evoke New Year in Japan?"),
      answer: t("用新年第一次日出做背景。红白绳结只装饰太鼓外沿，给盘面上的奖励数字留出干净的底色。", "Set the scene at the first sunrise of the year. Keep the red and white cord on the drum rim so the prize amounts stay legible."),
      art: [t("新年初日出", "First sunrise"), t("红白太鼓", "Taiko drum"), t("朱红法被", "Red happi coat")],
    },
  };
  const current = examples[market];
  return <section id="agent-preview" className={s.board} aria-labelledby="agent-title">
    <header className={s.boardIntro}>
      <p className={s.boardKicker}>{t("未来探索 · AI Agent 交互原型", "Future direction · Interactive AI agent prototype")}</p>
      <h2 id="agent-title">{t("生成第一张图之前，AI 能提醒我什么？", "What could an agent catch before the first image?")}</h2>
      <p className={s.boardDescription}>{t("我做了一版主题顾问原型。设计师先比较当地的节日意象、转盘造型和角色服装，选好后再把创意提示词带入工作台。", "I prototyped a theme advisor. Designers compare local references, wheel designs and outfits, then take their chosen direction into the workbench as a creative prompt.")}</p>
    </header>
    <div className={s.advisor}>
      <div className={s.conversation}>
        <div className={s.switcher} role="group" aria-label={t("主题顾问示例", "Theme advisor examples")}>
          {(["BR", "JP"] as const).map(code => <button type="button" key={code} aria-pressed={market === code}
            onClick={() => setMarket(code)}>{examples[code].label}</button>)}
        </div>
        <div aria-live="polite" aria-atomic="true">
          <h3>{current.question}</h3>
          <p>{current.answer}</p>
        </div>
        {agentUrl && <Suspense fallback={null}>
          <PrototypeLink url={agentUrl} market={market} />
        </Suspense>}
      </div>
      <div className={s.directions}>
        {["theme", "carrier", "outfit"].map((kind,i) => <figure key={kind}>
          <Image unoptimized src={`/creative/manekineko-meme/advisor/${market.toLowerCase()}-${kind}.svg`} alt="" width={140} height={128}/>
          <figcaption>{current.art[i]}</figcaption>
        </figure>)}
      </div>
    </div>
  </section>;
}

// Only this local-only action depends on the optional prototype server.
function PrototypeLink({ url, market }: { url: Promise<string | undefined>; market: string }) {
  const t = useCaseText();
  const href = use(url);
  return href ? <a href={`${href}?lab=theme&country=${market}&gameplay=turn_table`} target="_blank" rel="noreferrer">
    {t("体验主题顾问原型", "Open the local prototype")} <span aria-hidden="true">↗</span>
  </a> : null;
}

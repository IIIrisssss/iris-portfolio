"use client";

import { useEffect } from "react";
import { useCaseText } from "./useCaseText";
import { manualDays, platformDays, qrDays, savedDays, timeReduction, wheelDays } from "./reskinEffort";
import { AiReskinWorkflow } from "./AiReskinWorkflow";
import { ReskinSkill } from "./ReskinSkill";
import { ReskinClips } from "./ReskinClips";
import { ReskinStory } from "./ReskinStory";
import { ReskinComparison } from "./ReskinComparison";
import { CreativeCaseStudyBack } from "./CreativeCaseStudyBack";
import { CreativeCaseStudyNav } from "./CreativeCaseStudyNav";
import { TurntableWorkbenchEmbed } from "./TurntableWorkbenchEmbed";

import "./CreativeCaseStudy.css";
import styles from "./AiReskinCaseStudy.module.css";
import metrics from "./MaterialWorkflowCaseStudy.module.css";

type Props = { showWorkbench: boolean; agentUrl?: Promise<string | undefined> };

export function AiReskinCaseStudy({ showWorkbench }: Props) {
  const t = useCaseText();

  // The browser anchors the English server layout before the saved language reflows it.
  useEffect(() => {
    const hash = window.location.hash;
    if (!hash || !document.getElementById(hash.slice(1))?.closest("article")) return;
    const controller = new AbortController();
    const cancel = () => controller.abort();
    for (const event of ["wheel", "touchstart", "pointerdown", "keydown"]) {
      window.addEventListener(event, cancel, { passive: true, signal: controller.signal });
    }
    document.fonts.ready.then(() => requestAnimationFrame(() => requestAnimationFrame(() => {
      if (!controller.signal.aborted && location.hash === hash) {
        document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: "instant", block: "start" });
      }
      cancel();
    })));
    return cancel;
  }, []);
  return (
    <main className={`creative-case-study ${styles.page}`}>
      <CreativeCaseStudyBack />
      <CreativeCaseStudyNav slug="manekineko-meme" />

      <article className={`${styles.caseStudy} ${styles.reskin}`} aria-labelledby="ai-reskin-title">
        <div className={styles.banner} aria-hidden="true" />

        <div className={styles.overview}>
          <header className={styles.intro}>
            <h1 id="ai-reskin-title">
              <span>{t("TikTok 激励玩法 ·", "TikTok Rewards ·")}</span>{" "}
              <span>{t("AI 换肤平台", "AI Reskin Platform")}</span>
            </h1>
            <p>{t("为节日换肤提供可跨玩法复用的视觉方案，并贯通素材生成、场景适配与素材包交付。", "A shared visual approach for seasonal campaigns across games, from creating assets and adapting them to each scene through to delivery.")}</p>
          </header>

          <section className={styles.section} aria-labelledby="ai-reskin-role">
            <h2 id="ai-reskin-role">{t("我的工作", "My role")}</h2>
            <p>{t("负责 AI 换肤平台主视觉与延展素材的生成工作流设计，在节点式 AI 平台完成前期原型搭建与效果验证，定义跨玩法可复用的参考图架构、生成依赖关系及视觉约束，并与研发协作完成生成流程的平台化落地。", "I designed the AI reskinning platform’s workflow for generating key visuals and supporting assets. I built and tested an early prototype on a node-based AI platform, defined how reference images, generation dependencies and visual constraints could be reused across game modes, and worked with engineers to integrate the workflow into the platform.")}</p>
          </section>

          <section className={styles.section} aria-labelledby="ai-reskin-background">
            <h2 id="ai-reskin-background">{t("项目背景", "Project background")}</h2>
            <p>{t("节日活动通常涉及多个玩法的同步换肤。各玩法需保持主题视觉上的一致性，同时满足各自的场景、组件与动效要求。项目将视觉适配规则纳入统一的 AI 换肤流程，减少跨玩法延展和素材配置中的重复工作。", "Seasonal campaigns often span several games. Each game needs a consistent visual identity while meeting its own scene, component and animation requirements. Shared rules reduce repeated design and configuration work.")}</p>
          </section>
        </div>

        <div className={styles.details}>
          <section className={styles.section} aria-labelledby="ai-reskin-capabilities">
            <h2 id="ai-reskin-capabilities">{t("平台能力", "Platform capabilities")}</h2>
            <p>{t("平台以玩法为配置单位、主题主视觉为共用输入。设计师确认主题方向的参考图和共用 IP 形象后，平台依据各玩法的配置生成主视觉及延展素材，并同步将结果映射至对应素材包，支持逐项预览、调整与验收。", "Each game has its own configuration and shares a theme with the others. Once the designer confirms the visual references and character, the platform generates the key visual and supporting assets for each game, maps them to the right asset packs and lets the designer preview, adjust and review each item.")}</p>
            <p>{t("生成和交付由同一套配置衔接，缩短从视觉生产到动效生产，再到素材包交付的时间。", "Using the same configuration for generation and delivery shortens the path from artwork to animation to the final asset pack.")}</p>
          </section>

          <section className={styles.section} aria-labelledby="ai-reskin-next">
            <h2 id="ai-reskin-next">{t("后续探索", "Future exploration")}</h2>
            <p>{t("将已验证的换肤规则封装为 Skill，用于新玩法的配置匹配与素材延展，减少逐项拆解所需的人力，将设计调整集中在新玩法特有的场景与组件。", "Package proven reskinning rules as a Skill to match configurations and adapt assets for new games. This frees designers to focus on scenes and components unique to each game.")}</p>
          </section>
        </div>

        <ReskinComparison local={showWorkbench}>
          <section className={`${metrics.results} ${styles.effort}`} aria-labelledby="reskin-efficiency">
            <h3 id="reskin-efficiency">{t("交付用时估算 · 一位设计师完成转盘与扫码助力换肤", "Estimated delivery time for one designer across both games")}</h3>
            <dl>
              <div>
                <dt>{t("原流程用时", "Manual workflow")}</dt>
                <dd>{manualDays} <small>{t("天", "days")}</small></dd>
                <dd>{t(`转盘 ${wheelDays} 天，扫码助力 ${qrDays} 天`, `${wheelDays} days for the wheel and ${qrDays} for QR invites`)}</dd>
              </div>
              <div>
                <dt>{t("使用换肤平台", "With the platform")}</dt>
                <dd>{platformDays} <small>{t("天", "days")}</small></dd>
                <dd>{t("复用角色和版式，含调整与验收", "Reusing the character and layouts, including edits and review")}</dd>
              </div>
              <div>
                <dt>{t("预计用时缩短", "Estimated time saved")}</dt>
                <dd>{timeReduction}</dd>
                <dd>{t(`两套玩法合计节省约 ${savedDays} 个工作日`, `About ${savedDays} working days saved across both games`)}</dd>
              </div>
            </dl>
          </section>
        </ReskinComparison>

        <ReskinStory />

        <TurntableWorkbenchEmbed local={showWorkbench} />
        <ReskinClips />
        <ReskinSkill key={t("zh", "en")} />
        <AiReskinWorkflow />
      </article>
    </main>
  );
}

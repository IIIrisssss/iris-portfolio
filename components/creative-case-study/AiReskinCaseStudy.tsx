"use client";

import { useCaseText } from "./useCaseText";
import { manualDays, platformDays, qrDays, savedDays, timeReduction, wheelDays } from "./reskinEffort";
import { AiReskinWorkflow } from "./AiReskinWorkflow";
import { ReskinSkill } from "./ReskinSkill";
import { ReskinComparison } from "./ReskinComparison";
import { ReskinAgentPreview } from "./ReskinAgentPreview";
import { CreativeCaseStudyBack } from "./CreativeCaseStudyBack";
import { CreativeCaseStudyNav } from "./CreativeCaseStudyNav";
import { TurntableWorkbenchEmbed } from "./TurntableWorkbenchEmbed";

import "./CreativeCaseStudy.css";
import styles from "./AiReskinCaseStudy.module.css";
import metrics from "./MaterialWorkflowCaseStudy.module.css";

type Props = { showWorkbench: boolean; agentUrl?: Promise<string | undefined> };

export function AiReskinCaseStudy({ showWorkbench, agentUrl }: Props) {
  const t = useCaseText();
  return (
    <main className={`creative-case-study ${styles.page}`}>
      <CreativeCaseStudyBack />
      <CreativeCaseStudyNav slug="manekineko-meme" />

      <article className={`${styles.caseStudy} ${styles.reskin}`} aria-labelledby="ai-reskin-title">
        <div className={styles.banner} aria-hidden="true" />

        <div className={styles.overview}>
          <header className={styles.intro}>
            <h1 id="ai-reskin-title">
              <span>{t("TikTok 激励玩法", "TikTok Rewards")}</span>{" "}
              <span>{t("智能换肤平台", "AI Reskin Platform")}</span>
            </h1>
            <p>{t("从一张节日主视觉出发，为转盘和扫码助力制作两套素材包。", "One seasonal identity for the prize wheel and QR invites, from key art to final asset packs.")}</p>
          </header>
          <section className={styles.section} aria-labelledby="ai-reskin-background">
            <h2 id="ai-reskin-background">{t("设计挑战", "The challenge")}</h2>
            <p>{t("同一个角色，换了玩法就要换动作。每个入口的版式都是固定的，怎样让人一眼认出角色，也知道下一步该做什么？", "The same character needs different poses in each game. With fixed layouts, both the character and the action have to read at every size.")}</p>
          </section>
          <section className={styles.section} aria-labelledby="ai-reskin-role">
            <h2 id="ai-reskin-role">{t("我的工作", "My role")}</h2>
            <p>{t("我定义了哪些角色特征需要保持一致，哪些动作要随玩法变化。我和研发一起把这些规则对应到素材位，再用返修案例验证。", "I defined which details should carry across games and which needed their own treatment. I worked with engineers to map those rules to asset slots and tested them against real revisions.")}</p>
          </section>
        </div>

        <ReskinComparison local={showWorkbench}>
          <section className={`${metrics.results} ${styles.effort}`} aria-labelledby="reskin-efficiency">
            <h3 id="reskin-efficiency">{t("一位设计师完成两套玩法换肤，预计能省多少时间？", "How much time can one designer save across both games?")}</h3>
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

        <TurntableWorkbenchEmbed local={showWorkbench} />
        <ReskinSkill key={t("zh", "en")} local={showWorkbench} />
        <ReskinAgentPreview agentUrl={agentUrl} />
        <AiReskinWorkflow />
      </article>
    </main>
  );
}

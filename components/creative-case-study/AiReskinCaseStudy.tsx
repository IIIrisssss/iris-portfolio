import { canUseLocalWorkbench } from "@/lib/local-workbench";
import { AiReskinWorkflow } from "./AiReskinWorkflow";
import { ReskinSkill } from "./ReskinSkill";
import { CreativeCaseStudyBack } from "./CreativeCaseStudyBack";
import { CreativeCaseStudyNav } from "./CreativeCaseStudyNav";
import { TurntableWorkbenchEmbed } from "./TurntableWorkbenchEmbed";

import "./CreativeCaseStudy.css";
import styles from "./AiReskinCaseStudy.module.css";
import metrics from "./MaterialWorkflowCaseStudy.module.css";

export async function AiReskinCaseStudy() {
  const showWorkbench = await canUseLocalWorkbench();
  return (
    <main className={`creative-case-study ${styles.page}`}>
      <CreativeCaseStudyBack />
      <CreativeCaseStudyNav slug="manekineko-meme" />

      <article className={styles.caseStudy} lang="zh-CN" aria-labelledby="ai-reskin-title">
        <div className={styles.banner} aria-hidden="true" />

        <div className={styles.overview}>
          <header className={styles.intro}>
            <h1 id="ai-reskin-title">
              <span>TikTok 激励玩法 ·</span>{" "}
              <span>AI 换肤平台</span>
            </h1>
            <p>为节日换肤提供可跨玩法复用的视觉方案，并贯通素材生成、场景适配与素材包交付。</p>
          </header>

          <section className={styles.section} aria-labelledby="ai-reskin-role">
            <h2 id="ai-reskin-role">我的工作</h2>
            <p>
              负责首批玩法的素材结构拆解与 AI 换肤规则设计，定义各市场的主题风格、玩法版式约束及主视觉生成与延展流程，协同研发完成配置验证、上线问题跟进与复测。
            </p>
          </section>

          <section className={styles.section} aria-labelledby="ai-reskin-background">
            <h2 id="ai-reskin-background">项目背景</h2>
            <p>
              节日活动通常涉及多个玩法的同步换肤。各玩法需保持主题视觉上的一致性，同时满足各自的场景、组件与动效要求。项目将视觉适配规则纳入统一的 AI 换肤流程，减少跨玩法延展和素材配置中的重复工作。
            </p>
          </section>
        </div>

        <div className={styles.details}>
          <section className={styles.section} aria-labelledby="ai-reskin-capabilities">
            <h2 id="ai-reskin-capabilities">平台能力</h2>
            <p>
              平台以玩法为配置单位、主题主视觉为共用输入。设计师确认主题方向的参考图和共用 IP 形象后，平台依据各玩法的配置生成主视觉及延展素材，并同步将结果映射至对应素材包，支持逐项预览、调整与验收。
            </p>
            <p>
              生成和交付由同一套配置衔接，缩短从视觉生产到动效生产，再到素材包交付的时间。
            </p>
          </section>

          <section className={styles.section} aria-labelledby="ai-reskin-next">
            <h2 id="ai-reskin-next">后续探索</h2>
            <p>
              将已验证的换肤规则封装为 Skill，用于新玩法的配置匹配与素材延展，减少逐项拆解所需的人力，将设计调整集中在新玩法特有的场景与组件。
            </p>
          </section>
        </div>

        <section className={metrics.results} aria-labelledby="reskin-efficiency">
          <h3 id="reskin-efficiency">转盘与扫码换肤，预计能省多少制作时间？</h3>
          <p>以日本感恩祭和巴西圣诞季为例，设计师确认主视觉后，平台按各玩法的尺寸和版式批量生成素材，自动填入对应位置。验收时，设计师可以单独重做有问题的素材，保留已通过的部分。</p>
          <dl>
            <div><dt>转盘 · 预计制作效率</dt><dd>4.2 倍</dd><dd>5 个工作日 → 约 9.6 小时</dd></div>
            <div><dt>扫码 · 预计制作效率</dt><dd>3.2 倍</dd><dd>2 个工作日 → 约 5 小时</dd></div>
            <div><dt>预计耗时降幅</dt><dd>69%–76%</dd><dd>扫码约 69% · 转盘约 76%</dd></div>
          </dl>
          <details>
            <summary>查看工时估算方法与适用范围</summary>
            <p>按每天 8 小时、同一玩法交付范围相当估算。转盘从 40 小时缩短至约 9.6 小时，节省约 30.4 小时。扫码从 16 小时缩短至约 5 小时，节省约 11 小时。</p>
            <p>效率倍数用原工时除以新工时，耗时降幅用节省的工时除以原工时。69%–76% 表示两个案例各自的降幅范围，未按任务量加权。</p>
          </details>
        </section>

        {showWorkbench && <TurntableWorkbenchEmbed />}
        <ReskinSkill local={showWorkbench} />
        <AiReskinWorkflow />
      </article>
    </main>
  );
}

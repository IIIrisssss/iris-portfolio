import Image from "next/image";
import { CreativeCaseStudyBack } from "./CreativeCaseStudyBack";
import { CreativeCaseStudyNav } from "./CreativeCaseStudyNav";
import { MaterialBatch } from "./MaterialBatch";
import { MaterialRotation } from "./MaterialRotation";
import { MaterialWorkbench } from "./MaterialWorkbench";

import "./CreativeCaseStudy.css";
import layout from "./AiReskinCaseStudy.module.css";
import styles from "./MaterialWorkflowCaseStudy.module.css";

const reviewDemo = "https://creative-review-workbench.vercel.app/?preview=1";
const feedStudio = "https://iris-feed-banner-studio.vercel.app/";

const placements = [
  {
    label: "Feed Banner", size: "390 × 330", frame: styles.feed,
    art: "br-scan-03", alt: "巴西摇滚节扫码，戴墨镜的小狗举起手机，另一只手指向扫码图标",
    text: "近方形画幅能同时呈现角色动作和手机屏幕。小狗将手机举到脸旁，另一只手指向扫码图标，突出参与方式。",
  },
  {
    label: "In-app Push", size: "48 × 48", frame: styles.push,
    art: "br-icon-01", alt: "巴西扫码，小图标里只保留扫码图案、金币和少量装饰",
    text: "通知栏里的图标只有 48 像素宽。保留扫码图标和金币，省去角色，减少轮廓重叠，方便用户快速辨认。",
  },
  {
    label: "任务页弹窗", size: "300 × 116", frame: styles.popup,
    art: "br-wide-06", alt: "巴西转盘，躺椅上的小狗和转盘左右并排",
    text: "横向构图限制了角色的高度。小狗采用躺姿，与转盘左右并排，帽子和盘面都能完整露出。",
  },
] as const;

const chapters = [
  ["batch-generation", "批量生成"],
  ["material-workbench", "设计评审"],
  ["feed-banner-studio", "预览与交付"],
  ["material-outlook", "后续规划"],
] as const;

export function MaterialWorkflowCaseStudy() {
  return (
    <main className={`creative-case-study ${layout.page}`}>
      <CreativeCaseStudyBack />
      <CreativeCaseStudyNav slug="project-06" />

      <article className={layout.caseStudy} lang="zh-CN" aria-labelledby="material-workflow-title">
        <div className={styles.coverPlaceholder} aria-hidden="true" />

        <div className={layout.overview}>
          <header className={layout.intro}>
            <h1 id="material-workflow-title">
              <span>TikTok 激励玩法 ·</span>{" "}
              <span>AIGC 素材工作流</span>
            </h1>
            <p>同一玩法，多种画面。为高频曝光的活动入口持续提供可轮换的素材。</p>
          </header>

          <section className={layout.section}>
            <h2>职责范围</h2>
            <p>负责部分市场与玩法的生成工作流设计和 Prompt 编写，以及智能素材工作台、Feed Banner Studio 的设计与搭建。</p>
          </section>

          <section className={layout.section}>
            <h2>项目背景</h2>
            <p>转盘、扫码等活动长期占用同一入口。即使定期换肤，单张素材反复曝光仍容易引起视觉疲劳。设计需要在同一主题下持续更新画面，同时保留用户熟悉的玩法特征。</p>
          </section>
        </div>

        <nav className={styles.chapters} aria-label="项目章节">
          {chapters.map(([id, label], i) => (
            <a key={id} href={`#${id}`}><span>0{i + 1}</span>{label}</a>
          ))}
        </nav>

        <section className={styles.generation} id="batch-generation" aria-labelledby="batch-heading">
          <p className={styles.kicker}>01　批量生成</p>
          <header className={layout.boardIntro}>
            <h2 id="batch-heading">同一入口，多组创意轮换</h2>
          </header>
          <p className={layout.boardDescription}>
            在同一段模拟信息流中，巴西摇滚节转盘出现了三次。左侧反复播放小狗拨动转盘的动效。右侧的小狗先弹电吉他，再拿起话筒，最后戴着星形眼镜踩上音箱。三条创意沿用同一款闪电指针转盘和奖励文案，让用户一眼认出活动，每次又能看到新内容。
          </p>
          <MaterialRotation />
          <section className={styles.results} aria-labelledby="material-results">
            <h3 id="material-results">智能素材上线后的点击表现</h3>
            <p>巴西转盘异形卡在 Main 和 Lite 两端的有效点击率均有提升，Main 端的相对增幅超过 Lite 端的两倍。按市场、客户端和触点分别复盘，有助于确定下一批素材的选题。</p>
            <dl>
              <div><dt>韩国 Main · 扫码异形卡</dt><dd>+52%</dd><dd>PV CTR</dd></div>
              <div><dt>巴西 Main · 转盘异形卡</dt><dd>+19.91%</dd><dd>触点有效点击率</dd></div>
              <div><dt>巴西 Lite · 转盘异形卡</dt><dd>+8.17%</dd><dd>触点有效点击率</dd></div>
            </dl>
            <details>
              <summary>2026 Q3 部分实验结果 · 查看数据口径与其他案例</summary>
              <p>以上数字是各实验记录的相对变化。不同市场、触点和指标分开统计，不能直接相加，也不能单独归因于轮换次数。</p>
              <p>日本 Pro 的金猪 Feed 弹窗 PV CTR 从 6.08% 升至 7.148%，增加 1.068 个百分点。</p>
            </details>
          </section>

          <header className={`${layout.boardIntro} ${styles.subhead}`}>
            <h2>从活动页提取固定元素，按玩法设计变化</h2>
          </header>
          <p className={layout.boardDescription}>
            活动页决定入口需要沿用的角色造型和关键道具。Prompt 则定义动作、配饰和构图的变化范围。批量生成静态图后，设计团队选出动作清晰、轮廓差异明显的方案，再制作动效。
          </p>
          <MaterialBatch />
          <header className={`${layout.boardIntro} ${styles.subhead}`}>
            <h2>不同触点的构图约束</h2>
          </header>
          <p className={layout.boardDescription}>画幅和展示尺寸决定主体数量、大小比例和排列方向。这些条件在生成前就写入 Prompt。下图展示了巴西市场的三个触点，虚线表示各自的画幅。</p>
          <div className={styles.placements}>
            {placements.map(({ label, size, art, frame, text, alt }) => (
              <figure key={label}>
                <div className={styles.placementArt}>
                  <div className={frame}>
                    <Image src={`/creative/project-06/batches/${art}.webp`} alt={alt} fill unoptimized />
                  </div>
                </div>
                <figcaption>
                  <h3>{label}<span>{size}</span></h3>
                  <p>{text}</p>
                </figcaption>
              </figure>
            ))}
          </div>
        </section>

        <MaterialWorkbench id="material-workbench" title="智能素材工作台" href={reviewDemo}
          step="02" purpose="设计评审与案例复用">
          <p>同一批画面只替换小道具，用户快速滑动时很难察觉差异。工作台支持同批对照，方便设计师比较姿势与轮廓，再通过手机预览检查动效中是否出现指针或奖励遮挡。</p>
          <p>工作台目前由设计团队试用。评分理由与对应画面一起保存，反复出现的优点和问题经设计师确认后写入新版 Skill，为后续编写 Prompt 和筛选素材提供案例。</p>
          <p className={styles.note}>演示版支持评分、选择理由和合成 Skill 草稿。刷新后，评分和版本记录重置。</p>
        </MaterialWorkbench>

        <MaterialWorkbench id="feed-banner-studio" title="Feed Banner Studio" href={feedStudio}
          step="03" purpose="多设备预览与批量送审">
          <p>过去，设计师需要在 Figma 中逐张套用界面模板，替换当地语言文案、调整背景并导出。Feed Banner Studio 让整批素材共用一套预览设置，文案有改动时只需修改一次。</p>
          <ol className={styles.reviewSteps}>
            <li><h3>批量导入</h3><p>整批拖入图片和透明动效，统一设置标题、插槽和按钮。运营与 PO 可以直接查看素材在信息流中的呈现效果。</p></li>
            <li><h3>跨设备检查</h3><p>手机和平板预览可对照检查背景向两侧延展后是否露边，以及不同语言的文案是否换行、截断或遮挡主视觉。</p></li>
            <li><h3>一键批量导出</h3><p>整批导出预览图或视频，供合规团队逐项核对画面和文案。Main 端部分活动还需提交主架构审核。</p></li>
          </ol>
        </MaterialWorkbench>

        <section className={styles.outlook} id="material-outlook" aria-labelledby="outlook-heading">
          <p className={styles.kicker}>04　后续规划</p>
          <header className={layout.boardIntro}><h2 id="outlook-heading">智能素材的平台化建设</h2></header>
          <p className={layout.boardDescription}>后续计划将素材批量生成、设计评审、预览和送审整合到同一平台。设计、运营、市场与合规团队可按批次核对画面和文案。审核通过后，可直接在平台上发布投放计划，将对应素材更新到线上。</p>
        </section>
      </article>
    </main>
  );
}

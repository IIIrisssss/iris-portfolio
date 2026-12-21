"use client";

import { useCaseText } from "./useCaseText";
import Image from "next/image";
import { CreativeCaseStudyBack } from "./CreativeCaseStudyBack";
import { CreativeCaseStudyNav } from "./CreativeCaseStudyNav";
import { MaterialBatch } from "./MaterialBatch";
import { MaterialDots } from "./MaterialDots";
import { MaterialHero } from "./MaterialHero";
import { MaterialRotation } from "./MaterialRotation";
import { MaterialWorkbench } from "./MaterialWorkbench";

import "./CreativeCaseStudy.css";
import layout from "./AiReskinCaseStudy.module.css";
import styles from "./MaterialWorkflowCaseStudy.module.css";

const reviewDemo = "https://creative-review-workbench.vercel.app/?preview=1";
const feedStudio = "https://iris-feed-banner-studio.vercel.app/";

export function MaterialWorkflowCaseStudy() {
  const t = useCaseText();
  const placements = [
    {
      label: "Feed Banner", size: "390 × 330", frame: styles.feed,
      art: "br-scan-03", alt: t("巴西摇滚节扫码，戴墨镜的小狗举起手机，另一只手指向扫码图标", "A dog in sunglasses points to the scan icon on a phone for Brazil’s rock festival."),
      text: t("近方形画幅能同时呈现角色动作和手机屏幕。小狗将手机举到脸旁，另一只手指向扫码图标，突出参与方式。", "The almost square frame fits both the gesture and the screen. The dog holds the phone at face level and points to the scan icon to show how to join."),
    },
    {
      label: "In-app Push", size: "48 × 48", frame: styles.push,
      art: "br-icon-01", alt: t("巴西扫码，小图标里只保留扫码图案、金币和少量装饰", "The Brazilian scan icon with a coin and minimal decoration."),
      text: t("通知栏里的图标只有 48 像素宽。保留扫码图标和金币，省去角色，减少轮廓重叠，方便用户快速辨认。", "At just 48 pixels wide, the notification icon keeps the scan symbol and coins. Removing the character prevents overlapping silhouettes."),
    },
    {
      label: t("任务页弹窗", "Task pop-up"), size: "300 × 116", frame: styles.popup,
      art: "br-wide-06", alt: t("巴西转盘，躺椅上的小狗和转盘左右并排", "A dog reclines beside a prize wheel in Brazil."),
      text: t("横向构图限制了角色的高度。小狗采用躺姿，与转盘左右并排，帽子和盘面都能完整露出。", "In this shallow frame, a reclining pose lets the hat and the entire wheel fit side by side."),
    },
  ] as const;

  const chapters = [
    ["batch-generation", t("批量生成", "Batch creation")],
    ["material-workbench", t("设计评审", "Review")],
    ["feed-banner-studio", t("预览与交付", "Preview & delivery")],
    ["material-outlook", t("后续规划", "Next steps")],
  ] as const;

  return (
    <main className={`creative-case-study ${layout.page}`}>
      <CreativeCaseStudyBack label={t("返回", "Back")} />
      <CreativeCaseStudyNav slug="project-06" />

      <article className={`${layout.caseStudy} ${styles.workflow}`} aria-labelledby="material-workflow-title">
        <MaterialHero />

        <div className={`${layout.overview} ${styles.overview}`}>
          <header className={layout.intro}>
            <h1 id="material-workflow-title">
              <span>{t("TikTok 激励玩法", "TikTok Rewards")}</span>{" "}
              <span>{t("AIGC 智能素材工作流", "AIGC Asset Workflow")}</span>
            </h1>
            <p>{t("同一玩法，多种画面。为高频曝光的活动入口持续提供可轮换的素材。", "Fresh visuals for one game. Multiple creative variations rotate in frequently seen placements.")}</p>
          </header>

          <section className={layout.section}>
            <h2>{t("职责范围", "My role")}</h2>
            <p>{t("负责部分市场与玩法的生成工作流设计和 Prompt 编写，以及智能素材工作台、Feed Banner Studio 的设计与搭建。", "I designed generation workflows and wrote prompts for selected markets and games. I also designed and built the asset review workbench and Feed Banner Studio.")}</p>
          </section>

          <section className={layout.section}>
            <h2>{t("项目背景", "Context")}</h2>
            <p>{t("转盘、扫码等活动长期占用同一入口。即使定期换肤，单张素材反复曝光仍容易引起视觉疲劳。设计需要在同一主题下持续更新画面，同时保留用户熟悉的玩法特征。", "Prize wheels and scan campaigns can occupy the same placement for months. Even with seasonal updates, a repeated image loses its impact. Our challenge was to keep the game recognisable while refreshing the artwork.")}</p>
          </section>
        </div>

        <nav className={styles.chapters} aria-label={t("项目章节", "Project chapters")}>
          {chapters.map(([id, label], i) => (
            <a key={id} href={`#${id}`}><span>0{i + 1}</span>{label}</a>
          ))}
        </nav>

        <section className={styles.generation} id="batch-generation" aria-labelledby="batch-heading">
          <p className={styles.kicker}>{t("01　批量生成", "01　Batch creation")}</p>
          <header className={layout.boardIntro}>
            <h2 id="batch-heading">{t("同一入口，多组创意轮换", "One placement, multiple creative variations")}</h2>
          </header>
          <p className={layout.boardDescription}>
            {t("在同一段模拟信息流中，巴西摇滚节转盘出现了三次。左侧反复播放小狗拨动转盘的动效。右侧的小狗先弹电吉他，再拿起话筒，最后戴着星形眼镜踩上音箱。三条创意沿用同一款闪电指针转盘和奖励文案，让用户一眼认出活动，每次又能看到新内容。", "The Brazilian rock festival wheel appears three times in each simulated feed. On the left, the dog repeats a single gesture. On the right, it plays guitar, takes the microphone, then steps onto a speaker in star-shaped glasses. The lightning pointer and reward copy stay constant so viewers recognise the game.")}
          </p>
          <MaterialRotation />
          <section className={styles.results} aria-labelledby="material-results">
            <h3 id="material-results">{t("智能素材上线后的点击表现", "Click performance after launch")}</h3>
            <p>{t("巴西转盘异形卡在 Main 和 Lite 两端的有效点击率均有提升，Main 端的相对增幅超过 Lite 端的两倍。按市场、客户端和触点分别复盘，有助于确定下一批素材的选题。", "Effective click-through rates for Brazil’s custom wheel cards rose on both Main and Lite. The relative increase on Main was more than double the increase on Lite. Comparing each market, app and placement separately helps guide the next batch.")}</p>
            <dl>
              <div><dt>{t("韩国 Main · 扫码异形卡", "Korea Main · Scan card")}</dt><dd>+52%</dd><dd>PV CTR</dd></div>
              <div><dt>{t("巴西 Main · 转盘异形卡", "Brazil Main · Wheel card")}</dt><dd>+19.91%</dd><dd>{t("触点有效点击率", "Effective CTR")}</dd></div>
              <div><dt>{t("巴西 Lite · 转盘异形卡", "Brazil Lite · Wheel card")}</dt><dd>+8.17%</dd><dd>{t("触点有效点击率", "Effective CTR")}</dd></div>
            </dl>
            <details>
              <summary>{t("2026 Q3 部分实验结果 · 查看数据口径与其他案例", "Q3 2026 experiments · Methods and other examples")}</summary>
              <p>{t("以上数字是各实验记录的相对变化。不同市场、触点和指标分开统计，不能直接相加，也不能单独归因于轮换次数。", "Each figure is a relative change from a separate experiment. Results from different markets, placements and metrics cannot be added together or attributed to rotation alone.")}</p>
              <p>{t("日本 Pro 的金猪 Feed 弹窗 PV CTR 从 6.08% 升至 7.148%，增加 1.068 个百分点。", "On Japan Pro, PV CTR for the golden pig feed pop-up rose from 6.08% to 7.148%, an increase of 1.068 percentage points.")}</p>
            </details>
          </section>

          <header className={`${layout.boardIntro} ${styles.subhead}`}>
            <h2>{t("从活动页提取固定元素，按玩法设计变化", "What stays consistent and what changes?")}</h2>
          </header>
          <p className={layout.boardDescription}>
            {t("活动页决定入口需要沿用的角色造型和关键道具。Prompt 则定义动作、配饰和构图的变化范围。批量生成静态图后，设计团队选出动作清晰、轮廓差异明显的方案，再制作动效。", "The campaign page sets the character design and key props. Prompts define how gestures, accessories and framing can vary. Designers pick distinct poses and silhouettes from each batch of stills before adding motion.")}
          </p>
          <MaterialBatch />
          <header className={`${layout.boardIntro} ${styles.subhead}`}>
            <h2>{t("不同触点的构图约束", "Composition by placement")}</h2>
          </header>
          <p className={layout.boardDescription}>{t("画幅和展示尺寸决定主体数量、大小比例和排列方向。这些条件在生成前就写入 Prompt。下方以巴西市场为例，四角标记勾勒出每个触点的画幅。", "Aspect ratio and display size determine the number, scale and arrangement of subjects. These constraints go into the prompt. The corner marks show the frame for each placement in Brazil.")}</p>
          <div className={styles.placements}>
            {placements.map(({ label, size, art, frame, text, alt }) => (
              <figure key={label}>
                <div className={styles.placementArt}>
                  <MaterialDots />
                  <div className={`${styles.guide} ${frame}`}>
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

        <MaterialWorkbench id="material-workbench" title={t("智能素材工作台", "Smart Asset Workbench")} href={reviewDemo}
          step="02" purpose={t("设计评审与案例复用", "Design review and reusable examples")}>
          <p>{t("同一批画面只替换小道具，用户快速滑动时很难察觉差异。工作台支持同批对照，方便设计师比较姿势与轮廓，再通过手机预览检查动效中是否出现指针或奖励遮挡。", "Small changes to props are easy to miss in a fast-moving feed. Compare poses and silhouettes side by side, then use the phone preview to check that the animation keeps the pointer and rewards visible.")}</p>
          <p>{t("工作台目前由设计团队试用。评分理由与对应画面一起保存，反复出现的优点和问题经设计师确认后写入新版 Skill，为后续编写 Prompt 和筛选素材提供案例。", "The design team is piloting the workbench. Review notes stay linked to each image. Designers can turn recurring observations into a revised Skill to guide future prompts and selection.")}</p>
          <p className={styles.note}>{t("演示版支持评分、选择理由和合成 Skill 草稿。刷新后，评分和版本记录重置。", "Try scoring, selecting reasons and drafting a Skill. Refreshing the demo resets scores and version history.")}</p>
        </MaterialWorkbench>

        <MaterialWorkbench id="feed-banner-studio" title="Feed Banner Studio" href={feedStudio}
          step="03" purpose={t("多设备预览与批量送审", "Device previews and batch review")}>
          <p>{t("过去，设计师需要在 Figma 中逐张套用界面模板，替换当地语言文案、调整背景并导出。Feed Banner Studio 让整批素材共用一套预览设置，文案有改动时只需修改一次。", "Designers previously applied Figma templates, localised copy, adjusted backgrounds and exported each item by hand. Feed Banner Studio shares preview settings across a batch, so copy changes only need to be made once.")}</p>
          <ol className={styles.reviewSteps}>
            <li><h3>{t("批量导入", "Batch import")}</h3><p>{t("整批拖入图片和透明动效，统一设置标题、插槽和按钮。运营与 PO 可以直接查看素材在信息流中的呈现效果。", "Drop in images and transparent animations, then set titles, slots and buttons for the whole batch. Product and operations teams can check the result in the feed.")}</p></li>
            <li><h3>{t("跨设备检查", "Check across devices")}</h3><p>{t("手机和平板预览可对照检查背景向两侧延展后是否露边，以及不同语言的文案是否换行、截断或遮挡主视觉。", "Compare phone and tablet views for exposed edges, wrapping, truncation and text that covers the key visual in different languages.")}</p></li>
            <li><h3>{t("一键批量导出", "Batch export")}</h3><p>{t("整批导出预览图或视频，供合规团队逐项核对画面和文案。Main 端部分活动还需提交主架构审核。", "Export stills or videos together for compliance review of artwork and copy. Some Main campaigns require an additional app architecture review.")}</p></li>
          </ol>
        </MaterialWorkbench>

        <section className={styles.outlook} id="material-outlook" aria-labelledby="outlook-heading">
          <p className={styles.kicker}>{t("04　后续规划", "04　Next steps")}</p>
          <header className={layout.boardIntro}><h2 id="outlook-heading">{t("智能素材的平台化建设", "Building a shared asset platform")}</h2></header>
          <p className={layout.boardDescription}>{t("智能素材平台正在建设中，目标是逐步覆盖所有活动玩法。平台将按市场、玩法和触点接入现有的生成工作流，让 PO、设计师和研发人员都能参与素材生产。", "The platform is in development. The aim is to connect generation workflows by market, game and placement so that product, design and engineering teams can all take part.")}</p>
          <p className={layout.boardDescription}>{t("以巴西摇滚节转盘为例，团队今后可在同一平台批量生成 Feed Banner、预览投放效果，并完成设计评审和合规审核。审核通过后，即可发布投放计划，更新线上素材。", "For Brazil’s rock festival wheel, the team could generate feed banners, preview placements and complete design and compliance reviews in one place. Once approved, a release plan would update the live assets.")}</p>
        </section>
      </article>
    </main>
  );
}

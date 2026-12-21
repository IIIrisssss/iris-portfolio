import Image from "next/image";
import { useCaseText } from "./useCaseText";
import s from "./ReskinFlow.module.css";

export const flowViews = ["steps", "reuse", "revision"] as const;
type View = typeof flowViews[number];

function Arrow() {
  return <svg className={s.arrow} aria-hidden="true" viewBox="0 0 24 14" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
    <path d="M1 7h21m-6-5 6 5-6 5" />
  </svg>;
}

// The two Brazilian Halloween cases use the same feed-card field, with different export sizes.
const feedArtwork = {
  wheel: { file: "lynx-feed-banner-pictures01-animation-picture", height: 1280 },
  scan: { file: "br-scan-lynx-feed-banner-pictures01-animation-picture", height: 1320 },
  cover: { file: "br-scan-lynx-feed-banner-pictures01-animation-cover-image", height: 1320 },
};

export function FeedArtwork({ item }: { item: keyof typeof feedArtwork }) {
  const t = useCaseText();
  const { file, height } = feedArtwork[item];
  const alt = {
    wheel: t("万圣节转盘异形卡，戴礼帽的小狗扶着转盘", "Halloween wheel card with the dog in a top hat holding the wheel"),
    scan: t("扫码助力异形卡，小狗举起手机，周围是蝙蝠", "QR invite card with the dog showing a phone surrounded by bats"),
    cover: t("扫码助力动效封面，小狗举起手机，周围是糖果", "QR animation cover with the dog showing a phone surrounded by sweets"),
  };
  return <Image src={`/api/turntable-preview/review-image-${file}.webp`} width={1560} height={height} unoptimized alt={alt[item]} />;
}

function StepsHeader({ showExamples }: { showExamples: boolean }) {
  const t = useCaseText();
  return <header>
    <div className={s.intro}>
      <div>
        <h2 id="compare-title">{t("主视觉定稿后，换肤流程怎么变了？", "What changed after key art approval?")}</h2>
        <p>{t("Figma 图层名和后台字段名不一定一致。过去，设计师要对照图片尺寸和页面位置，判断每张图该传到哪里。", "Figma layer names don’t always match the fields in the upload form. Designers used to check each image’s size and position on the page to find the right field.")}</p>
      </div>
      {showExamples && <figure className={s.examples}>
        <FeedArtwork item="wheel" /><FeedArtwork item="scan" />
        <figcaption>{t("巴西万圣节 · 转盘与扫码助力", "Brazil · Halloween wheel and QR invites")}</figcaption>
      </figure>}
    </div>
  </header>;
}

function Steps() {
  const t = useCaseText();
  const phases = [
    [t("素材延展", "Artwork"), t("在 Figma 做图并导出", "Design and export in Figma"), t("按玩法批量延展", "Generate in batches")],
    [t("页面配置", "Placement"), t("核对位置，逐张上传", "Match and upload one by one"), t("自动匹配素材位", "Auto-match slots")],
    [t("设计验收", "Review"), t("切换页面逐项核对", "Check each page"), t("整页预览图文和动效", "Review the page in motion")],
    [t("返修", "Revisions"), t("改图后重新导出、上传", "Edit, export and reupload"), t("直接替换问题素材", "Replace the asset in place")],
  ];

  return <div className={s.steps}>
    <div className={s.headings} aria-hidden="true">
      {phases.map(([name], i) => <div key={i}><span>0{i + 1}</span>{name}</div>)}
    </div>
    {[t("过去", "Before"), t("现在", "After")].map((label, row) => (
      <div className={s.lane} key={row}>
        <h3>{label}</h3>
        <ol aria-label={label}>
          {phases.map((phase, i) => (
            <li key={i}>
              <small>{phase[0]}</small>
              <strong>{phase[row + 1]}</strong>
              {i < phases.length - 1 && <Arrow />}
            </li>
          ))}
        </ol>
      </div>
    ))}
  </div>;
}

function Reuse() {
  const t = useCaseText();
  const games = [
    { name: t("转盘", "Wheel"), action: t("扶住盘沿", "Hold the rim"), file: "wheel" },
    { name: t("扫码助力", "QR invite"), action: t("举起手机", "Show the phone"), file: "scan" },
  ] as const;
  return <div className={s.fork}>
    <div>
      <h3><span>{t("过去", "Before")}</span>{t("两个玩法分别制作", "Two separate workflows")}</h3>
      <div className={s.duplicates}>
        {games.map(game => (
          <ol key={game.file} aria-label={game.name}>
            <li>{game.name}</li>
            <li><Arrow />{t("逐张适配尺寸", "Resize each asset")}</li>
            <li><Arrow />{t("逐张上传", "Upload each file")}</li>
            <li><Arrow />{t("逐页验收", "Check each page")}</li>
          </ol>
        ))}
      </div>
    </div>
    <div>
      <h3><span>{t("现在", "After")}</span>{t("共用造型，分别设计动作", "One look, two gestures")}</h3>
      <div className={s.branches}>
        <strong>{t("沿用主视觉的造型和配色", "Reuse the character and palette")}</strong>
        <div className={s.connector} aria-hidden="true"><i /><i /></div>
        {games.map(game => <figure key={game.file}>
          <FeedArtwork item={game.file} />
          <figcaption><b>{game.name}</b>{game.action}</figcaption>
        </figure>)}
        <p>{t("按各自的版式批量延展，再分别验收", "Generate for each layout and review both games")}</p>
      </div>
    </div>
  </div>;
}

function Revision() {
  const t = useCaseText();
  const routes = [
    { label: t("过去", "Before"), path: [t("找源文件", "Find source"), t("改图导出", "Edit and export"), t("后台上传", "Upload"), t("切回页面检查", "Check in app")] },
    { label: t("现在", "After"), path: [t("预览中定位", "Locate in preview"), t("替换封面", "Swap cover"), t("原页复核", "Review in place")] },
  ];
  return <div className={s.revision}>
    <figure className={s.sample}>
      <div><FeedArtwork item="scan" />{t("保留主体图", "Keep artwork")}</div>
      <div><FeedArtwork item="cover" />{t("替换动效封面", "Replace cover")}</div>
      <figcaption>{t("巴西万圣节 · 扫码助力异形卡", "Brazil · Halloween QR invite card")}</figcaption>
    </figure>
    <div className={s.routes}>
      {routes.map(({ label, path }, row) => <div key={row}>
        <h3><span>{label}</span>{row === 0 ? t("来回切换工具", "Move between tools") : t("在工作台内完成", "Stay in the workbench")}</h3>
        <ol aria-label={label}>
          {path.map((step, i) => <li key={i}>{step}{i < path.length - 1 && <Arrow />}</li>)}
        </ol>
      </div>)}
    </div>
  </div>;
}

export function ReskinFlow({ view, showExamples = false }: { view: View; showExamples?: boolean }) {
  const t = useCaseText();
  if (view === "steps") return <><StepsHeader showExamples={showExamples} /><Steps /></>;
  return <>
    <header><h2 id="compare-title">{view === "reuse"
      ? t("同一个主题，转盘和扫码怎么复用主视觉？", "How can two games share one Halloween theme?")
      : t("扫码卡主体图已通过，怎么只换动效封面？", "How do you change only the QR animation cover?")}</h2></header>
    {view === "reuse" ? <Reuse /> : <Revision />}
  </>;
}

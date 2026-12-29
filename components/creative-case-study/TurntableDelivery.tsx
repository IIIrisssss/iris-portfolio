import { fieldManifest, exportBundle } from "./TurntableBundle";
import { getTranslationFields } from "./TurntableStagePanels";
import type { CopyModel } from "./TurntableLiveFields";
import { layeredTemplate } from "./TurntableSceneLayout";
import { motionUrl } from "./TurntableMotion";
import { useEffect, useRef, useState } from "react";
import { assetSource, defaultEdit } from "./TurntableWorkbenchAssets";
import type { Asset } from "./TurntableWorkbenchAssets";
import { paintComposition } from "./TurntableSceneEdit";
import type { LogoFiles, SceneEdit } from "./TurntableSceneEdit";
import type { ReviewPackage } from "./TurntableReviewData";
import studio from "./TurntableStudio.module.css";
import styles from "./TurntableWorkbench.module.css";

type PackageDraft = {
  createdAt: string;
  manifest: {
    fields: ReturnType<typeof fieldManifest>;
    brief?: string;
    locale?: string;
    project: string;
    assets: { title: string; file: string }[];
    colors: { key: string; value: string | null; opacity?: number }[];
    replacements: { scene: string; image: string; file: string }[];
    translations: Record<string, string[]>;
    translationFields: ReturnType<typeof getTranslationFields>;
  };
};

function download(name: string, contents: string, type: string) {
  const url = URL.createObjectURL(new Blob([contents], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function exportToFigma(asset: Asset, logos: LogoFiles, edit: SceneEdit = defaultEdit) {
  const image = new window.Image();
  image.src = edit.replacement ?? assetSource(asset);
  await image.decode();
  const [width, height] = asset.size;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas unavailable");
  const scale = Math.min(width / image.naturalWidth, height / image.naturalHeight) * edit.scale / 100;
  const imageWidth = image.naturalWidth * scale;
  const imageHeight = image.naturalHeight * scale;
  context.drawImage(image, (width - imageWidth) / 2 + width * edit.x / 100,
    (height - imageHeight) / 2 + height * edit.y / 100, imageWidth, imageHeight);
  if (edit.composition) await paintComposition(context, edit.composition, logos);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><image width="${width}" height="${height}" xlink:href="${canvas.toDataURL()}"/></svg>`;
  download(`turntable-${asset.id}.svg`, svg, "image/svg+xml");
}

export function TurntableDelivery({ brief, locale, asset, edit, data, saved, extraAssets, translations, copyModel, logos, presentationOnly, highlightPublish, pendingMotions = 0 }: {
  brief?: string;
  locale?: string;
  highlightPublish?: boolean;
  pendingMotions?: number;
  presentationOnly?: boolean;
  asset?: Asset;
  edit?: SceneEdit;
  logos: LogoFiles;
  data?: ReviewPackage;
  saved?: Record<string, SceneEdit>;
  extraAssets?: Asset[];
  translations: Record<string, string[]>;
  copyModel: CopyModel;
}) {
  const [draft, setDraft] = useState<PackageDraft>();
  const [tab, setTab] = useState<"figma" | "package" | "publish">();
  const [status, setStatus] = useState("");
  const [exporting, setExporting] = useState(false);

  const root = useRef<HTMLDivElement>(null);
  useEffect(()=>{
    if (!tab) return;
    function close(event:PointerEvent) {
      if (event.target instanceof Node && !root.current?.contains(event.target)) setTab(undefined);
    }
    function escape(event:KeyboardEvent) {
      if(event.key==="Escape"){
        root.current?.querySelector<HTMLButtonElement>('button[aria-expanded="true"]')?.focus();
        setTab(undefined);
      }
    }
    document.addEventListener("pointerdown",close);
    document.addEventListener("keydown",escape);
    return ()=>{ document.removeEventListener("pointerdown",close); document.removeEventListener("keydown",escape); };
  },[tab]);

  if (presentationOnly) {
    return (
      <div className={styles.floatingDelivery} aria-label="交付功能">
        <div className={`${styles.deliveryTabs} ${styles.deliveryLabels}`}>
          <span>导出 Figma</span><span>素材包</span><span>发布素材包</span>
        </div>
      </div>
    );
  }

  function toggle(next: typeof tab) {
    setTab(tab === next ? undefined : next);
    setStatus("");
  }

  function collectPackage(): PackageDraft | undefined {
    if (!data) return;
    const assets = new Map<string, string>();
    const replacements: PackageDraft["manifest"]["replacements"] = [];
    const palette = saved?.palette?.paletteChanges;
    for (const { scenes } of data.groups) {
      for (const scene of scenes) {
        if(!layeredTemplate(scene))assets.set(assetSource(scene.preview), scene.preview.title);
        for (const image of scene.images) {
          const file = saved?.[scene.preview.id]?.sources?.[image.id]?.replacement;
          if (file) replacements.push({ scene: scene.id, image: image.id, file });
          if (file || !image.unavailable) assets.set(file ?? assetSource(image), image.title);
        }
        if (scene.motion && !scene.motion.unavailable) {
          assets.set(motionUrl(scene.motion.archive ?? scene.motion.file), scene.motion.title);
        }
      }
    }
    for (const image of extraAssets ?? []) {
      if (image.src) assets.set(image.src, image.title);
    }
    const colors = new Map(data.colors.map(({ key, value }) => [key, { key, value, ...palette?.[key] }]));
    for (const group of data.groups) for (const scene of group.scenes) {
      for (const field of scene.palette ?? []) {
        const { value, opacity } = palette?.[field.key] ?? field;
        colors.set(field.key, { key: field.key, value, ...(opacity === undefined ? {} : { opacity }) });
      }
    }
    return {
      createdAt: new Date().toISOString(),
      manifest: {
        fields: fieldManifest(data), brief, locale,
        project: data.project ?? "巴西万圣节",
        assets: Array.from(assets, ([file, title]) => ({ file, title })),
        colors: Array.from(colors.values()),
        replacements,
        translations, translationFields: getTranslationFields(copyModel, false),
      },
    };
  }

  function createPackage() {
    setDraft(collectPackage());
    setStatus("已创建本地素材清单。");
  }

  async function downloadBundle(){
    if(!data)return;
    setExporting(true); setStatus("正在打包本轮素材…");
    try{
      const count = await exportBundle(data,saved??{},logos,{brief,locale,translations,translationFields:getTranslationFields(copyModel, false)},extraAssets);
      setStatus(count ? "已下载，清单内标注了 "+count+" 项待补素材。" : "已下载图片、配置和现有动效。");
    }catch{ setStatus("有文件读取失败，请检查素材后重试。"); }
    finally{setExporting(false);}
  }

  async function exportScene() {
    if (!asset) return;
    setExporting(true);
    setStatus("");
    try {
      const scene=data?.groups.flatMap(g=>g.scenes).find(s=>s.preview.id===asset.id);
      if(scene && layeredTemplate(scene) && !edit?.replacement) {
        const {sceneSvg}=await import("./TurntableLayerExport");
        download("turntable-"+asset.id+".svg",await sceneSvg(scene),"image/svg+xml");
      }else await exportToFigma(asset, logos, edit);
      setStatus("已下载可导入 Figma 的 SVG。");
    } catch {
      setStatus("导出失败，请重试。");
    } finally {
      setExporting(false);
    }
  }

  return (
    <div className={styles.delivery} ref={root}>
      <div className={styles.deliveryTabs} role="group" aria-label="交付操作">
        {([
          ["figma", "导出 Figma", asset ? "将当前画面导出为可导入 Figma 的 SVG。" : "准备好主视觉或打开预览后可导出 Figma。"],
          ["package", draft ? "素材包 · 已创建" : "素材包", draft ? "查看已创建的素材包，下载清单或更新。" : "从审核素材创建本地素材包。"],
          ["publish", "发布素材包", draft ? "检查素材后导出本地发布记录。" : "创建素材包后可导出本地发布记录。"],
        ] as const).map(([id, label, help]) => (
          id==="figma" && highlightPublish ? null : <span key={id} className={styles.deliveryTipWrap}>
            <button type="button" className={highlightPublish && id === "publish" ? `${studio.control} ${studio.filled}` : studio.control} data-next={highlightPublish && id === "publish"} aria-expanded={tab === id} aria-controls="turntable-delivery-panel"
              aria-describedby={`turntable-delivery-help-${id}`} onClick={() => toggle(id)}>{label}</button>
            <span id={`turntable-delivery-help-${id}`} className={styles.deliveryTip} role="tooltip">{help}</span>
          </span>
        ))}
      </div>
      <div className={styles.deliveryPanel} id="turntable-delivery-panel" hidden={!tab}>
        {tab === "figma" && <>
          <p>{asset ? `当前画面 · ${asset.title}` : "请先完成主视觉或打开预览。"}</p>
          {asset && <button type="button" className={styles.primary} disabled={exporting} onClick={() => void exportScene()}>{exporting ? "正在导出…" : "下载 SVG"}</button>}
        </>}
        {tab === "package" && <>
          <p>{draft ? `${draft.manifest.assets.length} 个本地文件 · 含图片、颜色与动效` : "本地清单含图片、颜色与动效。"}</p>
          {draft ? <>
            <button type="button" className={styles.primary} disabled={exporting||!data} onClick={()=>void downloadBundle()}>下载素材包 ZIP</button>
            <button type="button" className={styles.utility} onClick={() => download("turntable-materials.json", JSON.stringify(collectPackage() ?? draft, null, 2), "application/json")}>下载素材清单</button>
            <button type="button" className={styles.utility} disabled={!data} onClick={createPackage}>更新清单</button>
          </> : <button type="button" className={styles.primary} disabled={!data} onClick={createPackage}>创建素材包</button>}
        </>}
        {tab === "publish" && <>
          <p>本地体验 · 仅导出发布记录，不会提交到线上。</p>
          {pendingMotions>0 && <p>请返回设计审核，确认剩余 {pendingMotions} 项动效。</p>}
          {!draft && <button type="button" className={styles.primary} disabled={!data} onClick={createPackage}>创建素材包</button>}
          {draft && <>
          <button type="button" className={styles.primary} disabled={!data || pendingMotions > 0} onClick={() => {
            if (!draft || pendingMotions > 0) return;
            download("turntable-local-release.json", JSON.stringify({ ...(collectPackage() ?? draft), publishedAt: new Date().toISOString(), scope: "local" }, null, 2), "application/json");
            setStatus("已下载本地发布记录。");
          }}>导出发布记录</button></>}
        </>}
        {status && <p role="status">{status}</p>}
      </div>
    </div>
  );
}

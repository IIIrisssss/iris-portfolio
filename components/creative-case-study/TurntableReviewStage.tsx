"use client";
import { TurntableFieldKey } from "./TurntableFieldKey";
import { TurntableModeSwitch } from "./TurntableModeSwitch";
import { MotionList, MotionScenePlayer, type MotionControl } from "./TurntableMotion";
import type { ExtensionView } from "./TurntableGenerationPreview";

import { updatePalette } from "./TurntableReviewData";
import { ColorInputs, PackageColors, feedBackground, paint } from "./TurntablePackageColors";
import { VariableWarning } from "./TurntableStagePanels";
import { writeCopy, regionFor, type CopyModel } from "./TurntableLiveFields";
import { SceneLayers } from "./TurntableSceneLayers";
import { feedRole, inactiveFeedSubtitle, isScanReward, layeredTemplate, linkedImageScenes } from "./TurntableSceneLayout";
import { imageArea } from "./TurntableImageAreas";
import { TurntableFieldSearch } from "./TurntableFieldSearch";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { Artwork, assetUrl, concepts, defaultEdit } from "./TurntableWorkbenchAssets";
import type { ArtworkEdit, Asset } from "./TurntableWorkbenchAssets";
import { gameplayConfigPath, type Gameplay } from "./TurntablePromptData";
import type { PackageColor, PaletteChanges, ReviewColor, ReviewPackage, ReviewScene } from "./TurntableReviewData";
import { usePromptOverrides } from "./useTurntablePrompts";
import { colorArea, replayLocationPulse, TurntableReviewPreview } from "./TurntableReviewPreview";
import { TurntableAssetIcon, TurntableGuideHand } from "./TurntableAssetIcon";
import { MimiReview } from "./MimiCompanion";
import studio from "./TurntableStudio.module.css";
import styles from "./TurntableReviewStage.module.css";
import workbench from "./TurntableWorkbench.module.css";
import editor from "./TurntableSceneEdit.module.css";
import { CompositionControls, defaultComposition, expandLocalImage, normalizedFile, Range, SceneArtwork } from "./TurntableSceneEdit";
import type { LayerKind, LogoFiles, ReviewLanguage, SceneEdit } from "./TurntableSceneEdit";

export function useTurntableReview(bootstrap: boolean, caseId: string) {
  const [loaded, setResult] = useState<{ caseId: string; data?: ReviewPackage; error?: boolean }>();
  const result = loaded?.caseId === caseId ? loaded : undefined;
  const latest = useRef(0);
  const refresh = useCallback(async (signal?: AbortSignal) => {
    const request = ++latest.current;
    try {
      const response = await fetch(`/api/turntable-review?case=${caseId}`, { signal, cache: "no-store" });
      if (!response.ok) throw new Error("Review package unavailable");
      const data: ReviewPackage = await response.json();
      if (!signal?.aborted && request === latest.current) setResult({ caseId, data });
      return data;
    } catch (error) {
      if (!signal?.aborted && request === latest.current) {
        setResult((previous) => ({ ...(previous?.caseId === caseId ? previous : {}), caseId, error: true }));
      }
      throw error;
    }
  }, [caseId]);

  useEffect(() => {
    if (!bootstrap) return;
    const controller = new AbortController();
    void refresh(controller.signal).catch(() => {});
    return () => controller.abort();
  }, [bootstrap, refresh]);

  return { result, refresh };
}

function colorLabel(value: string) {
  const channels = value.match(/[\d.]+/g)?.map(Number);
  if (!channels || channels.length < 3 || !value.startsWith("rgb")) return value;
  const hex = channels.slice(0, 3).map((channel) => channel.toString(16).padStart(2, "0")).join("");
  return `#${hex.toUpperCase()}${channels[3] === undefined ? "" : ` · ${Math.round(channels[3] * 100)}%`}`;
}

export function ReviewColors({ country, gameplay, colors, focusedKey, onLocate, palette }: {
  country: string; gameplay: Gameplay;
  palette?: { fields: Map<string, PackageColor>; changes: PaletteChanges; update: (key: string, value?: PaletteChanges[string]) => void };
  colors: ReviewColor[]; focusedKey?: string; onLocate?: (key: string) => void;
}) {
  const overrides = usePromptOverrides(gameplay);

  return colors.length ? (
    <ul className={styles.colors}>
      {colors.map(({ key, label, value, mode, prompt }) => {
        const field = palette?.fields.get(key);
        const promptKey = `color.${key}`;
        const text = overrides[promptKey] ?? prompt;
        return (
          <li key={key} data-color-key={key} data-color-focused={key === focusedKey}>
            <details className={styles.color}>
              <summary>
                <span className={styles.swatch} data-missing={!value}
                  aria-hidden="true" style={value ? { background: paint(value,key) || undefined } : undefined} />
                <span><strong>{label}</strong><TurntableFieldKey value={key} /></span>
                <span className={value ? styles.colorValue : styles.reviewBadge}>{value ? colorLabel(value) : "待审核"}</span>
              </summary>
              <div className={styles.rule}>
                {field && palette && <ColorInputs field={field} change={palette.changes[key]} update={palette.update} />}
                <p>{mode === "color" ? "素材包色值" : mode === "preset" ? "预设选项" : mode || "未找到独立颜色规则"}{overrides[promptKey] !== undefined && " · 本地修改"}</p>
                {text && <p className={styles.ruleText}>{text}</p>}
                {process.env.NODE_ENV === "development" && prompt && <Link target="_blank" href={gameplayConfigPath(gameplay,{country,group:"color",key:promptKey})}>编辑取色配置 ↗</Link>}
              </div>
            </details>
            {onLocate && <button type="button" className={studio.toolIcon} title="定位颜色" aria-label={`定位 ${label}`}
              onClick={() => onLocate(key)}><TurntableAssetIcon name="locate" /></button>}
          </li>
        );
      })}
    </ul>
  ) : <p className={styles.note}>当前场景无独立色值。</p>;
}

export function ReviewProgress({ data, replacements, checking, error, motions, view, onChange }: {
  motions: MotionControl;
  view: ExtensionView;
  onChange: (view:ExtensionView)=>void;
  data?: ReviewPackage;
  replacements?: (scene: ReviewScene, image: Asset) => boolean;
  checking?: boolean;
  error?: boolean;
}) {
  const scenes = data?.groups.flatMap(({ scenes }) => scenes) ?? [];
  const images = new Map<string, boolean>();
  const active = view === "motion" ? 2 : view.startsWith("color") ? 1 : 0;
  for (const scene of scenes) {
    if (scene.baseOnly) continue;
    for (const image of scene.images) {
      const exists = !image.unavailable || replacements?.(scene, image);
      images.set(image.id, !!images.get(image.id) || !!exists);
    }

  }
  const metrics = [
    { label: "图片", online: data?.onlineCompleted?.images, done: [...images.values()].filter(Boolean).length, total: images.size },
    { label: "颜色", online: data?.onlineCompleted?.colors, done: data?.colors.filter(({ value }) => value !== null).length ?? 0, total: data?.colors.length ?? 0 },
    { label: "动效", done: motions.scenes.filter(s=>!s.motion?.unavailable && motions.imageReviews.get(s.id)?.confirmed).length, total: motions.scenes.length },
  ];
  return <section className={styles.progress} aria-label="素材生成进度" aria-live="polite" aria-busy={checking}>
    {metrics.map(({ label, done, total, online }, i) => (
      <button type="button" key={label} data-incomplete={!!data && done < total} aria-pressed={active===i}
        disabled={!data || checking || (i===1 && data.colorsPending)} onClick={()=>onChange(i===2 ? "motion" : i===1 ? "colors" : view==="focus" ? "focus" : "canvas")}>
        {active === i && <svg className={styles.progressCheck} viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <path d="m3.5 8 3 3 6-6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>}
        <span>{label}</span><strong>{i===1 && data?.colorsPending ? "待提供" : data ? online && online > total ? `本地 ${done} 项` : `${done} / ${total}` : "—"}</strong>
        <small>{i===1 && data?.colorsPending ? "暂未绑定颜色字段" : checking ? "正在检查素材…" : error ? (data ? "更新失败 · 当前显示上次结果" : "读取失败 · 请重试") : data
          ? i===2 && total ? motions.uploading ? "正在读取视频…" : motions.busy.length ? "正在生成…" : done < total ? "查看进度 →" : "已就绪"
          : (online && online > total ? `线上已完成 ${online} 项 · 差 ${online - done} 项待核对` : !total ? "本轮未生成" : done < total ? `待补齐 ${total - done} 项` : "已完成") : "正在读取素材…"}</small>
      </button>
    ))}
  </section>;
}

export type ReviewEditorState = {
  view: "asset" | "scene" | "split";
  mode: "image" | "layers";
  layer: LayerKind | "logo";
  sourceByScene: Record<string, string>;
};

export const defaultReviewEditor: ReviewEditorState = { view: "split", mode: "image", layer: "title", sourceByScene: {} };

export function TurntableReviewStage({ copyModel, motions, data, initialAssetId, onSelection, saved, drafts, onDraft, onSave, onNext, logos, onLogoFile, getCopy, editorState, onEditorState, onAgentEdit }: {
  motions: MotionControl;
  data: ReviewPackage;
  copyModel: CopyModel;
  editorState: ReviewEditorState;
  onEditorState: React.Dispatch<React.SetStateAction<ReviewEditorState>>;
  initialAssetId: string;
  onSelection: (asset: Asset) => void;
  saved: Record<string, SceneEdit>;
  drafts: Record<string, SceneEdit>;
  onSave: (id: string, edit: SceneEdit) => void;
  onDraft: (id: string, edit: SceneEdit | ((current: SceneEdit | undefined) => SceneEdit)) => void;
  onAgentEdit?: (asset: Asset, scene: ReviewScene) => void;
  onNext: (assetId: string) => void;
  logos: LogoFiles;
  onLogoFile: (key: keyof LogoFiles, image: string) => void;
  getCopy: (language: ReviewLanguage, scene: string) => string[];
}) {
  const [sceneId, setSceneId] = useState(() => data.groups.flatMap(({ scenes }) => scenes).find(({ preview }) => preview.id === initialAssetId)?.id ?? data.groups[0].scenes[0].id);
  const [showKeys, setShowKeys] = useState(false);
  const [tab, setTab] = useState<"images" | "colors" | "copy" | "motion" | "tools">("images");
  const { mode, view, layer } = editorState;
  const setMode = (next: ReviewEditorState["mode"]) => onEditorState((previous) => ({ ...previous, mode: next }));
  const setView = (next: ReviewEditorState["view"]) => onEditorState((previous) => ({ ...previous, view: next }));
  const setLayer = (next: ReviewEditorState["layer"]) => onEditorState((previous) => ({ ...previous, layer: next }));
  const [focusedColor, setFocusedColor] = useState("");
  const [original, setOriginal] = useState(false);
  const [expand, setExpand] = useState(125);
  const [showVariants, setShowVariants] = useState(false);
  const [message, setMessage] = useState("");
  const [processing, setProcessing] = useState(false);
  const operation = useRef(false);
  const scenePane = useRef<HTMLElement>(null);

  const group = data.groups.find((item) => item.scenes.some(({ id }) => id === sceneId)) ?? data.groups[0];
  const scene = group.scenes.find(({ id }) => id === sceneId) ?? group.scenes[0];
  const sourceId = editorState.sourceByScene[scene.id] ?? "";
  const setSourceId = (id: string) => onEditorState((previous) => ({
    ...previous, sourceByScene: { ...previous.sourceByScene, [scene.id]: id },
  }));
  const source = scene.images.find(({ id }) => id === sourceId)
    ?? (sourceId === "" ? scene.images.find(({ unavailable }) => !unavailable) : undefined);
  const links = new Map(scene.images.map(image => [image.id, linkedImageScenes(data, image.id)]));
  const linked = source && links.get(source.id);
  const scope = source && linked && linked.length > 1 && (
    <details key={source.id} className={styles.linkedScenes}>
      <summary>{source.title} · 关联 {linked.length} 个场景</summary>
      <p>替换、移动或缩放这张图会同步到以下场景。</p>
      <ul>{linked.map((title, index) => <li key={index}>{title}</li>)}</ul>
    </details>
  );
  const asset = scene.preview;
  const imageAsset = source ?? asset;
  const jpShare = /^review-image-jp-eoy-wheel-og(-4x)?$/.test(imageAsset.id);
  const shareBase = "/turntable-jp/share-base.png";
  const savedEdit = saved[asset.id] ?? defaultEdit;
  const edit = drafts[asset.id] ?? savedEdit;
  const artwork: ArtworkEdit & Pick<SceneEdit, "composition"> = (source ? edit.sources?.[source.id] : edit) ?? defaultEdit;
  const composition = artwork.composition ?? (data.project ? { ...defaultComposition, language: asset.id.startsWith("review-page-us-") ? "en" as const : "ja-JP" as const } : defaultComposition);
  const paletteEdit: SceneEdit = drafts.palette ?? saved.palette ?? defaultEdit;
  const dirty = edit !== savedEdit || paletteEdit !== (saved.palette ?? defaultEdit);
  const texts = scene.regions?.filter(r=>r.index) ?? [];
  const colors = scene.palette ?? data.colors.filter(({ key }) => scene.colors.includes(key)).map((color) => ({
    ...color, field: color.key, generated: !!color.value,
  }));
  const [located, setLocated] = useState("");
  const [motionView, setMotionView] = useState<"scene" | "motion" | "still">("scene");
  const sceneMotions = motions.scenes.filter(item => item.id === scene.id && item.motion);
  const sceneMotion = motions.imageReviews.get(scene.id)?.confirmed ? sceneMotions[0]?.motion : undefined;
  const playableMotion = tab === "motion" && motionView !== "still" && sceneMotion && !sceneMotion.unavailable
    ? sceneMotion : undefined;
  const [playerToolbar, setPlayerToolbar] = useState<HTMLDivElement | null>(null);
  const inspector = useRef<HTMLElement>(null);

  function chooseImage(id: string) {
    setSourceId(id);
    setOriginal(false);
    setShowVariants(false);
    setFocusedColor("");
    setMessage("");
    setLocated("");
  }

  function locateImage(id: string) {
    chooseImage(id);
    if (view === "asset") setView("split");
    setFocusedColor("");
    setLocated(id);
    requestAnimationFrame(() => {
      scenePane.current?.scrollIntoView({ block: "nearest" });
      replayLocationPulse(scenePane.current);
    });
  }

  function editImage(id: string) {
    chooseImage(id);
    if (view === "scene") setView("split");
    setTab("tools");
    setMode("image");
    inspector.current?.scrollTo(0, 0);
  }

  async function replaceImage(image: ReviewScene["images"][number], file: File) {
    if (operation.current) return;
    operation.current = true;
    setProcessing(true);
    chooseImage(image.id);
    if (view === "scene") setView("split");
    try {
      const replacement = await normalizedFile(file);
      onDraft(asset.id, (latest) => {
        const current = latest ?? savedEdit;
        return { ...current, showLayers:true, sources: { ...current.sources, [image.id]: {
          ...defaultEdit, ...current.sources?.[image.id], replacement,
        } } };
      });
      setMessage(image.title + " 已替换，可在场景中核对");
    } catch {
      setMessage("图片读取失败，请检查文件格式和大小。");
    } finally {
      operation.current = false;
      setProcessing(false);
    }
  }

  const statusOnly = scene.id === "expired";
  const hasAssetView = !statusOnly && view !== "scene";
  const hasSceneView = statusOnly || view !== "asset";

  function locateColor(key: string) {
    setLocated("");
    setFocusedColor(key);
    if (view === "asset") setView("scene");
    requestAnimationFrame(() => {
      scenePane.current?.scrollIntoView({ block: "nearest" });
      replayLocationPulse(scenePane.current);
    });
  }
  const marked = (edit.needsReview ?? []).includes(imageAsset.id);
  const missingSource = source?.unavailable && !artwork.replacement;
  const reviewEdits = { ...saved, ...drafts };

  useEffect(() => { onSelection(asset); }, [asset, onSelection]);

  function needsReview(currentScene: ReviewScene) {
    const state = reviewEdits[currentScene.preview.id];
    return !!state?.needsReview?.length || currentScene.images.some((image) => image.unavailable && !state?.sources?.[image.id]?.replacement)
      || ((!!currentScene.motion && (currentScene.motion.unavailable || !motions.imageReviews.get(currentScene.id)?.confirmed || !motions.draft[currentScene.id]?.approved))) || currentScene.colors.some((key) => !paletteEdit.paletteChanges?.[key]?.value && data.colors.find((color) => color.key === key)?.value === null);
  }

  function selectScene(id: string) {
    setSceneId(id);
    setMotionView("scene");
    scenePane.current?.closest("[data-stage-pane]")?.scrollTo(0,0);
    setLocated("");
    if (tab === "tools") setTab("images");
    inspector.current?.scrollTo(0, 0);
    setOriginal(false);
    setFocusedColor("");
    setShowVariants(false);
    setMessage("");
  }

  function changeImage(update: (current: ArtworkEdit & Pick<SceneEdit, "composition">) => ArtworkEdit & Pick<SceneEdit, "composition">) {
    setLocated("");
    setFocusedColor("");
    onDraft(asset.id, (latest) => {
      const current = latest ?? savedEdit;
      const previous = source ? current.sources?.[source.id] ?? defaultEdit : current;
      const next = { ...previous, ...update(previous) };
      return source ? { ...current, showLayers:true, sources: { ...current.sources, [source.id]: next } } : { ...current, ...next, showLayers:false };
    });
    setOriginal(false);
    setMessage("");
  }

  function changeComposition(value: typeof composition) {
    changeImage((current) => ({ ...current, composition: value,
      replacement: current.replacement ?? (jpShare ? shareBase : undefined) }));
  }

  async function processImage(run: () => Promise<string>, success: string, failure: string) {
    if (operation.current) return;
    operation.current = true;
    setProcessing(true);
    setMessage("");
    try {
      const replacement = await run();
      changeImage(() => ({ ...defaultEdit, replacement }));
      setMessage(success);
    } catch {
      setMessage(failure);
    } finally {
      operation.current = false;
      setProcessing(false);
    }
  }

  return (
    <section className={styles.workspace} aria-label="设计审核及改图工作区">

      <div className={studio.stageGrid}>
        <nav className={styles.scenes} data-stage-pane="list" aria-label="审核页面">
          <h3>审核页面</h3>
          <ul className={styles.sceneGroups}>
            {data.groups.map((item) => {
              const active = item.id === group.id;
              const flagged = item.scenes.some(needsReview);
              const groupLabel = <>
                <span className={styles.sceneName}>{item.title}</span>
                {flagged && <span className={styles.reviewBadge}>待审核</span>}
              </>;
              return (
                <li key={item.id} data-primary={item.id === "main" || undefined}>
                  {item.scenes.length === 1 ? (
                    <button type="button" className={studio.control} aria-pressed={active}
                      data-review-scene={item.scenes[0].id} onClick={() => selectScene(item.scenes[0].id)}>{groupLabel}</button>
                  ) : (
                    <details open={active}>
                      <summary className={styles.sceneGroupLabel} data-active={active}>{groupLabel}</summary>
                      <ul className={styles.sceneChildren}>
                        {item.scenes.map((child) => (
                          <li key={child.id}>
                            <button type="button" className={studio.control} aria-pressed={scene.id === child.id}
                              data-review-scene={child.id} onClick={() => selectScene(child.id)}>
                              <span className={styles.sceneName}>{child.title}</span>
                              {needsReview(child) && <span className={styles.reviewBadge}>待审核</span>}
                            </button>
                          </li>
                        ))}
                      </ul>
                    </details>
                  )}
                </li>
              );
            })}
          </ul>
        </nav>

        <section className={styles.canvas} data-stage-pane="main" aria-label="审核画布">
          <div className={styles.canvasHeading}>
            <MimiReview cue={`${scene.id}:${sourceId}`} />
            <h3>{group.title !== scene.title && <span>{group.title} / </span>}{scene.title}</h3>
            <TurntableFieldSearch scenes={data.groups.flatMap(item => item.scenes)} disabled={processing}
              onSelect={(targetScene, imageId) => {
                selectScene(targetScene);
                onEditorState(previous => ({
                  ...previous, mode: "image", view: previous.view === "scene" ? "split" : previous.view,
                  sourceByScene: { ...previous.sourceByScene, [targetScene]: imageId },
                }));
                setTab("tools");
              }} />
            {!statusOnly && <TurntableModeSwitch label="审核视图" value={view}
              options={[["split", "并排查看"], ["asset", "单图编辑"], ["scene", "场景预览"]]}
              onChange={next => {
                setView(next);
                if (next === "scene" && tab === "tools") { setOriginal(false); setTab("images"); }
                if (next === "asset") { setLocated(""); setFocusedColor(""); }
              }} />}
          </div>
          <div className={styles.reviewPanes} data-split={hasAssetView && hasSceneView}>
            {hasAssetView && <section className={styles.assetEditor} aria-label="单图画布">
              <div className={styles.assetEditorBar}>
                <strong>{imageAsset.title}{original && " · 原图"}</strong>
                {tab==="tools" ? <button type="button" className={workbench.utility} onClick={()=>{setOriginal(false);setTab("images");}}>完成编辑</button> :
                  <button type="button" className={studio.toolIcon} title="编辑单图" aria-label="编辑单图" onClick={() => editImage(source?.id ?? "scene")}><TurntableAssetIcon name="edit" /></button>}
              </div>
              <div className={styles.preview}>
                {missingSource ? <p className={styles.note}>请上传缺失的素材。</p> : (
                  <SceneArtwork key={imageAsset.id} asset={imageAsset}
                    background={source && feedRole(source.key) === "background_image"
                      ? feedBackground(original ? { ...scene, changes: {} } : scene) : undefined}
                    edit={original ? undefined : { ...artwork, composition: mode === "layers" ? composition : artwork.composition }}
                    logos={logos} mode={original || processing ? undefined : tab==="tools" ? mode : "image"} selectedLayer={layer} onLayer={setLayer}
                    onImageMove={(point) => changeImage((current) => ({ ...current, ...point }))}
                    onComposition={changeComposition}>
                    {!source && (!original || layeredTemplate(scene)) && <SceneLayers scene={original?{...scene,currentEdit:undefined,changes:{}}:scene} edit={original?defaultEdit:edit} logos={logos}/>}
                  </SceneArtwork>
                )}
              </div>
            </section>}
            {hasSceneView && <section ref={scenePane} className={styles.sceneEditor} aria-label="手机场景预览">
              <div className={styles.assetEditorBar}><strong>手机场景</strong>{tab === "motion" && sceneMotion && !sceneMotion.unavailable
                ? <div className={styles.motionViewToolbar}>
                    <div ref={setPlayerToolbar} />
                    <TurntableModeSwitch label="动效预览方式" value={motionView}
                      options={[["scene", "场景动效"], ["motion", "单独动效"], ["still", "静态场景"]]}
                      onChange={setMotionView} />
                  </div>
                : <span>{(isScanReward(scene) || scene.id === "jpNewYearTask") ? "可上下滚动" : "实时合成"}</span>}</div>
              <div className={styles.preview}>
                {playableMotion ? <div className={styles.reviewPhone}><MotionScenePlayer
                  key={scene.id + playableMotion.file} motion={playableMotion} controls={playerToolbar}
                  standalone={motionView === "motion" ? scene.id : undefined} loop>
                  {motion => <TurntableReviewPreview asset={asset} scene={scene} edit={edit} logos={logos} motion={motion} manualMotion />}
                </MotionScenePlayer></div>
                : <TurntableReviewPreview asset={asset} scene={scene} edit={edit} logos={logos}
                    focusedColor={tab === "tools" ? undefined : focusedColor} focusedImage={tab === "tools" ? undefined : located}
                    selectedImage={tab==="images" || tab==="tools" ? source?.id ?? "scene" : undefined} className={styles.reviewPhone} />}
              </div>
              {located && <p className={styles.note} role="status">{source?.key || source?.title} · {source?.placement === "instance" ? "组件位置" : imageArea(scene, located) ? "位置示意" : "暂无精确标注"}</p>}
              {focusedColor && <p className={styles.note} role="status">{focusedColor} · {inactiveFeedSubtitle(scene,focusedColor) ? "仅不带卖点的卡片显示普通副标题" : regionFor(scene,focusedColor) || colorArea(scene.id, focusedColor) ? "位置示意" : "所属场景已打开，暂无精确标注"}</p>}
            </section>}
          </div>
        </section>

        <aside ref={inspector} className={styles.inspector} data-show-keys={showKeys} data-stage-pane="inspector" aria-label={tab === "tools" ? "单图工具" : "场景素材"}>
          {statusOnly ? <p>仅状态预览</p> : tab === "tools" ? <>
            <button type="button" className={styles.back} aria-label="返回图片列表" title="返回图片列表" onClick={() => {setOriginal(false);setTab("images");}}><TurntableAssetIcon name="back" /></button>
            <h3>{imageAsset.title}</h3>
            {scope}
            {source && onAgentEdit && <button type="button" className={studio.control} disabled={processing} onClick={() => onAgentEdit(source, scene)}>Agent 局部改图</button>}
            <TurntableModeSwitch label="单图工具" value={mode}
              options={[["image", "图片调整"], ["layers", "图层合成"]]}
              onChange={next => { if (next === "layers") setOriginal(false); setMode(next); }} />
          {mode === "layers" ? (
            <CompositionControls jpShare={jpShare} scan={data.groups.some(g=>g.scenes.some(s=>s.id==="tribute"))} value={composition} active={layer} logos={logos}
              savedCopy={getCopy(composition.language, asset.id)} onSelect={setLayer}
              onChange={changeComposition}
              onLogoFile={onLogoFile} report={setMessage} />
          ) : <>
            <div className={editor.fields}>
              <div className={editor.formGrid}>
                <label>横向位置 %<input type="number" aria-label="横向位置" disabled={processing} min={-50} max={50} step={0.1} value={artwork.x}
                  onChange={(event) => changeImage((current) => ({ ...current, x: Math.min(50, Math.max(-50, Number(event.target.value))) }))} /></label>
                <label>纵向位置 %<input type="number" aria-label="纵向位置" disabled={processing} min={-50} max={50} step={0.1} value={artwork.y}
                  onChange={(event) => changeImage((current) => ({ ...current, y: Math.min(50, Math.max(-50, Number(event.target.value))) }))} /></label>
              </div>
              {jpShare && !artwork.replacement && <button type="button" className={workbench.utility}
                onClick={() => changeImage(current => ({ ...current, replacement: shareBase }))}>使用无字底图</button>}
              <Range label="图片缩放" disabled={processing} min={50} max={200} value={artwork.scale}
                onChange={(scale) => changeImage((current) => ({ ...current, scale }))} />
              <div className={editor.presets}>
                <button type="button" className={workbench.utility} disabled={processing || missingSource} onClick={() => setOriginal(!original)}>{original ? "返回编辑" : "查看原图"}</button>
                <button type="button" className={studio.toolIcon} title="重置位置和缩放" aria-label="重置位置和缩放" disabled={processing} onClick={() => changeImage((current) => ({ ...current, ...defaultEdit }))}><TurntableAssetIcon name="replay" /></button>
                <button type="button" className={workbench.utility} aria-pressed={marked} onClick={() => onDraft(asset.id, (current) => {
                  const latest = current ?? savedEdit;
                  const items = latest.needsReview ?? [];
                  return { ...latest, needsReview: marked ? items.filter((id) => id !== imageAsset.id) : [...items, imageAsset.id] };
                })}>{marked ? "移除待审核" : "标记待审核"}</button>
              </div>
              {artwork.replacement && <button type="button" className={workbench.utility} onClick={() => {
                changeImage((current) => ({ ...current, replacement: undefined }));
                setMessage("已恢复素材包原图");
              }}>恢复素材包原图</button>}
              <details><summary className={styles.moreTools}>扩图与历史版本</summary>
              <Range label="扩图倍率" disabled={processing} min={110} max={180} value={expand} onChange={setExpand} />
              <div className={editor.presets}>
                <button type="button" className={workbench.utility} disabled={processing || missingSource}
                  onClick={() => void processImage(() => expandLocalImage(imageAsset, artwork, expand / 100),
                    "扩图已完成，可检查并保存。", "无法扩图，请检查源图。")}>扩图</button>
                <button type="button" className={workbench.utility} aria-expanded={showVariants} disabled={processing || missingSource}
                  onClick={() => setShowVariants(!showVariants)}>查看历史版本</button>
              </div>
              <p className={styles.note}>透明图保留留白，实底图延展边缘。</p>
              {showVariants && <div className={styles.regenerate}>
                {!source && scene.id === "main" && !isScanReward(scene) ? (data.concepts ?? concepts).map((item) => (
                  <button key={item.id} type="button" className={workbench.utility} onClick={() => {
                    changeImage(() => ({ ...defaultEdit, replacement: assetUrl(item.id) }));
                    setMessage(`已套用历史候选 · ${item.title}`);
                    setShowVariants(false);
                  }}><Artwork asset={item} />{item.title}</button>
                )) : <>
                  <button type="button" className={workbench.utility} onClick={() => {
                    changeImage((current) => ({ ...current, ...defaultEdit }));
                    setMessage("已预演居中构图。");
                    setShowVariants(false);
                  }}>预演居中构图</button>
                  <button type="button" className={workbench.utility} onClick={() => {
                    changeImage((current) => ({ ...current, x: 0, y: -4, scale: 116 }));
                    setMessage("已预演突出主体构图。");
                    setShowVariants(false);
                  }}>预演突出主体</button>
                </>}
              </div>}
              </details>
              <label>重新上传图片<input key={imageAsset.id} type="file" disabled={processing} accept="image/png,image/jpeg,image/webp,image/svg+xml" onChange={(event) => {
                const file = event.currentTarget.files?.[0];
                event.currentTarget.value = "";
                if (file) void processImage(() => normalizedFile(file), "图片已替换。", "图片读取失败，请检查文件格式和大小。");
              }} /></label>
            </div>
          </>}
          </> : <>
            <div className={styles.tabs} role="group" aria-label="素材类型">
              {([["images", `图片 ${scene.images.length}`], ["colors", data.colorsPending ? "颜色待提供" : `颜色 ${colors.length}`], ["copy", `文案 ${texts.length}`], ["motion", `动效 ${sceneMotions.length}`]] as const).map(([id, label]) => (
                <button key={id} type="button" className={studio.control} disabled={id==="colors" && data.colorsPending} aria-pressed={tab === id} onClick={() => { setTab(id); setMotionView("scene"); if (id==="copy" || id==="colors" || id==="motion") setView("scene"); else if (id==="images" && (tab==="colors" || tab==="copy" || tab==="motion")) setView("split"); setLocated(""); setFocusedColor(""); inspector.current?.scrollTo(0,0); }}>{label}</button>
              ))}
              {tab !== "motion" && <button type="button" className={styles.keyToggle}
                title={showKeys ? "隐藏字段名" : "显示字段名"} aria-label="显示字段名"
                aria-pressed={showKeys} onClick={() => setShowKeys(value => !value)}>
                <TurntableAssetIcon name="code" />
              </button>}
            </div>
            {isScanReward(scene) && tab==="images" && <label className={styles.rewardSwitch}>
              奖励展示
              <select value={edit.rewardMode??"both"} onChange={event=>{
                const rewardMode=event.target.value as SceneEdit["rewardMode"];
                onDraft(asset.id,{...edit,rewardMode});
                setView("split");setLocated("");setFocusedColor("textHighLightColor");
              }}>
                <option value="both">积分和现金</option>
                <option value="points">仅积分</option>
                <option value="cash">仅现金</option>
              </select>
            </label>}
            {tab === "images" && sceneMotions.length > 0 && !motions.imageReviews.get(scene.id)?.confirmed &&
              <button type="button" className={workbench.utility} onClick={() => { setTab("motion"); setView("scene"); }}>
                确认动效用图
              </button>}
            {tab === "images" && scope}
            {tab === "images" && <ul className={styles.images}>{scene.images.map((image) => (
              <li key={image.id} data-current={image.id === source?.id}>
                <button type="button" data-edit-id={image.id} aria-label={"编辑 " + image.title} disabled={processing}
                  onClick={() => editImage(image.id)}>
                  {(!image.unavailable || edit.sources?.[image.id]?.replacement) && <Artwork asset={image} edit={edit.sources?.[image.id]} />}
                  <span><strong>{image.title}</strong><TurntableFieldKey value={image.key} />
                    {edit.sources?.[image.id]?.replacement ? <small>已替换</small> : (image.unavailable || edit.needsReview?.includes(image.id)) && <small>待审核</small>}
                  </span>
                </button>
                <button type="button" aria-label={"定位 " + image.title} title="定位到手机场景"
                  onClick={() => locateImage(image.id)}><TurntableAssetIcon name="locate" /></button>
                <label className={styles.replace} title={"替换 " + image.title + ((links.get(image.id)?.length ?? 0) > 1 ? " · 同步到 " + links.get(image.id)?.length + " 个场景" : "")}>
                  <TurntableAssetIcon name="upload" />
                  <input aria-label={"替换 " + image.title} type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" disabled={processing}
                    onChange={(event) => {
                      const file = event.currentTarget.files?.[0];
                      event.currentTarget.value = "";
                      if (file) void replaceImage(image, file);
                    }} />
                </label>
              </li>
            ))}</ul>}
            {tab === "copy" && <div className={styles.copyFields}>
              <p>{texts.length ? isScanReward(scene) ? "与翻译同步 · 按页面定位" : "与翻译同步 · 位置为估算" : "暂无可编辑文案。"}</p>
              {texts.map(r=><label key={r.index}>
                <strong>{r.label}</strong><TurntableFieldKey value={r.field} />
                <textarea rows={2} value={r.value??""} aria-label={r.label}
                  disabled={!copyModel.catalog}
                  onFocus={()=>{setFocusedColor(r.field!);if(view==="asset")setView("scene");}}
                  onChange={e=>{writeCopy(copyModel,r.index!,e.target.value);setMessage("文案已同步到本轮翻译和预览");}} />
                <VariableWarning model={copyModel} index={r.index!} />
                {r.value!==r.copy&&<button className={studio.control} type="button" onClick={()=>writeCopy(copyModel,r.index!,r.copy??"")}>恢复原文</button>}
              </label>)}
            </div>}
            {tab === "colors" && <PackageColors key={scene.id} fields={colors} changes={paletteEdit.paletteChanges ?? {}}
              selected={focusedColor} locate={locateColor} onEdit={() => { setFocusedColor(""); setLocated(""); }} update={(key, next) => {
                const paletteChanges = { ...paletteEdit.paletteChanges };
                if (view==="asset") setView("scene");
                updatePalette(paletteChanges, key, next, scene.market === "br" && !!scene.scan);
                onDraft("palette", { ...paletteEdit, paletteChanges });
                setLocated("");
                setFocusedColor("");
                setMessage(isScanReward(scene) ? "已同步到扫码助力页"
                  : inactiveFeedSubtitle(scene,key) ? "已暂存 · 当前卡片使用卖点副标题"
                  : scene.id==="feed" && regionFor(scene,key) ? "已同步到当前异形卡"
                  : regionFor(scene,key) || colorArea(scene.id,key) ? "已更新预览 · 区域为推测" : "颜色已暂存，该字段尚未绑定位置");
              }} />}
            {tab === "motion" && (sceneMotions.length
              ? <MotionList model={{ ...motions, scenes: sceneMotions }} selected={scene.id} inScene />
              : <p className={styles.note}>当前场景没有动效。</p>)}
          </>}
        </aside>
      </div>
      <footer className={studio.stageFooter}>
        <span role="status">{processing ? "正在处理图片…" : motions.busy.length ? "正在处理动效…" : message || (dirty ? "有未暂存的改动" : saved[asset.id] ? "已暂存 · 刷新后恢复原案例" : "仅本轮保留，刷新后恢复原案例")}</span>
        <div>
          <button type="button" className={workbench.utility} disabled={!dirty || processing}
            onClick={() => { onSave(asset.id, edit); onSave("palette", paletteEdit); setMessage("已暂存 · 刷新后恢复原案例"); }}>暂存本次修改</button>
          <button type="button" className={workbench.primary} disabled={processing || !!motions.busy.length} onClick={() => onNext(asset.id)}>暂存并进入整页预览{!processing && <TurntableGuideHand />}</button>
        </div>
      </footer>
    </section>
  );
}

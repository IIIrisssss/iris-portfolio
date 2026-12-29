import { TurntableAssetIcon } from "./TurntableAssetIcon";
import studio from "./TurntableStudio.module.css";
import { TurntableModeSwitch } from "./TurntableModeSwitch";
import { useState } from "react";
import { Artwork, assetSource, recordedConcept, sceneAssets, defaultEdit } from "./TurntableWorkbenchAssets";
import type { Asset } from "./TurntableWorkbenchAssets";
import { SceneLayers } from "./TurntableSceneLayers";
import { inactiveFeedSubtitle, isScanReward } from "./TurntableSceneLayout";
import { fieldShape, regionFor } from "./TurntableLiveFields";
import { TurntableReviewPreview } from "./TurntableReviewPreview";
import type { ReviewColor, ReviewPackage, ReviewScene } from "./TurntableReviewData";
import { PhoneFrame, PhonePreview } from "./TurntablePhonePreview";
import { colorReferenceImages, turntableColorLocations } from "./TurntableColorLocations";
import { ColorInputs, paint } from "./TurntablePackageColors";
import type { PackageColor, PaletteChanges } from "./TurntableReviewData";
import type { Gameplay } from "./TurntablePromptData";
import { ReviewColors } from "./TurntableReviewStage";
import workbench from "./TurntableWorkbench.module.css";
import styles from "./TurntableGenerationPreview.module.css";

export const extendedAssets = sceneAssets.filter(({ id }) => id !== recordedConcept.id);
export type ExtensionView = "motion" | "canvas" | "focus" | "colors" | "color-location";
export type ExtensionScene = { review?: ReviewScene; id: string; title: string; group: string; preview: Asset; assets: Asset[]; baseOnly?: boolean; simulated?: boolean; colors?: string[]; illustrative?: boolean };

function simulatedScene(asset: Asset): ExtensionScene {
  const [group, description] = asset.title.split(" · ");
  return { id: asset.id, title: description ?? asset.title, group, assets: [asset], preview: recordedConcept, simulated: true };
}

export function getExtensionScenes(data?: ReviewPackage): ExtensionScene[] {
  if (!data?.groups.length) return extendedAssets.map(simulatedScene);
  return data.groups.flatMap((group) => group.scenes.map((scene) => ({
    review: scene, id: scene.id, baseOnly: scene.baseOnly, group: group.title, title: scene.title, preview: scene.preview,
    assets: scene.images.filter((image) => !image.unavailable && !image.fixed), colors: scene.colors, illustrative: scene.illustrative,
  })));
}

function ContextPhone({ scene, selected }: { scene: ExtensionScene; selected?: Asset }) {
  if (scene.review) {
    const current=scene.review.currentEdit;
    const sources = { ...current?.sources };
    for (const item of scene.assets) if (item.src && !sources[item.id]?.replacement) {
      const pic=scene.review.images.find(i=>i.id===item.id);
      if(pic) sources[pic.id]={...defaultEdit,...sources[pic.id],replacement:item.src};
    }
    return <TurntableReviewPreview asset={scene.preview} scene={scene.review} edit={{...defaultEdit,...current, sources}}
      logos={scene.review.logos??{}} focusedImage={selected?.id} />;
  }
  return <PhonePreview asset={scene.preview}>{scene.simulated && (
    <div className={styles.simulatedSlot}><Artwork asset={scene.assets[0]} /></div>
  )}</PhonePreview>;
}

export function SplitResults({ assets, selected, onSelect, focused, onShowAll }: {
  assets: Asset[];
  selected: Asset;
  onSelect: (asset: Asset) => void;
  focused: boolean;
  onShowAll: () => void;
}) {
  return <>
    {focused && <div className={styles.toolbar}>
      <button type="button" className={workbench.utility} onClick={onShowAll}>查看全部拆图</button>
    </div>}
    <ul className={styles.splitGrid} data-focused={focused} aria-label="拆图素材">
      {(focused ? [selected] : assets).map((asset) => (
        <li className={styles.splitItem} key={asset.id}>
          <button type="button" className={styles.splitImage} aria-label={`查看拆图${asset.title}`}
            aria-pressed={selected.id === asset.id} onClick={() => onSelect(asset)}><Artwork asset={asset} /></button>
          <div className={styles.caption}>
            <strong>{asset.title}</strong>
            <small>{asset.size.join(" × ")} px</small>
            <a className={`${styles.originalLink} ${studio.toolIcon}`} title="在新标签页查看原图" href={assetSource(asset)} target="_blank" rel="noreferrer"
              aria-label={`在新标签页打开${asset.title}原图`}><TurntableAssetIcon name="external" /></a>
          </div>
        </li>
      ))}
    </ul>
  </>;
}

type GenerationPalette = {
  fields: Map<string, PackageColor>;
  changes: PaletteChanges;
  update: (key: string, value?: PaletteChanges[string]) => void;
};

export function ExtensionResults({ scenes, view, selected, activeSceneId, colorState, onView, onFocus, onOpenImage, onLocateColor }: {
  scenes: ExtensionScene[];
  view: ExtensionView;
  selected: Asset;
  activeSceneId?: string;
  colorState: GenerationPalette & { country: string; gameplay: Gameplay; colors?: ReviewColor[]; error?: boolean; focusedKey?: string };
  onView: (view: ExtensionView) => void;
  onFocus: (scene: ExtensionScene, asset?: Asset) => void;
  onLocateColor: (key: string) => void;
  onOpenImage: (asset: Asset) => void;
}) {
  const scene = scenes.find(({ id }) => id === activeSceneId) ?? scenes.find(({ assets }) => assets.some(({ id }) => id === selected.id)) ?? scenes[0];
  const focusedColor = colorState.colors?.find(({ key }) => key === colorState.focusedKey);
  const resolvedView = view === "color-location" && !focusedColor ? "colors" : view;
  return <>
    {(resolvedView === "canvas" || resolvedView === "focus") && <div className={styles.toolbar} role="group" aria-label="图片视图">
      <span>图片视图</span>
      <TurntableModeSwitch label="图片视图" value={resolvedView}
        options={[["canvas", "画布模式"], ["focus", "聚焦模式"]]} onChange={onView} />
    </div>}
    {resolvedView === "canvas" && (
      <ul className={styles.canvasGrid} aria-label="场景手机预览">
        {scenes.map((entry) => (
          <li key={entry.id}>
            <button type="button" className={styles.sceneButton} onClick={() => onFocus(entry)}
              aria-label={`聚焦${entry.group} · ${entry.title}`}>
              <ContextPhone scene={entry} />
              <span className={styles.caption}>
                <strong>{entry.title}</strong>
                <small>{entry.simulated || entry.illustrative ? `${entry.group} · 场景示意` : entry.group}</small>
              </span>
            </button>
          </li>
        ))}
      </ul>
    )}
    {resolvedView === "focus" && scene && <ExtensionFocus scenes={scenes} onFocus={onFocus} scene={scene} selected={selected} onOpenImage={onOpenImage} key={`${scene.id}/${selected.id}`} />}
    {resolvedView === "color-location" && focusedColor && <div className={styles.colorLocation}>
      <button type="button" className={studio.backButton} onClick={() => onView("colors")}><TurntableAssetIcon name="back" />全部颜色</button>
      <ExtensionColorPreview key={focusedColor.key} color={focusedColor} scenes={scenes} palette={colorState} />
    </div>}
    {resolvedView === "colors" && (
      <section aria-label="生成颜色" className={styles.colors}>
        {colorState.colors ? <ReviewColors country={colorState.country} gameplay={colorState.gameplay} colors={colorState.colors} onLocate={onLocateColor} palette={colorState} /> : (
          <p role="status">{colorState.error ? "生成颜色读取失败，请刷新后重试。" : "正在载入生成色值…"}</p>
        )}
      </section>
    )}
  </>;
}

function ExtensionColorPreview({ color, scenes, palette }: { color: ReviewColor; scenes: ExtensionScene[]; palette: GenerationPalette }) {
  const field = palette.fields.get(color.key);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [editing, setEditing] = useState(false);
  const assigned = scenes.filter((scene) => scene.colors?.includes(color.key));
  if (color.key === "ModalButtonTextColor") {
    const success = assigned.findIndex(scene => scene.id === "success" && scene.review?.market === "br" && !scene.review.scan);
    if (success > 0) assigned.unshift(...assigned.splice(success, 1));
  }
  const locations = turntableColorLocations[color.key] ?? [];
  const targets = assigned.length ? assigned.map((scene) => ({
    sceneId: scene.id, name: scene.group + " · " + scene.title, image: scene.preview,
    review:scene.review, bounds: (scene.review && regionFor(scene.review,color.key)?.box) ?? (scene.illustrative ? undefined : locations.find((item) => item.sceneId === scene.id)?.bounds),
    part: locations.find((item) => item.sceneId === (scene.id === "jpNewYearTask" ? "taskVertical" : scene.id))?.part ?? color.label,
  })) : locations.flatMap((target) => {
    const scene = scenes.find(({ id }) => id === target.sceneId);
    const reference = colorReferenceImages[target.sceneId];
    const image = scene?.simulated ? reference : scene?.preview ?? reference;
    if (!image) return [];
    return [{ ...target, review:scene?.review, image, name: reference?.title ?? `${scene?.group} · ${scene?.title}` }];
  });
  const target = targets[selectedIndex];
  const inactive=inactiveFeedSubtitle(target?.review,color.key);
  return (
    <section className={styles.focusGrid} data-color-preview aria-label="颜色定位">
      <figure className={styles.deviceFigure}>
        <figcaption className={styles.caption} aria-live="polite">
          <strong>{target?.name ?? "未找到对应画面"}</strong>
          <small>{inactive ? "仅不带卖点的卡片显示普通副标题" : target ? (target.bounds ? (editing ? "实时配色预览" : "颜色定位") : "所属场景 · 位置待标注") : "暂无定位参考"}</small>
        </figcaption>
        {target && <div className={styles.colorPreviewCanvas}>
          <div className={styles.colorPreviewFrame} style={{ width: `min(100%, calc(var(--preview-height) * ${target.review ? 390/844 : target.image.size[0] / target.image.size[1]}))` }}>
            <PhoneFrame ratio={target.review ? 390 / 844 : target.image.size[0] / target.image.size[1]}>
            <div className={styles.colorPreviewImage}>
            {target.review ? <SceneLayers scene={target.review} highlight={["ProfileWithdrawBgOffColor","AssetAreaActionDisabledTextColor"].includes(color.key) ? color.key : !editing && (isScanReward(target.review) || (target.review.id === "jpNewYearTask" || target.review.preview.id.endsWith("-task-multi"))) ? color.key : undefined}/> : <Artwork asset={target.image} />}
            {!editing && target.bounds && target.review?.id !== "jpNewYearTask" && !target.review?.preview.id.endsWith("-task-multi") && !isScanReward(target.review) && <span key={color.key + selectedIndex} data-location-pulse className={styles.locationMarker} aria-hidden="true"
              style={{ left: `${target.bounds[0]}%`, top: `${target.bounds[1]}%`, width: `${target.bounds[2]}%`, height: `${target.bounds[3]}%`, ...fieldShape(target.review && regionFor(target.review,color.key), target.review) }} />}
            </div>
            </PhoneFrame>
          </div>
        </div>}
      </figure>
      <div className={`${styles.rawFigure} ${styles.colorDetails}`}>
        <h3>{color.label}</h3>
        <dl>
          <dt>字段 Key</dt><dd><code>{color.key}</code></dd>
          <dt>当前色值</dt><dd className={styles.locatedValue}>
            {color.value && <span aria-hidden="true" style={{ background: paint(color.value) || undefined }} />}
            {color.value ?? "待审核"}
          </dd>
          {field && <><dt>修改颜色</dt><dd>
            <div onFocus={() => setEditing(true)}>
              <ColorInputs field={field} change={palette.changes[color.key]} update={(key, value) => {
                setEditing(true);
                palette.update(key, value);
              }} />
            </div>
            <small>{inactive ? "当前卡片请修改卖点副标题颜色。" : target?.review?.id==="feed" && target.bounds ? "同步至当前异形卡" : target?.review && regionFor(target.review,color.key) ? "预览同步修改 · 对应区域为推测" : "同步至审核，原稿不变"}</small>
          </dd></>}
          {targets.length > 1 && <>
            <dt><label htmlFor="turntable-color-scene">所属场景</label></dt>
            <dd><select id="turntable-color-scene" value={selectedIndex} onChange={(event) => { setSelectedIndex(Number(event.target.value)); setEditing(false); }}>
              {targets.map(({ sceneId, name }, index) => <option key={sceneId} value={index}>{name}</option>)}
            </select></dd>
          </>}
          {target && <><dt>对应位置</dt><dd>{target.part}</dd></>}
        </dl>
      </div>
    </section>
  );
}

function ExtensionFocus({ scene, selected, onOpenImage, scenes, onFocus }: { scene: ExtensionScene; selected: Asset; onOpenImage: (asset: Asset) => void; scenes: ExtensionScene[]; onFocus: (scene: ExtensionScene, asset?: Asset) => void }) {
  const asset = scene.assets.find(item => item.id === selected.id) ?? scene.assets[0];
  const field = scene.review?.images.find(i => i.id === asset?.id);
  const related = asset ? scenes.filter(item => item.assets.some(i => i.id === asset.id)) : [];
  return (
    <section className={styles.focusGrid} data-single={!asset || undefined} aria-label="聚焦素材预览">
      <figure className={styles.deviceFigure}>
        <figcaption className={styles.caption}>
          {related.length > 1
            ? <select aria-label="单图所属场景" value={scene.id} onChange={e=>onFocus(related.find(i=>i.id===e.target.value) ?? scene, asset)}>
              {related.map(s=><option key={s.id} value={s.id}>{s.group} · {s.title}</option>)}
            </select> : <strong>{scene.title}</strong>}
          <small>{scene.simulated || scene.illustrative ? "结构示意" : field?.placement==="instance" ? "Figma 组件位置" : "手机预览 · 位置示意"}</small>
        </figcaption>
        <div className={styles.focusDevice}><ContextPhone scene={scene} selected={asset} /></div>
      </figure>
      {asset && <figure className={styles.rawFigure}>
        <figcaption className={styles.caption}>
          {scene.assets.length > 1
            ? <select aria-label="场景单图" value={asset.id} onChange={e=>onFocus(scene,scene.assets.find(i=>i.id===e.target.value))}>
              {scene.assets.map(a=><option key={a.id} value={a.id}>{a.title}</option>)}
            </select> : <strong>{asset.title}</strong>}
          {field?.key && <code>{field.key}</code>}
          <small>{asset.size.join(" × ")} px</small>
        </figcaption>
        <button type="button" className={styles.rawImage} aria-label={`查看${asset.title}原图`}
          onClick={() => onOpenImage(asset)}><Artwork asset={asset} /></button>
      </figure>}
    </section>
  );
}

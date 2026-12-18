import { useState } from "react";
import { Artwork, assetSource, recordedConcept, sceneAssets } from "./TurntableWorkbenchAssets";
import type { Asset } from "./TurntableWorkbenchAssets";
import type { ReviewColor, ReviewPackage } from "./TurntableReviewData";
import { PhonePreview } from "./TurntablePhonePreview";
import { colorReferenceImages, turntableColorLocations } from "./TurntableColorLocations";
import { ColorInputs, paint } from "./TurntablePackageColors";
import type { PackageColor, PaletteChanges } from "./TurntableReviewData";
import type { Gameplay } from "./TurntablePromptData";
import { ReviewColors } from "./TurntableReviewStage";
import workbench from "./TurntableWorkbench.module.css";
import styles from "./TurntableGenerationPreview.module.css";

export const extendedAssets = sceneAssets.filter(({ id }) => id !== recordedConcept.id);
export type ExtensionView = "motion" | "canvas" | "focus" | "colors" | "color-location";
export type ExtensionScene = { id: string; title: string; group: string; preview: Asset; assets: Asset[]; baseOnly?: boolean; simulated?: boolean; colors?: string[]; illustrative?: boolean };

const previewSceneIds: Record<string, string> = {
  feed: "feed",
  banner: "cold1",
  "cold-1": "cold1",
  "cold-2": "cold2",
  "cold-3": "cold3",
  modal: "success",
  share: "qr",
  "return-card": "reflow",
};

function simulatedScene(asset: Asset): ExtensionScene {
  const [group, description] = asset.title.split(" · ");
  return { id: asset.id, title: description ?? asset.title, group, assets: [asset], preview: recordedConcept, simulated: true };
}

export function getExtensionScenes(data?: ReviewPackage): ExtensionScene[] {
  if (!data?.groups.length) return extendedAssets.map(simulatedScene);
  if (data.project) return data.groups.flatMap((group) => group.scenes.map((scene) => ({
    id: scene.id, baseOnly: scene.baseOnly, group: group.title, title: scene.title, preview: scene.preview,
    assets: scene.images.filter((image) => !image.unavailable), colors: scene.colors, illustrative: scene.illustrative,
  })));
  const panels = data.groups.flatMap((group) => group.scenes.map((scene) => {
    const originals = extendedAssets.filter(({ id }) => previewSceneIds[id] === scene.id);
    const assets = Array.from(new Map([...originals, ...scene.images.filter((image) => !image.unavailable)].map((image) => [image.id, image])).values());
    return { id: scene.id, title: scene.title, group: group.title, preview: scene.preview, assets: assets.length ? assets : [scene.preview] };
  }));
  return [...panels, ...extendedAssets.filter(({ id }) => !previewSceneIds[id]).map(simulatedScene)];
}

function ContextPhone({ scene }: { scene: ExtensionScene }) {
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
            <a className={styles.originalLink} href={assetSource(asset)} target="_blank" rel="noreferrer"
              aria-label={`在新标签页打开${asset.title}原图`}>查看原图 ↗</a>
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
  onFocus: (scene: ExtensionScene) => void;
  onLocateColor: (key: string) => void;
  onOpenImage: (asset: Asset) => void;
}) {
  const scene = scenes.find(({ id }) => id === activeSceneId) ?? scenes.find(({ assets }) => assets.some(({ id }) => id === selected.id)) ?? scenes[0];
  const focusedColor = colorState.colors?.find(({ key }) => key === colorState.focusedKey);
  const resolvedView = view === "color-location" && !focusedColor ? "colors" : view;
  return <>
    {(resolvedView === "canvas" || resolvedView === "focus") && <div className={styles.toolbar} role="group" aria-label="图片视图">
      <span>图片视图</span>
      {([["canvas","画布模式"],["focus","聚焦模式"]] as const).map(([id,title])=>(
        <button key={id} type="button" className={workbench.utility} aria-pressed={id === resolvedView} onClick={()=>onView(id)}>{title}</button>
      ))}
    </div>}
    {resolvedView === "color-location" && <button type="button" className={workbench.utility} onClick={()=>onView("colors")}>← 全部颜色</button>}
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
    {resolvedView === "focus" && scene && <ExtensionFocus scene={scene} selected={selected} onOpenImage={onOpenImage} key={`${scene.id}/${selected.id}`} />}
    {resolvedView === "color-location" && focusedColor && <ExtensionColorPreview key={focusedColor.key} color={focusedColor} scenes={scenes} palette={colorState} />}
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
  const assigned = scenes.filter((scene) => scene.colors?.includes(color.key));
  const locations = turntableColorLocations[color.key] ?? [];
  const targets = assigned.length ? assigned.map((scene) => ({
    sceneId: scene.id, name: scene.group + " · " + scene.title, image: scene.preview,
    bounds: scene.illustrative ? undefined : locations.find((item) => item.sceneId === scene.id)?.bounds,
    part: locations.find((item) => item.sceneId === scene.id)?.part ?? color.label,
  })) : locations.flatMap((target) => {
    const scene = scenes.find(({ id }) => id === target.sceneId);
    const reference = colorReferenceImages[target.sceneId];
    const image = reference ?? (scene?.simulated ? undefined : scene?.preview);
    if (!image) return [];
    return [{ ...target, image, name: reference?.title ?? `${scene?.group} · ${scene?.title}` }];
  });
  const target = targets[selectedIndex];
  return (
    <section className={styles.focusGrid} data-color-preview aria-label="颜色定位">
      <figure className={styles.deviceFigure}>
        <figcaption className={styles.caption} aria-live="polite">
          <strong>{target?.name ?? "未找到对应画面"}</strong>
          <small>{target ? (target.bounds ? "蓝框为颜色位置示意" : "所属场景 · 位置待标注") : "此字段暂无可用的定位参考。"}</small>
        </figcaption>
        {target && <div className={styles.colorPreviewCanvas}>
          <div className={styles.colorPreviewImage} style={{ width: `min(100%, calc(var(--preview-height) * ${target.image.size[0] / target.image.size[1]}))` }}>
            <Artwork asset={target.image} />
            {target.bounds && <span className={styles.locationMarker} aria-hidden="true"
              style={{ left: `${target.bounds[0]}%`, top: `${target.bounds[1]}%`, width: `${target.bounds[2]}%`, height: `${target.bounds[3]}%` }} />}
          </div>
        </div>}
      </figure>
      <div className={`${styles.rawFigure} ${styles.colorDetails}`}>
        <h3>{color.label}</h3>
        <dl>
          <dt>字段 Key</dt><dd><code>{color.key}</code></dd>
          <dt>当前色值</dt><dd className={styles.locatedValue}>
            {color.value && <span aria-hidden="true" style={{ backgroundColor: paint(color.value) || undefined }} />}
            {color.value ?? "待审核"}
          </dd>
          {field && <><dt>修改颜色</dt><dd>
            <ColorInputs field={field} change={palette.changes[color.key]} update={palette.update} />
            <small>修改会带入设计审核，左侧截图保留原色。</small>
          </dd></>}
          {targets.length > 1 && <>
            <dt><label htmlFor="turntable-color-scene">所属场景</label></dt>
            <dd><select id="turntable-color-scene" value={selectedIndex} onChange={(event) => setSelectedIndex(Number(event.target.value))}>
              {targets.map(({ sceneId, name }, index) => <option key={sceneId} value={index}>{name}</option>)}
            </select></dd>
          </>}
          {target && <><dt>对应位置</dt><dd>{target.part}</dd></>}
        </dl>
      </div>
    </section>
  );
}

function ExtensionFocus({ scene, selected, onOpenImage }: { scene: ExtensionScene; selected: Asset; onOpenImage: (asset: Asset) => void }) {
  return (
    <section className={styles.focusGrid} aria-label="聚焦素材预览">
      <figure className={styles.deviceFigure}>
        <figcaption className={styles.caption}>
          <strong>{scene.title}</strong>
          <small>{scene.simulated || scene.illustrative ? "手机预览 · 场景示意" : "手机预览"}</small>
        </figcaption>
        <div className={styles.focusDevice}><ContextPhone scene={scene} /></div>
      </figure>
      <figure className={styles.rawFigure}>
        <figcaption className={styles.caption}>
          <strong>{selected.title}</strong><small>{selected.size.join(" × ")} px</small>
        </figcaption>
        <button type="button" className={styles.rawImage} aria-label={`查看${selected.title}原图`}
          onClick={() => onOpenImage(selected)}><Artwork asset={selected} /></button>
      </figure>
    </section>
  );
}

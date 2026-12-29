import { isScanReward } from "./TurntableSceneLayout";
import { SceneLayers } from "./TurntableSceneLayers";
import { fieldShape, regionFor } from "./TurntableLiveFields";
import { imageArea } from "./TurntableImageAreas";
import { turntableColorLocations } from "./TurntableColorLocations";
import { PhoneFrame } from "./TurntablePhonePreview";
import { SceneArtwork } from "./TurntableSceneEdit";
import type { LogoFiles, SceneEdit } from "./TurntableSceneEdit";
import type { ReviewScene } from "./TurntableReviewData";
import type { Asset } from "./TurntableWorkbenchAssets";
import styles from "./TurntableReviewStage.module.css";

export function replayLocationPulse(container: ParentNode | null) {
  container?.querySelectorAll("[data-location-pulse]").forEach(marker => {
    for (const animation of marker.getAnimations()) {
      animation.currentTime = 0;
      animation.play();
    }
  });
}

const colorAreas: Record<string, { scene: string; box: [number, number, number, number] }> = {
  AssetAreaCardBgColor: { scene: "main", box: [10, 18, 84, 15] },
  AssetAreaBalanceTextColor: { scene: "main", box: [15, 20, 32, 5] },
  AssetAreaRemainingTextColor: { scene: "main", box: [15, 25, 43, 4] },
  AssetAreaActionDisabledTextColor: { scene: "main", box: [64, 20, 26, 6] },
  AssetAreaActionDisabledBgColor: { scene: "main", box: [64, 20, 26, 6] },
  SpinWheelTextColor: { scene: "main", box: [14, 36, 77, 43] },
  TimeTextColor: { scene: "main", box: [17, 13, 67, 4] },
  ShareImageTitleColor: { scene: "og", box: [7, 45, 87, 5] },
  ShareImageTextColor: { scene: "og", box: [7, 50, 87, 6] },
};

export function colorArea(sceneId: string, key: string) {
  if(sceneId==="feed")return undefined; // Placement comes from the current card layout.
  const area = colorAreas[key];
  if (area?.scene === sceneId) return area.box;
  const mapped = turntableColorLocations[key]?.find((item) => item.sceneId === sceneId);
  if (mapped) return mapped.bounds;
  if (sceneId === "main") {
    if (key.startsWith("AssetAreaProgress")) return [9, 23, 80, 5];
    if (key.startsWith("AssetAreaThreshold")) return [10, 17, 52, 8];
    if (key.startsWith("AssetAreaAction")) return [65, 14, 24, 7];
    if (key.startsWith("Navi")) return [3, 3, 94, 8];
    if (key === "wheelSurface") return [3, 32, 94, 44];
    if (key.startsWith("button")) return [4, 63, 92, 13];
    if (key === "textHighLightColor") return [10, 19, 80, 16];
  }
  if (key.includes("selling_point")) return [4, 73, 92, 13];
  if (key.startsWith("SharePanelProgress")) return [6, 55, 88, 32];
  if (key.startsWith("supportDialog")) return [15, 42, 70, 24];
  if (key.startsWith("ModalButton")) return [23, 55, 54, 10];
  return undefined;
}

export function TurntableReviewPreview({ asset, scene, edit, logos, className, focusedColor, focusedImage, selectedImage, motion, manualMotion }: {
  asset: Asset; scene?: ReviewScene; edit?: SceneEdit; logos: LogoFiles; className?: string; focusedColor?: string; focusedImage?: string; selectedImage?: string; manualMotion?: boolean; motion?: NonNullable<ReviewScene["motion"]>;
}) {
  const region=scene && focusedColor && !focusedImage ? regionFor(scene,focusedColor) : undefined;
  const area = scene && focusedImage ? imageArea(scene, focusedImage)
    : scene && focusedColor ? region?.box ?? colorArea(scene.id, focusedColor) : undefined;
  const mode=scene?.id==="main" ? edit?.colorChoices?.["turn_table.AssetAreaActionDisabledTextColor"] : undefined;
  const buttonArea=colorAreas.AssetAreaActionDisabledTextColor.box;
  return (
    <PhoneFrame className={className} ratio={scene ? 390/844 : asset.size[0] / asset.size[1]}>
      <div className={styles.capture}>
      <SceneArtwork fillFrame asset={asset} edit={edit?.replacement && (motion || selectedImage!=="scene" && (selectedImage || focusedImage || edit.showLayers)) ? {...edit,replacement:undefined} : edit} logos={logos}>
        {scene && <SceneLayers scene={scene} edit={edit} logos={logos} selected={focusedImage||selectedImage}
          focus={focusedImage} motion={motion} manualMotion={manualMotion} highlight={(focusedColor === "ProfileWithdrawBgOffColor" || focusedColor === "AssetAreaActionDisabledTextColor") || isScanReward(scene) || (scene.id === "jpNewYearTask" || scene.preview.id.endsWith("-task-multi")) ? focusedColor : undefined}/>}
      </SceneArtwork>
      {mode !== undefined && scene?.market !== "br" && (
        <span className={styles.modeSample}
          style={{ left: `${buttonArea[0]}%`, top: `${buttonArea[1]}%`, width: `${buttonArea[2]}%`, height: `${buttonArea[3]}%`,
            color: mode === 0 ? "#292624" : "#fff", background: mode === 0 ? "#ddd5d0" : "#443837" }}>
          {asset.id.startsWith("review-page-jp-") ? "換金" : "Sacar"}
        </span>
      )}
      {area && scene?.id !== "jpNewYearTask" && !scene?.preview.id.endsWith("-task-multi") && !isScanReward(scene) && <span key={focusedImage || focusedColor} data-location-pulse className={styles.colorMarker} data-image-location={focusedImage || undefined} aria-hidden="true"
        style={{ left: `${area[0]}%`, top: `${area[1]}%`, width: `${area[2]}%`, height: `${area[3]}%`, ...fieldShape(region,scene) }} />}
      </div>
    </PhoneFrame>
  );
}

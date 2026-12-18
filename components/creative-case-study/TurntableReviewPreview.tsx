import type { CSSProperties } from "react";
import { imageArea } from "./TurntableImageAreas";
import { turntableColorLocations } from "./TurntableColorLocations";
import { PhoneFrame } from "./TurntablePhonePreview";
import { SceneArtwork } from "./TurntableSceneEdit";
import type { LogoFiles, SceneEdit } from "./TurntableSceneEdit";
import type { ReviewScene } from "./TurntableReviewData";
import type { Asset } from "./TurntableWorkbenchAssets";
import styles from "./TurntableReviewStage.module.css";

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
  lynx_feed_banner_pictures01_title_color: { scene: "feed", box: [7, 75, 85, 7] },
  lynx_feed_banner_pictures01_subtitle_color: { scene: "feed", box: [7, 81, 85, 6] },
  lynx_feed_banner_pictures01_not_interest_button_content_color: { scene: "feed", box: [5, 88, 45, 8] },
  lynx_feed_banner_pictures01_not_interest_button_background_color: { scene: "feed", box: [5, 88, 45, 8] },
};

export function colorArea(sceneId: string, key: string) {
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

export function TurntableReviewPreview({ asset, scene, edit, logos, className, focusedColor, focusedImage }: {
  asset: Asset; scene?: ReviewScene; edit?: SceneEdit; logos: LogoFiles; className?: string; focusedColor?: string; focusedImage?: string;
}) {
  const share = scene?.id === "og" ? scene.images.find(({ key }) => key === "ShareImage") : undefined;
  const shareEdit = share && edit?.sources?.[share.id];
  const area = scene && focusedImage ? imageArea(scene, focusedImage)
    : scene && focusedColor ? colorArea(scene.id, focusedColor) : undefined;
  const assetButtonMode = edit?.colorChoices?.["turn_table.AssetAreaActionDisabledTextColor"];
  const feedButtonMode = edit?.colorChoices?.["turn_table.feed-cancel-style"];
  const mode = scene?.id === "main" ? assetButtonMode : scene?.id === "feed" ? feedButtonMode : undefined;
  const buttonArea = scene?.id === "main" ? colorAreas.AssetAreaActionDisabledTextColor.box
    : colorAreas.lynx_feed_banner_pictures01_not_interest_button_content_color.box;
  return (
    <PhoneFrame className={className}>
      <SceneArtwork fillFrame asset={asset} edit={edit} logos={logos} />
      {share && shareEdit && (
        <div className={styles.sceneShareOverlay}>
          <SceneArtwork asset={share} edit={shareEdit} logos={logos} />
        </div>
      )}
      {mode !== undefined && (
        <span className={styles.modeSample}
          style={{ left: `${buttonArea[0]}%`, top: `${buttonArea[1]}%`, width: `${buttonArea[2]}%`, height: `${buttonArea[3]}%`,
            color: mode === 0 ? "#292624" : "#fff", background: mode === 0 ? "#ddd5d0" : "#443837" }}>
          {asset.id.startsWith("review-page-jp-")
            ? (scene?.id === "main" ? "換金" : "また今度")
            : (scene?.id === "main" ? "Sacar" : "Não tenho interesse")}
        </span>
      )}
      {area && <span className={styles.colorMarker} aria-hidden="true"
        style={{ left: `${area[0]}%`, top: `${area[1]}%`, width: `${area[2]}%`, height: `${area[3]}%` } as CSSProperties} />}
    </PhoneFrame>
  );
}

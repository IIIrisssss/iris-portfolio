import type { ReactNode } from "react";
import { Artwork } from "./TurntableWorkbenchAssets";
import type { Asset } from "./TurntableWorkbenchAssets";
import styles from "./TurntableGenerationPreview.module.css";

export function PhoneFrame({ children, className, ratio = 390 / 844 }: { children: ReactNode; className?: string; ratio?: number }) {
  return (
    <div className={className ? `${styles.phone} ${className}` : styles.phone}>
      <div className={styles.screen} style={{aspectRatio:ratio}}>{children}</div>
    </div>
  );
}

export function PhonePreview({ asset, children }: { asset: Asset; children?: ReactNode }) {
  return <PhoneFrame ratio={asset.size[0]/asset.size[1]}><Artwork asset={asset} />{children}</PhoneFrame>;
}

const jpShareTargets = [
  ["download", "Download"], ["whatsapp", "WhatsApp"], ["link", "Copy link"],
  ["message", "Message"], ["facebook", "Facebook"], ["whatsapp", "WhatsApp"],
];

export function JpScanSharePreview({ asset, expanded }: { asset: Asset; expanded?: boolean }) {
  return <PhoneFrame className={expanded ? styles.jpShareExpanded : undefined}>
    <div className={styles.jpShareScene}>
      <div className={styles.jpShareBackdrop} aria-hidden="true"/>
      <div className={styles.jpShareCandidate}><Artwork asset={asset}/></div>
      <div className={styles.jpShareSheet} aria-hidden="true">
        <strong>Send to</strong><span className={styles.jpShareClose}>×</span>
        <div className={styles.jpShareTargets}>{jpShareTargets.map(([icon, label], index) =>
          <div key={index}>
            <span data-download={icon === "download" || undefined} style={{backgroundImage:
              'url(/api/turntable-preview/review-image-jp-eoy-share-' + icon + '.webp)'}}/>
            <small>{label}</small>
          </div>
        )}</div>
        <i/>
      </div>
    </div>
  </PhoneFrame>;
}

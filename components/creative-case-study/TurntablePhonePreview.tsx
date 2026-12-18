import type { ReactNode } from "react";
import { Artwork } from "./TurntableWorkbenchAssets";
import type { Asset } from "./TurntableWorkbenchAssets";
import styles from "./TurntableGenerationPreview.module.css";

export function PhoneFrame({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={className ? `${styles.phone} ${className}` : styles.phone}>
      <div className={styles.screen}>{children}</div>
    </div>
  );
}

export function PhonePreview({ asset, children }: { asset: Asset; children?: ReactNode }) {
  return <PhoneFrame><Artwork asset={asset} />{children}</PhoneFrame>;
}

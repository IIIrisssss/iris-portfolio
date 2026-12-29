import { TurntableGuideHand } from "./TurntableAssetIcon";
import styles from "./TurntableWorkbench.module.css";

export function TurntableDirectionChoices({ directions, onSelect }: {
  directions: { name: string; detail: string }[];
  onSelect: (name: string) => void;
}) {
  return <div className={styles.directionChoices} role="group" aria-label="主题方向">
    {directions.map(({ name, detail }, index) => {
      const available = index === 0;
      return <button type="button" key={name} className={styles.utility} disabled={!available} onClick={() => onSelect(name)}>
        <strong>{name}</strong>
        <span>{detail}</span>
        <small>{available ? "可体验" : "仅供参考"}</small>
        {available && <TurntableGuideHand />}
      </button>;
    })}
  </div>;
}

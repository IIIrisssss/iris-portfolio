import type { CSSProperties, ReactNode } from "react";
import styles from "./TurntableModeSwitch.module.css";

export function TurntableModeSwitch<Value extends string>({ label, value, options, onChange, disabled }: {
  label: string;
  value: Value;
  options: readonly (readonly [Value, ReactNode])[];
  onChange: (value: Value) => void;
  disabled?: boolean;
}) {
  const selected = options.findIndex(([key]) => key === value);
  return <div className={styles.switch} data-mode-switch="" role="group" aria-label={label} style={{
    "--segments": options.length,
    "--segment-offset": `${Math.max(0, selected) * 100}%`,
  } as CSSProperties}>
    {options.map(([key, title]) =>
      <button key={key} type="button" aria-pressed={key === value} disabled={disabled} onClick={() => onChange(key)}>
        {title}
      </button>
    )}
  </div>;
}

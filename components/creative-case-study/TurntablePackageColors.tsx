import { colorChannels } from "./TurntableTrials";
import { useState } from "react";
import type { PackageColor, PaletteChanges } from "./TurntableReviewData";
import { TurntableAssetIcon } from "./TurntableAssetIcon";
import styles from "./TurntableReviewStage.module.css";

const tones: Record<string, string> = { 黑色: "#000000", 白色: "#ffffff" };

export function paint(value: string | null) {
  if (!value) return "";
  if (/^(#|rgba?\(|linear-gradient\()/.test(value)) return value;
  return tones[value.split("（")[0]] ?? "";
}

function GradientInput({ value, change }: { value: string; change: (next: string) => void }) {
  const [text, setText] = useState(value);
  const invalid = text !== value;
  return <label>渐变 CSS
    <textarea rows={3} value={text} onChange={(event) => {
      const next = event.target.value;
      setText(next);
      if (/^linear-gradient\([a-z\d#.,()%\s-]+\)$/i.test(next) && CSS.supports("background-image", next)) change(next);
    }} />
    {invalid && <small role="alert">渐变格式无效，仍使用上次有效值</small>}
  </label>;
}

export function PackageColors({ fields, changes, selected, locate, update }: {
  fields: PackageColor[];
  changes: PaletteChanges;
  selected: string;
  locate: (key: string) => void;
  update: (key: string, value?: PaletteChanges[string]) => void;
}) {
  if (!fields.length) return <p className={styles.note}>当前页面没有读取到独立颜色字段。</p>;
  return <ul className={styles.colorList}>
    {fields.map((field) => {
      const { key, label, readonly } = field;
      const { value, opacity } = changes[key] ?? field;
      const swatch = paint(value);
      const display = field.gradient ? "渐变" : value || "未匹配预设";
      return <li key={key} data-focused={selected === key}>
        <details>
          <summary>
            <span className={styles.swatch} data-missing={!swatch}
              style={{ background: swatch || undefined, opacity: (opacity ?? 100) / 100 }} />
            <span><strong>{label}</strong><code>{field.field}</code>
              <small>{display}{opacity !== undefined && opacity !== 100 ? " · " + opacity + "%" : ""} · {readonly ? "只读" : changes[key] ? "已修改" : field.generated ? "生成字段" : "素材包配置"}</small>
            </span>
          </summary>
          <ColorInputs field={field} change={changes[key]} update={update} />
        </details>
        <button type="button" aria-label={"定位 " + label} title="定位颜色" onClick={() => locate(key)}><TurntableAssetIcon name="view" /></button>
      </li>;
    })}
  </ul>;
}

type UpdateColor = (key: string, value?: PaletteChanges[string]) => void;

function HexControl({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const [input, setInput] = useState<string>();
  return <div className={styles.hex}>
    <input aria-label="选择颜色" type="color" value={value} onChange={(e) => { setInput(undefined); onChange(e.target.value); }} />
    <input aria-label="十六进制颜色" type="text" maxLength={7} value={input ?? value} aria-invalid={input !== undefined}
      onBlur={() => setInput(undefined)} onChange={(e) => {
        const text = e.target.value.trim();
        if (/^#?[0-9a-f]{6}$/i.test(text)) {
          setInput(undefined);
          onChange("#" + text.replace("#", ""));
        } else setInput(text);
      }} />
  </div>;
}

export function ColorInputs({ field, change, update }: {
  field: PackageColor; change?: PaletteChanges[string]; update: UpdateColor;
}) {
  const { key, options, readonly } = field;
  const { value, opacity } = change ?? field;
  const channels = colorChannels(value ?? "");
  const hex = channels ? "#" + channels.slice(0, 3).map((n) => n.toString(16).padStart(2, "0")).join("") : "#000000";
  if (readonly) return <small>素材包只读字段</small>;
  return <div className={styles.colorInputs}>
    {options ? <label>可选样式<select value={options.includes(value ?? "") ? value! : ""}
      onChange={(event) => update(key, { value: event.target.value, opacity })}>
      {!options.includes(value ?? "") && <option value="" disabled>当前值未匹配预设</option>}
      {options.map((name) => <option key={name}>{name}</option>)}
    </select></label> : field.gradient ?
      <GradientInput key={change ? "custom" : "base"} value={value ?? ""} change={(next) => update(key, { value: next })} /> :
      <HexControl value={hex} onChange={(next) => update(key, { value: next, opacity })} />}
    {opacity !== undefined && <label>透明度 {opacity}%
      <input type="range" min={0} max={100} value={opacity}
        onChange={(event) => update(key, { value, opacity: Number(event.target.value) })} />
    </label>}
    {field.linked && <small>{field.linked}</small>}
    {change && <button type="button" onClick={() => update(key)}>恢复素材包值</button>}
  </div>;
}

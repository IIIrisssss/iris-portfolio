import { useRef, type CSSProperties, type ReactNode, type PointerEvent } from "react";
import styles from "./TurntableModeSwitch.module.css";

export function TurntableModeSwitch<Value extends string>({ label, value, options, onChange, disabled }: {
  label: string;
  value: Value;
  options: readonly (readonly [Value, ReactNode])[];
  onChange: (value: Value) => void;
  disabled?: boolean;
}) {
  const selected = options.findIndex(([key]) => key === value);
  const gesture = useRef<{ id: number; start: number; dragging: boolean } | null>(null);
  const suppressClick = useRef(false);
  function position(event: PointerEvent<HTMLDivElement>) {
    const root = event.currentTarget;
    const first = root.querySelector("button")!.getBoundingClientRect();
    return Math.min(options.length - 1, Math.max(0, (event.clientX - first.left) / first.width - .5));
  }
  function finish(event: PointerEvent<HTMLDivElement>) {
    const active = gesture.current;
    if (!active || active.id !== event.pointerId) return;
    gesture.current = null;
    const root = event.currentTarget;
    delete root.dataset.dragging;
    root.style.removeProperty("--drag-offset");
    if (event.type !== "pointerup" || !active.dragging || disabled) return;
    suppressClick.current = true;
    const next = Math.round(position(event));
    if (next !== selected) onChange(options[next][0]);
  }
  return <div onPointerDown={event => {
    if (disabled || !event.isPrimary || event.button !== 0) return;
    suppressClick.current = false;
    gesture.current = { id: event.pointerId, start: event.clientX, dragging: false };
  }} onPointerMove={event => {
    const active = gesture.current;
    if (!active || active.id !== event.pointerId || !event.buttons) return;
    if (!active.dragging && Math.abs(event.clientX - active.start) < 5) return;
    const root = event.currentTarget;
    if (!active.dragging) root.setPointerCapture(active.id);
    active.dragging = true;
    root.dataset.dragging = "true";
    root.style.setProperty("--drag-offset", position(event) * 100 + "%");
  }} onPointerUp={finish} onPointerCancel={finish} onLostPointerCapture={finish}
    className={styles.switch} data-mode-switch="" role="group" aria-label={label} style={{
    "--segments": options.length,
    "--segment-offset": `${Math.max(0, selected) * 100}%`,
  } as CSSProperties}>
    {options.map(([key, title]) =>
      <button key={key} type="button" aria-pressed={key === value} disabled={disabled} onClick={event => { if (!event.detail || !suppressClick.current) onChange(key); }}>
        {title}
      </button>
    )}
  </div>;
}

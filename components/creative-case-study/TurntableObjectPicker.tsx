import { useRef, useState } from "react";
import type { ReviewScene } from "./TurntableReviewData";
import styles from "./TurntableReviewStage.module.css";

export function ObjectPicker({ scene, selected, disabled, onSelect }: {
  scene: ReviewScene; selected: string; disabled: boolean; onSelect: (id: string) => void;
}) {
  const picker = useRef<HTMLDetailsElement>(null);
  const [query, setQuery] = useState("");
  const choices = [{ id: "scene", title: "整页截图", key: scene.preview.id }, ...scene.images];
  const current = choices.find((item) => item.id === selected) ?? choices[0];
  const matches = choices.filter((item) =>
    (item.title + " " + (item.key || item.id)).toLowerCase().includes(query.trim().toLowerCase()));
  function close() {
    if (picker.current) picker.current.open = false;
    setQuery("");
    picker.current?.querySelector("summary")?.focus();
  }
  return <div className={styles.objectPicker}>调整对象
    <details ref={picker} onToggle={(e) => {
      if (e.currentTarget.open) e.currentTarget.querySelector("input")?.focus();
      else setQuery("");
    }} onKeyDown={(e) => { if (e.key === "Escape") close(); }}>
      <summary aria-label={"调整对象 " + current.title}>{current.title}<code>{current.key || current.id}</code></summary>
      <input type="search" placeholder="搜索名称或字段 Key" aria-label="搜索调整对象" value={query}
        onChange={(e) => setQuery(e.target.value)} />
      <div>
        {matches.map(({ id, key, title }) => <button type="button" key={id} aria-pressed={id === selected}
          disabled={disabled} onClick={() => { onSelect(id); close(); }}>
          {title}<code>{key || id}</code>
        </button>)}
        {!matches.length && <p role="status">没有匹配的素材</p>}
      </div>
    </details>
  </div>;
}

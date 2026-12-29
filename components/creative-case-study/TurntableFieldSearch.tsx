import { TurntableFieldKey } from "./TurntableFieldKey";
import { TurntableAssetIcon } from "./TurntableAssetIcon";
import { useRef, useState } from "react";
import type { ReviewScene } from "./TurntableReviewData";
import styles from "./TurntableReviewStage.module.css";

export function TurntableFieldSearch({ scenes, disabled, onSelect }: {
  scenes: ReviewScene[];
  disabled: boolean;
  onSelect: (sceneId: string, imageId: string) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [visible, setVisible] = useState(false);
  const term = query.trim().toLowerCase();
  const results = term ? scenes.flatMap(scene =>
    [{ id: "scene", title: "整页合成", key: scene.preview.id }, ...scene.images]
      .filter(image => `${image.title} ${image.key || image.id}`.toLowerCase().includes(term))
      .map(image => ({ scene, image }))
  ) : [];

  function select(sceneId: string, imageId: string) {
    onSelect(sceneId, imageId);
    setQuery("");
    setVisible(false);
    input.current?.focus();
  }

  return <form className={styles.fieldSearch} role="search" aria-label="审核字段"
    onBlur={event => {
      if (!event.currentTarget.contains(event.relatedTarget)) setVisible(false);
    }}
    onKeyDown={event => {
      if (event.nativeEvent.isComposing) return;
      if (term && results.length && (event.key === "ArrowDown" || event.key === "ArrowUp")) {
        event.preventDefault();
        if (!visible) {
          setVisible(true);
          return;
        }
        const items = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>("button:enabled"));
        const index = items.findIndex(item => item === event.target);
        const next = event.key === "ArrowDown" ? index + 1 : index - 1;
        if (next < 0) input.current?.focus();
        else items[next]?.focus();
      }
      if (event.key === "Escape") {
        event.preventDefault();
        input.current?.focus();
        setVisible(false);
      }
    }}
    onSubmit={event => {
      event.preventDefault();
      if (visible && !disabled && results[0]) select(results[0].scene.id, results[0].image.id);
    }}>
    <TurntableAssetIcon name="search" />
    <input ref={input} type="search" placeholder="搜索素材名称或字段 Key" aria-label="搜索素材名称或字段 Key"
      autoComplete="off" value={query} disabled={disabled}
      onFocus={() => setVisible(true)} onClick={() => setVisible(true)}
      onChange={event => { setQuery(event.target.value); setVisible(true); }} />
    {visible && term && <div className={styles.fieldResults}>
      {results.map(({ scene, image }) => <button key={`${scene.id}:${image.id}`} type="button" disabled={disabled}
        onClick={() => select(scene.id, image.id)}>
        <strong>{image.title}</strong>
        <small>{scene.title} · <TurntableFieldKey value={image.key || image.id} /></small>
      </button>)}
      {!results.length && <p role="status">没有匹配的字段</p>}
    </div>}
  </form>;
}

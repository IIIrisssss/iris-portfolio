"use client";

import Link from "next/link";
import { useState } from "react";
import { promptConfigPath, promptGroups } from "./TurntablePromptData";
import type { PromptGroup } from "./TurntablePromptData";
import { usePromptOverrides, useTurntablePrompts } from "./useTurntablePrompts";
import studio from "./TurntableStudio.module.css";
import styles from "./TurntablePromptEditor.module.css";

export function TurntablePromptPreview({ groups, onClose }: { groups: PromptGroup[]; onClose: () => void }) {
  const result = useTurntablePrompts();
  const overrides = usePromptOverrides();
  const [key, setKey] = useState("");
  const available = result?.entries.filter((entry) => groups.includes(entry.group)) ?? [];
  const active = available.find((entry) => entry.key === key) ?? available[0];
  const current = active ? overrides[active.key] : undefined;
  const query = new URLSearchParams({ group: active?.group ?? groups[0] });
  if (active) query.set("key", active.key);

  return (
    <>
      <div className={styles.editorHeading}>
        <h2 id="turntable-prompt-preview-title">本步 Prompt</h2>
        <button type="button" className={studio.control} onClick={onClose}>关闭</button>
      </div>
      {active ? (
        <>
          <label htmlFor="turntable-prompt-entry">配置项</label>
          <select id="turntable-prompt-entry" value={active.key} onChange={(event) => setKey(event.target.value)}>
            {promptGroups.filter(({ id }) => groups.includes(id)).map(({ id, label }) => (
              <optgroup key={id} label={label}>
                {available.filter((entry) => entry.group === id).map((entry) => (
                  <option key={entry.key} value={entry.key}>{entry.label}</option>
                ))}
              </optgroup>
            ))}
          </select>
          <p className={styles.note}>{current === undefined ? active.source : "当前版本 · 本地修改"}</p>
          <pre tabIndex={0} aria-label="当前 Prompt 正文">{current ?? active.prompt}</pre>
        </>
      ) : <p role="status">{result ? "暂时无法读取当前步骤的配置。" : "正在读取 Prompt…"}</p>}
      <Link href={`${promptConfigPath}?${query}`}>编辑此配置 ↗</Link>
    </>
  );
}

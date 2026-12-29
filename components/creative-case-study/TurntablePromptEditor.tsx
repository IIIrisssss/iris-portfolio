"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { workbenchCase } from "./TurntableCases";
import { gameplayConfigPath, gameplays, promptGroups, workbenchPath } from "./TurntablePromptData";
import type { Gameplay, PromptGroup, TurntablePrompt } from "./TurntablePromptData";
import { savePromptOverride, usePromptOverrides, useTurntablePrompts } from "./useTurntablePrompts";
import styles from "./TurntablePromptEditor.module.css";
import studio from "./TurntableStudio.module.css";
import { useTurntableSchema, useWorkflowEdits } from "./useTurntableSchema";
import { WorkflowEditor } from "./TurntableWorkflowEditor";
import { countries } from "./TurntableSchema";
import type { Country, WorkflowItem } from "./TurntableSchema";
import { applyCountryOverrides, CountrySettings, useCountryOverrides } from "./TurntableCountrySettings";

type Props = {
  gameplay: Gameplay;
  initialGroup?: string;
  initialKey?: string;
  initialCountry?: string;
};

export function TurntablePromptEditor({ gameplay, initialGroup, initialKey, initialCountry }: Props) {
  const list = useRef<HTMLDivElement>(null);
  const isTurntable = gameplay === "turn_table";
  const groups: ReadonlyArray<{ id: PromptGroup; label: string }> = isTurntable ? promptGroups
    : [...promptGroups.filter(({ id }) => id !== "translation"), { id: "template", label: "Prompt 模板" }];
  const [country, setCountry] = useState<Country>(() =>
    (Object.keys(countries).find((code) => code === initialCountry) as Country | undefined) ?? "BR");
  const [group, setGroup] = useState<PromptGroup>(
    groups.find(({ id }) => id === initialGroup)?.id ?? "theme",
  );
  const [selectedKey, setSelectedKey] = useState(initialKey ?? "");
  const [search, setSearch] = useState("");
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [workflowDrafts, setWorkflowDrafts] = useState<Record<string, WorkflowItem>>({});
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const result = useTurntablePrompts(isTurntable);
  const saved = usePromptOverrides(gameplay);
  const schema = useTurntableSchema(gameplay);
  const workflows = useWorkflowEdits(gameplay);
  const countryOverrides = useCountryOverrides(gameplay);
  const sourceSchema = schema?.data;
  const workspaceSchema = sourceSchema && {
    ...applyCountryOverrides(sourceSchema, countryOverrides),
    templates: Object.fromEntries(Object.entries(sourceSchema.templates).map(([key, body]) => [key, saved[key] ?? body])),
  };
  const structured = schema?.data?.items ?? [];
  const legacy: TurntablePrompt[] = isTurntable ? result?.entries ?? []
    : Object.entries(sourceSchema?.templates ?? {}).map(([key, prompt]) => ({
      key, label: key, prompt, group: "template", source: "线上模板",
    }));
  const nameKey = (label: string) => label.toLowerCase().replace(/\s/g, "");
  const represented = new Set(structured.map(({ label }) => nameKey(label)));
  const structuredKeys = new Set(structured.flatMap(({ key, aliases }) => [key, ...aliases ?? []]));
  const entries = [...structured, ...legacy.filter(({ key, label, group }) =>
    !structuredKeys.has(key) && !(group === "extension" && represented.has(nameKey(label))))];

  const term = search.trim().toLowerCase();
  const inGroup = entries.filter((entry) => entry.group === group);
  const visible = inGroup.filter(({ key, label }) => `${label} ${key}`.toLowerCase().includes(term));
  const legacyTarget = legacy.find(({ key }) => key === selectedKey);
  const aliasTarget = structured.find(({ aliases }) => aliases?.includes(selectedKey));
  const selected = visible.find(({ key }) => key === (aliasTarget?.key ?? selectedKey)) ??
    (legacyTarget && visible.find(({ label }) => nameKey(label) === nameKey(legacyTarget.label))) ?? visible[0];
  const workflowItem = selected && structured.find(({ key }) => key === selected.key);
  const workflowDraft = workflowItem && (workflowDrafts[workflowItem.key] ?? workflows[workflowItem.key]?.item ?? workflowItem);
  const current = selected ? saved[selected.key] ?? selected.prompt : "";
  const value = selected ? drafts[selected.key] ?? current : "";
  const dirty = value !== current;

  useEffect(() => {
    const container = list.current;
    const button = container?.querySelector("button[aria-pressed='true']");
    if (!container || !button) return;
    const row = button.getBoundingClientRect();
    const viewport = container.getBoundingClientRect();
    if (row.top < viewport.top) container.scrollTop -= viewport.top - row.top;
    else if (row.bottom > viewport.bottom) container.scrollTop += row.bottom - viewport.bottom;
  }, [selected?.key]);

  function edit(entry: TurntablePrompt, text: string) {
    setDrafts((previous) => ({ ...previous, [entry.key]: text }));
    setStatus("");
    setError("");
  }

  function save(entry: TurntablePrompt) {
    if (!value.trim()) return;
    try {
      savePromptOverride(entry, value, gameplay);
      setDrafts((previous) => {
        const next = { ...previous };
        delete next[entry.key];
        return next;
      });
      setStatus(value === entry.prompt ? "已恢复并保存参考版本" : "已保存到本地");
      setError("");
    } catch {
      setError("保存失败，请检查当前浏览器是否允许本地存储。");
    }
  }

  return (
    <main className={`${styles.page} ${studio.theme}`} lang="zh-CN">
      <header className={styles.header}>
        <div className={styles.titleRow}>
          <h1>玩法换肤配置</h1>
          <div className={styles.links}>
            <Link href={workbenchPath+"/cases"+(country==="KR" ? "" : "?case="+workbenchCase(country,gameplay,"").caseId)}>案例素材库</Link>
            <Link href={workbenchPath}>← 返回工作台</Link>
          </div>
        </div>
        <nav className={styles.gameplayStrip} aria-label="选择玩法">
          {(Object.entries(gameplays) as [Gameplay, string][]).map(([id, label]) => (
            <Link key={id} aria-current={gameplay === id ? "page" : undefined}
              href={gameplayConfigPath(id, { country, group })}>{label}</Link>
          ))}
        </nav>
      </header>
      <div className={styles.layout}>
        <section className={styles.catalog} aria-label="配置项列表">
          <label htmlFor="turntable-prompt-group">配置分类</label>
          <select id="turntable-prompt-group" value={group} onChange={(event) => {
            setGroup(event.target.value as PromptGroup);
            setSelectedKey("");
            setSearch("");
            setStatus("");
            setError("");
          }}>
            {groups.map(({ id, label }) => (
              <option key={id} value={id}>{label}{(result || schema?.data) ? ` · ${entries.filter((entry) => entry.group === id).length}` : ""}</option>
            ))}
          </select>
          <label htmlFor="turntable-prompt-search">查找配置项</label>
          <input id="turntable-prompt-search" type="search" placeholder="搜索名称或 Key" value={search}
            onChange={(event) => { setSearch(event.target.value); setStatus(""); setError(""); }} />
          <div className={styles.items} ref={list}>
            {visible.map((entry) => (
              <button key={entry.key} type="button" className={studio.control} aria-pressed={entry.key === selected?.key}
                onClick={() => { setSelectedKey(entry.key); setStatus(""); setError(""); }}>
                <strong>{entry.label}</strong>
                <span>
                  {workflowDrafts[entry.key] && JSON.stringify(workflowDrafts[entry.key]) !== JSON.stringify(workflows[entry.key]?.item ?? entry)
                    || drafts[entry.key] !== undefined && drafts[entry.key] !== (saved[entry.key] ?? entry.prompt)
                    ? "未保存" : workflows[entry.key] || saved[entry.key] !== undefined ? "本地修改" : entry.source}
                </span>
              </button>
            ))}
            {(result || schema?.data) && !visible.length && <p>没有匹配的配置项。</p>}
          </div>
          {!!sourceSchema?.retiredKeys?.length && (
            <p className={styles.note}>线上已停用 {sourceSchema.retiredKeys.length} 项</p>
          )}
        </section>
        <section className={styles.editor} aria-label="配置编辑">
          <div className={styles.editorContext}>
            <label className={styles.countryField}>
              <span>切换国家</span>
              <select value={country} disabled={!sourceSchema && !schema?.error} onChange={(event) => setCountry(event.target.value as Country)}>
                {Object.entries(countries).map(([code, label]) => (
                  <option key={code} value={code}>{label} · {code}</option>
                ))}
              </select>
            </label>
            {sourceSchema && <CountrySettings workflow={sourceSchema} overrides={countryOverrides} country={country} />}
          </div>
          {schema?.error && <p className={styles.error} role="alert">本地流程配置读取失败，请刷新页面重试。</p>}
          {workflowItem && workflowDraft && workspaceSchema ? (
            <WorkflowEditor key={`${workflowItem.key}:${country}`} item={workflowDraft} original={workflowItem} workflow={workspaceSchema} country={country}
              legacyKeys={[...workflowItem.aliases ?? [], ...legacy.filter(({ key, label }) => key === workflowItem.key ||
                nameKey(label) === nameKey(workflowItem.label)).map(({ key }) => key)]}
              onChange={(item) => setWorkflowDrafts((items) => ({ ...items, [item.key]: item }))} />
          ) : selected ? (
            <>
              <div className={styles.editorHeading}>
                <h2>{selected.label}</h2>
                <span>{selected.source}</span>
              </div>
              <form className={styles.form} onSubmit={(event) => {
                event.preventDefault();
                save(selected);
              }}>
                <label htmlFor="turntable-prompt-text">Prompt 正文</label>
                <textarea id="turntable-prompt-text" value={value} spellCheck={false}
                  onChange={(event) => edit(selected, event.target.value)} />
                <div className={styles.formFooter}>
                  <span>{value.length.toLocaleString("zh-CN")} 字符 · {dirty ? "未保存" : "已同步本地预览"}</span>
                  <div className={styles.actions}>
                    <button type="button" className={studio.control} disabled={value === selected.prompt}
                      onClick={() => edit(selected, selected.prompt)}>恢复参考版本</button>
                    <button type="submit" className={styles.primary} disabled={!dirty || !value.trim()}>保存到本地</button>
                  </div>
                </div>
              </form>

              {status && <p role="status" className={styles.success}>{status}</p>}
              {error && <p role="alert" className={styles.error}>{error}</p>}
            </>
          ) : (
            <p role={result?.error ? "alert" : "status"}>
              {result?.error ? "本地参考配置读取失败，请刷新页面重试。"
                : result || schema?.data ? "请选择一项 Prompt 编辑。" : schema?.error ? "配置未加载。" : "正在读取本地参考配置…"}
            </p>
          )}
        </section>
      </div>
    </main>
  );
}

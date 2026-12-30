"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { ReviewScene } from "./TurntableReviewData";
import { SceneLayers } from "./TurntableSceneLayers";
import { TurntableAssetIcon, TurntableGuideHand } from "./TurntableAssetIcon";
import studio from "./TurntableStudio.module.css";
import styles from "./TurntableTranslationStage.module.css";

type Field = { label: string; key: string; required: boolean; source: string };
type Task = { preview?: string; id: number; title: string; group: string; count: number; fields: Field[] };
type Catalog = { target?: Record<string, string>; tasks: Task[]; screenshots: number[] };
type Position = { x: number; y: number };
export type TranslationDraft = {
  name: string;
  space: string;
  sourceLanguage: string;
  targetLanguage: string;
  editSource: boolean;
  source: Record<string, string>;
  target: Record<string, string>;
  positions: Record<string, Position>;
};

const initialDraft: TranslationDraft = {
  name: "巴西万圣节 · 多语言文案",
  space: "",
  sourceLanguage: "en",
  targetLanguage: "pt-BR",
  editSource: false,
  source: {},
  target: {},
  positions: {},
};

const languages = [
  ["en", "英语 · en"], ["pt-BR", "巴西葡语 · pt-BR"], ["ja-JP", "日语 · ja-JP"],
  ["ko-KR", "韩语 · ko-KR"], ["zh-CN", "简体中文 · zh-CN"],
];



// Embedded BR screenshots are used only for matching scenes from the local review stage.
const brPreviews: Record<number, string> = {
  13: "cold1", 14: "cold2", 15: "cold3", 17: "coldend", 30: "success",
  32: "failure", 44: "qr", 47: "link", 50: "firstshare", 51: "progressshare",
  53: "og", 55: "reflow", 57: "main", 58: "main",
};

export type Translations = Record<string, string[]>;

export function useTurntableTranslation(enabled: boolean, caseId: string, project: string) {

  const [loaded, setCatalog] = useState<{ caseId: string; data?: Catalog; error?: boolean }>();
  const catalog = loaded?.caseId === caseId ? loaded.data : undefined;
  const error = loaded?.caseId === caseId && !!loaded.error;
  const [changes, update] = useState<TranslationDraft>();
  const draft = useMemo(() => changes ?? (catalog?.target
    ? { ...initialDraft, name: project + " · 多语言文案", targetLanguage: caseId.startsWith("us-") ? "en" : caseId.startsWith("br") ? "pt-BR" : "ja-JP", target: catalog.target }
    : initialDraft), [changes, catalog, project, caseId]);

  useEffect(() => {
    if (!enabled || catalog) return;
    const controller = new AbortController();
    fetch(`/api/turntable-translation?case=${caseId}`, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error();
        return response.json();
      })
      .then((data: Catalog) => {
        if (controller.signal.aborted) return;
        setCatalog({caseId, data});
      })
      .catch(() => { if (!controller.signal.aborted) setCatalog({caseId, error:true}); });

    return () => controller.abort();
  }, [enabled, catalog, caseId]);

  return { catalog, error, draft, changes, update, caseId };
}

// A scene may omit fields or merge identical lines. Retain the original row identity for handoff.
export function getTranslationFields({ catalog, draft }: ReturnType<typeof useTurntableTranslation>, includeKeys = true) {
  const byRow = new Map<string, { source: Record<string, string>; target: Record<string, string> }>();
  for (const side of ["source", "target"] as const) {
    for (const [key, value] of Object.entries(draft[side])) {
      const [locale, task, row] = key.split("/");
      const index = task + "/" + row;
      const entry = byRow.get(index) ?? { source: {}, target: {} };
      entry[side][locale] = value;
      byRow.set(index, entry);
    }
  }
  const marked = new Set(Object.keys(draft.positions).map(key => key.split("/", 2).join("/")));
  const fields = catalog?.tasks.flatMap(task => task.fields.flatMap(({ key, label, source }, row) => {
    const index = task.id + "/" + row;
    const entry = byRow.get(index);
    if (!entry && !marked.has(index)) return [];
    const changed = Object.values(entry?.source ?? {}).some(value => value !== source)
      || Object.entries(entry?.target ?? {}).some(([locale, value]) =>
        value !== (catalog.target?.[locale + "/" + index] ?? ""));
    return [{ index, group: task.group, task: task.title, ...(includeKeys ? { key } : {}), label, changed, ...entry }];
  }));
  return {
    sourceLanguage: draft.sourceLanguage, targetLanguage: draft.targetLanguage,
    fields: fields ?? Array.from(byRow, ([index, values]) => ({ index, changed: true, ...values })),
    positions: draft.positions,
  };
}

export function getPreviewTranslations({ catalog, draft, caseId }: ReturnType<typeof useTurntableTranslation>, language = "pt-BR"): Translations {
  const translations: Translations = {};
  for (const { id, fields, preview } of catalog?.tasks ?? []) {
    const scene = caseId==="br" ? brPreviews[id] : undefined;
    if (!scene && !preview) continue;
    const texts = fields.map((_, row) => draft.target[`${language}/${id}/${row}`]?.trim()).filter(Boolean);
    if (texts.length === 0) continue;
    const key = preview ?? `review-page-${scene}`;
    translations[key] = [...new Set([...(translations[key] ?? []), ...texts])];
  }
  return translations;
}

export function missingVariables({ catalog, draft }: ReturnType<typeof useTurntableTranslation>, index: string) {
  const key = draft.targetLanguage + "/" + index;
  const value = draft.target[key];
  if (value === undefined || value === catalog?.target?.[key]) return [];
  const [task, row] = index.split("/").map(Number);
  const original = catalog?.target?.[key] || draft.source[draft.sourceLanguage + "/" + index]
    || catalog?.tasks.find(item => item.id === task)?.fields[row]?.source || "";
  return [...new Set(original.match(/\{[a-zA-Z_]\w*\}/g))].filter(token => !value.includes(token));
}

export function VariableWarning({ model, index }: {
  model: ReturnType<typeof useTurntableTranslation>; index: string;
}) {
  const missing = missingVariables(model, index);
  return missing.length ? <small role="status" className={styles.warning}>
    译文缺少变量 {missing.join("、")}，请核对后再交付。
  </small> : null;
}

export function TranslationStage({ model, onNext, scenes }: {
  scenes?: ReviewScene[];
  model: ReturnType<typeof useTurntableTranslation>;
  onNext: () => void;
}) {
  const { catalog, error, draft, update } = model;
  const [active, setActive] = useState<number | null>(0);
  const [fieldIndex, setFieldIndex] = useState(0);
  const [filter, setFilter] = useState("");
  const [marking, setMarking] = useState(false);
  const [feedback, setFeedback] = useState("");
  const editor = useRef<HTMLElement>(null);
  const previewPane = useRef<HTMLElement>(null);

  function selectTask(id: number | null) {
    setActive(id);
    const match = tasks.find(item=>item.id===id)?.fields.findIndex(field=>[field.key,field.label].some(value=>value.toLowerCase().includes(query))) ?? -1;
    setFieldIndex(Math.max(0,match));
    setMarking(false);
    setFeedback("");
    editor.current?.scrollTo(0, 0);
    previewPane.current?.scrollTo(0,0);
    if(match>0) requestAnimationFrame(()=>editor.current?.querySelector('[data-active="true"]')?.scrollIntoView({block:"nearest"}));
  }

  const tasks = catalog?.tasks ?? [];
  const task = tasks.find(({ id }) => id === active);
  const query = filter.toLowerCase().trim();
  const visible = tasks.filter(({ title, group, fields }) =>
    [title, group, ...fields.flatMap(({ key, label }) => [key, label])]
      .some((value) => value.toLowerCase().includes(query)));
  const groups = Map.groupBy(visible, ({ group }) => group);
  const targetKey = (id: number, index: number) => `${draft.targetLanguage}/${id}/${index}`;
  const sourceKey = (id: number, index: number) => `${draft.sourceLanguage}/${id}/${index}`;
  const selectedField = task?.fields[fieldIndex];
  const jpImage = task && catalog?.screenshots.includes(task.id) ? `translation-page-${task.id}.webp` : "";
  const brImage = model.caseId==="br" && task && brPreviews[task.id] ? `review-page-${brPreviews[task.id]}.webp` : "";
  function locationFor(row: number) {
    const index = active + "/" + row;
    const exact = scenes?.find(scene => scene.regions?.some(region => region.index === index));
    const scene = scenes?.find(scene => scene.preview.id === task?.preview);
    const binding = scene ?? exact;
    const preview = binding ? binding.preview.id + ".webp" : task?.preview ? task.preview + ".webp" : brImage || jpImage;
    const positionId = index + "/" + preview;
    return { binding, exact: exact === binding ? exact : undefined, preview, positionId, position: draft.positions[positionId] };
  }
  const { binding, exact, preview, positionId, position } = locationFor(fieldIndex);
  const region = exact?.regions?.find(r => r.index === active + "/" + fieldIndex);
  const taskIndex = task ? visible.indexOf(task) : -1;

  function editTarget(id: number, index: number, value: string) {
    const target = { ...draft.target, [targetKey(id, index)]: value };
    update({ ...draft, target });
  }

  return (
    <section className={styles.shell} aria-label="多语言翻译工作区">
      <div className={studio.stageGrid}>
        <aside className={styles.list} data-stage-pane="list" aria-label="页面文案任务">
          <header><h3>任务列表</h3><span>{tasks.length} 个场景</span></header>
          <button type="button" className={styles.task} aria-current={active === null} onClick={() => selectTask(null)}>翻译任务设置</button>
          <input type="search" aria-label="搜索任务、字段或 Starling Key" placeholder="搜索场景、字段或 Key"
            value={filter} onChange={(event) => setFilter(event.target.value)} />
          {Array.from(groups, ([group, items]) => (
            <section key={group} className={styles.group}>
              <h4>{group}</h4>
              {items.map(({ id, title, count, fields }) => {
                const completed = fields.filter((_, index) => draft.target[targetKey(id, index)]?.trim()).length;
                return <button type="button" className={styles.task} key={id} aria-current={id === active} onClick={() => selectTask(id)}>
                  <span>{title}</span><small>{completed}/{count}</small>
                </button>;
              })}
            </section>
          ))}
          {catalog && visible.length === 0 && <p>没有匹配的任务。</p>}
        </aside>

        <section className={styles.editor} data-stage-pane="main" ref={editor} aria-label="文案配置">
          {!catalog ? <p role="status">{error ? "本地文案目录读取失败，请刷新重试。" : "正在载入文案任务…"}</p> : task ? (
            <>
              <header className={styles.editorHeader}>
                <div><span>{task.group}</span><h3>{task.title}</h3></div>
                <span>{draft.sourceLanguage} → {draft.targetLanguage}</span>
              </header>
              <div className={styles.rows}>
                {task.fields.map(({ label, key, required, source }, index) => {
                  const location = locationFor(index);
                  return (
                    <section className={styles.field} key={index} data-active={index === fieldIndex}>
                      <div className={styles.fieldTop}>
                        <h4>{label}{required && <small aria-label="必填"> *</small>}</h4>
                        <button type="button" className={studio.toolIcon} disabled={!location.preview} aria-pressed={index === fieldIndex}
                          title={!location.preview ? "暂无预览" : location.position ? "查看位置" : "标记位置"}
                          aria-label={!location.preview ? "暂无预览" : location.position ? "查看位置" : "标记位置"} onClick={() => {
                          setFieldIndex(index);
                          const marked = location.position;
                          setMarking(!marked);
                          setFeedback(marked ? "已定位到预览中的第 "+(index+1)+" 个标记" : "点击场景预览中的对应位置进行标记");
                          previewPane.current?.scrollTo(0,0);
                          previewPane.current?.scrollIntoView({block:"nearest"});
                        }}><TurntableAssetIcon name="locate" /></button>
                      </div>
                      <div className={styles.key}>
                        <span>Starling Key</span><code>{key || "未配置"}</code>
                        {key && <button type="button" className={studio.toolIcon} title="复制 Starling Key" aria-label={`复制 Starling Key ${key}`} onClick={async () => {
                          try {
                            await navigator.clipboard.writeText(key);
                            setFeedback("已复制 Starling Key");
                          } catch {
                            setFeedback("请选中 Key 手动复制");
                          }
                        }}><TurntableAssetIcon name="copy" /></button>}
                      </div>
                      {draft.editSource && <label>Source · {draft.sourceLanguage}
                        <textarea rows={2} lang={draft.sourceLanguage} value={draft.source[sourceKey(task.id, index)] ?? source}
                          disabled={!key} onFocus={() => { setFieldIndex(index); setMarking(false); setFeedback(""); }}
                          onChange={(event) => update({ ...draft, source: { ...draft.source, [sourceKey(task.id, index)]: event.target.value } })} />
                      </label>}
                      <label>Copy · {draft.targetLanguage}
                        <textarea rows={2} lang={draft.targetLanguage} aria-label={`${label} Copy`}
                          placeholder={key ? "输入译文，保留原有占位符" : "素材包未配置 Starling Key"}
                          aria-required={required && !!key} disabled={!key}
                          value={draft.target[targetKey(task.id, index)] ?? ""}
                          onFocus={() => { setFieldIndex(index); setMarking(false); setFeedback(""); }}
                          onChange={(event) => editTarget(task.id, index, event.target.value)} />
                      </label>
                      <VariableWarning model={model} index={task.id + "/" + index} />
                      {!draft.editSource && source && <p>Source · {draft.source[sourceKey(task.id, index)] ?? source}</p>}
                    </section>
                  );
                })}
              </div>
            </>
          ) : (
            <>
              <header className={styles.editorHeader}><h3>翻译任务设置</h3><span>PO 工作区</span></header>
              <div className={styles.settings}>
                <label>翻译任务名称<input value={draft.name} onChange={(event) => update({ ...draft, name: event.target.value })} /></label>
                <label>Starling 同步空间<input value={draft.space} placeholder="输入空间名称" onChange={(event) => update({ ...draft, space: event.target.value })} /></label>
                <label>Source 语言<select value={draft.sourceLanguage} onChange={(event) => update({ ...draft, sourceLanguage: event.target.value })}>
                  {languages.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </select></label>
                <label>目标翻译语言<select value={draft.targetLanguage} onChange={(event) => update({ ...draft, targetLanguage: event.target.value })}>
                  {languages.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </select></label>
                <label className={styles.checkbox}><input type="checkbox" checked={draft.editSource}
                  onChange={(event) => update({ ...draft, editSource: event.target.checked })} />同时编辑 Source 文案</label>
              </div>
            </>
          )}
        </section>

        <aside ref={previewPane} className={styles.preview} data-stage-pane="inspector" aria-label="文案场景预览">
          <header><h3>场景预览</h3>{preview && <span>{model.caseId.startsWith("us-") ? "美国圣诞节" : model.caseId==="br-scan" ? "巴西扫码 · 万圣节" : (brImage || binding) && model.caseId==="br" ? "巴西万圣节" : model.caseId==="br" ? "日本站位置参考" : "日本站参考"}</span>}</header>
          {task && <p className={styles.previewTitle}>{task.title} · {binding ? "实时预览" : preview ? "静态参考" : "仅文案"}</p>}
          {task && selectedField?.key && !region && <div className={styles.unbound}>
            <small>此字段未关联画面，译文会随素材包导出。</small>
            <p lang={draft.targetLanguage}>{draft.target[targetKey(task.id, fieldIndex)] || "待填写译文"}</p>
          </div>}
          {preview ? (
            <div className={styles.screenshot}>
              <button type="button" disabled={!marking} aria-label="在截图上标记当前位置"
                onClick={(event) => {
                  if (!selectedField) return;
                  const rect = event.currentTarget.getBoundingClientRect();
                  const point = event.detail === 0 ? (position ?? { x: .5, y: .5 }) :
                    { x: (event.clientX - rect.left) / rect.width, y: (event.clientY - rect.top) / rect.height };
                  update({ ...draft, positions: { ...draft.positions, [positionId]: point } });
                  setMarking(false);
                  setFeedback("位置已标记 · 本轮保留");
                }}>
                {binding ? <div className={styles.liveTranslation} key={binding.id}><SceneLayers scene={binding} highlight={marking?undefined:region?.field}/></div> :
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={`/api/turntable-preview/${preview}`} alt={`${task?.title}场景截图`} />}
                {position && <span className={styles.pin} style={{ left: `${position.x * 100}%`, top: `${position.y * 100}%` }}>{fieldIndex + 1}</span>}
              </button>
            </div>
          ) : <p className={styles.empty}>{task ? "暂无场景截图。" : "选择任务查看截图。"}</p>}
          {selectedField && <div className={styles.location}>
            <strong>{fieldIndex + 1}. {selectedField.label}</strong>
            {preview && !position && !marking && <small>{binding ? "实时预览 · 位置为估算" : "位置未标记。"}</small>}
            {preview && <button type="button" className={studio.control} aria-pressed={marking} onClick={() => {setMarking(!marking); setFeedback("");}}>
              {marking ? "点击预览标记 · 取消" : position ? "调整标记" : "标记文案位置"}
            </button>}
          </div>}
        </aside>
      </div>
      <footer className={studio.stageFooter}>
        <div>
          <button type="button" className={studio.toolIcon} title="上一场景" aria-label="上一场景" disabled={taskIndex <= 0} onClick={() => selectTask(visible[taskIndex - 1].id)}><TurntableAssetIcon name="back" /></button>
          <button type="button" className={studio.toolIcon} title="下一场景" aria-label="下一场景" disabled={taskIndex >= visible.length - 1} onClick={() => selectTask(visible[taskIndex + 1].id)}><TurntableAssetIcon name="forward" /></button>
        </div>
        <span role="status">{feedback || "仅本轮保留，刷新后恢复原案例"}</span>
        <button type="button" className={styles.primary} onClick={onNext}>暂存并进入设计审核<TurntableGuideHand /></button>
      </footer>
    </section>
  );
}

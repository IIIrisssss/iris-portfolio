"use client";

import { useEffect, useRef, useState } from "react";
import { TurntableGuideHand } from "./TurntableAssetIcon";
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

  const [catalog, setCatalog] = useState<Catalog>();
  const [error, setError] = useState(false);
  const [changes, update] = useState<TranslationDraft>();
  const draft = changes ?? (catalog?.target
    ? { ...initialDraft, name: project + " · 多语言文案", targetLanguage: "ja-JP", target: catalog.target }
    : initialDraft);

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
        setCatalog(data);
      })
      .catch(() => { if (!controller.signal.aborted) setError(true); });

    return () => controller.abort();
  }, [enabled, catalog, caseId]);

  return { catalog, error, draft, changes, update, caseId };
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

export function TranslationStage({ model, onNext }: {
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
  const preview = task?.preview ? task.preview + ".webp" : brImage || jpImage;
  const positionId = `${active}/${fieldIndex}/${preview}`;
  const position = draft.positions[positionId];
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
                {task.fields.map(({ label, key, required, source }, index) => (
                  <section className={styles.field} key={index} data-active={index === fieldIndex}>
                    <div className={styles.fieldTop}>
                      <h4>{label}{required && <small aria-label="必填"> *</small>}</h4>
                      <button type="button" className={studio.control} disabled={!preview} aria-pressed={index === fieldIndex} onClick={() => {
                        setFieldIndex(index);
                        const marked = draft.positions[active+"/"+index+"/"+preview];
                        setMarking(!marked);
                        setFeedback(marked ? "已定位到截图中的第 "+(index+1)+" 个标记" : "在右侧截图中点击对应位置进行标记");
                        previewPane.current?.scrollTo(0,0);
                        previewPane.current?.scrollIntoView({block:"nearest"});
                      }}>{!preview ? "暂无截图" : draft.positions[active+"/"+index+"/"+preview] ? "查看位置" : "标记位置"}</button>
                    </div>
                    <div className={styles.key}>
                      <span>Starling Key</span><code>{key || "未配置"}</code>
                      {key && <button type="button" className={studio.control} aria-label={`复制 Starling Key ${key}`} onClick={async () => {
                        try {
                          await navigator.clipboard.writeText(key);
                          setFeedback("已复制 Starling Key");
                        } catch {
                          setFeedback("请选中 Key 手动复制");
                        }
                      }}>复制</button>}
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
                    {!draft.editSource && source && <p>Source · {source}</p>}
                  </section>
                ))}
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

        <aside ref={previewPane} className={styles.preview} data-stage-pane="inspector" aria-label="文案场景截图">
          <header><h3>场景截图</h3>{preview && <span>{brImage && !task?.preview ? "巴西万圣节" : model.caseId==="br" ? "日本站位置参考" : "日本站参考"}</span>}</header>
          {task && <p className={styles.previewTitle}>{task.title}</p>}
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
                {/* Local screenshots are kept out of the public asset pipeline. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/api/turntable-preview/${preview}`} alt={`${task?.title}场景截图`} />
                {position && <span className={styles.pin} style={{ left: `${position.x * 100}%`, top: `${position.y * 100}%` }}>{fieldIndex + 1}</span>}
              </button>
            </div>
          ) : <p className={styles.empty}>{task ? "这个场景暂缺可核对的截图。" : "从左侧选择一个文案任务以查看对应截图。"}</p>}
          {selectedField && <div className={styles.location}>
            <strong>{fieldIndex + 1}. {selectedField.label}</strong>
            {preview && !position && !marking && <small>这条文案还没有位置标记。</small>}
            {preview && <button type="button" className={studio.control} aria-pressed={marking} onClick={() => {setMarking(!marking); setFeedback("");}}>
              {marking ? "点击截图标记 · 取消" : position ? "调整标记" : "标记文案位置"}
            </button>}
          </div>}
        </aside>
      </div>
      <footer className={studio.stageFooter}>
        <div>
          <button type="button" className={studio.control} disabled={taskIndex <= 0} onClick={() => selectTask(visible[taskIndex - 1].id)}>上一场景</button>
          <button type="button" className={studio.control} disabled={taskIndex >= visible.length - 1} onClick={() => selectTask(visible[taskIndex + 1].id)}>下一场景</button>
        </div>
        <span role="status">{feedback || "仅本轮保留，刷新后恢复原案例"}</span>
        <button type="button" className={styles.primary} onClick={onNext}>暂存并进入设计审核<TurntableGuideHand /></button>
      </footer>
    </section>
  );
}

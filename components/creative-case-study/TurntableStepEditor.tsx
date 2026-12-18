"use client";

import Link from "next/link";
import { useState } from "react";
import type { ChangeEvent, ReactNode } from "react";
import {
  countries, describeSource, effectivePrompt, inputOrder, newStep, normalizedSlotKey, sourceName, sourceTypes,
} from "./TurntableSchema";
import type { Country, FixedRegion, Input, Source, Step, Workflow, WorkflowItem } from "./TurntableSchema";
import { gameplayConfigPath } from "./TurntablePromptData";
import { isVisualUpload, previewUrl, resolveSource, visualTrials } from "./TurntableTrials";
import studio from "./TurntableStudio.module.css";
import styles from "./TurntableWorkflow.module.css";

type Props = {
  item: WorkflowItem;
  original: WorkflowItem;
  workflow: Workflow;
  country: Country;
  visual: string;
  demo?: boolean;
  onChange: (item: WorkflowItem) => void;
};

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className={styles.field}><span>{label}</span>{children}</label>;
}

export function SelectField({ label, value, options, onChange }: {
  label: string; value: string; options: [string, string][]; onChange: (value: string) => void;
}) {
  const listed = options.some(([key]) => key === value);
  return (
    <Field label={label}>
      <select value={value} onChange={(event) => onChange(event.target.value)}>
        {!listed && <option value={value}>{value || "未设置"}</option>}
        {options.map(([key, name]) => <option key={key} value={key}>{name}</option>)}
      </select>
    </Field>
  );
}

export function TrialVisual({ value, onChange, optional = false }: { value: string; onChange: (value: string) => void; optional?: boolean }) {
  return <SelectField label="试用任务" value={value} onChange={onChange}
    options={[...(optional ? [["", "请选择试用任务"] as [string, string]] : []), ...visualTrials.map(([key, label]): [string, string] => [key, label])]} />;
}

export function SourceFields({ value, onChange, item, workflow, country, preceding = [], color = false }: {
  value: Source; onChange: (source: Source) => void; item: WorkflowItem; workflow: Workflow; country: Country;
  preceding?: Step[]; color?: boolean;
}) {
  const options = Object.entries(sourceTypes).filter(([key]) =>
    (key !== "step_result" || preceding.length || value.type === key) && (!color || ["slot", "main_visual", "reference_image"].includes(key)));
  const type = value.type === "step_result" && !preceding.length ? "step_result" : value.type;
  return (
    <div className={styles.sourceFields}>
      <SelectField label="改来源" value={type} options={options}
        onChange={(type) => onChange({
          type,
          ...(type === "reference_image" ? { reference_role: "original" } : {}),
          ...(type === "region_preset" ? { reference_role: "coin_anchor", dimension: "coin_dimension" } : {}),
          ...(type === "step_result" ? { step_id: preceding.at(-1)?.id } : {}),
        })} />
      {type === "slot" && <SelectField label="引用槽位" value={value.target_key ?? ""}
        options={[["", "选择上游槽位"], ...workflow.items.filter(({ key, kind }) => key !== item.key && kind === "image")
          .map(({ slotKey, label }): [string, string] => [slotKey, `${label} · ${slotKey}`])]}
        onChange={(target_key) => onChange({ ...value, target_key })} />}
      {type === "step_result" && <SelectField label="引用前序步骤" value={value.step_id ?? ""}
        options={[["", "选择步骤"], ...preceding.map(({ id }, i): [string, string] => [id, `第 ${i + 1} 步`])]}
        onChange={(step_id) => onChange({ ...value, step_id })} />}
      {type === "region_preset" && <SelectField label="国家参考" value={sourceName(value) === "激励物参考" ? "coin" : "ip"}
        options={[["coin", "激励物参考"], ["ip", "国家 IP 参考"]]} onChange={(role) =>
          onChange({ ...value, reference_role: `${role}_anchor`, dimension: `${role}_dimension` })} />}
      {type === "reference_image" && <SelectField label="参考图角色" value={value.reference_role ?? "original"}
        options={[["original", "本国原图"], ...Object.keys(item.references).filter((name) => name !== "original").map((name): [string, string] => [name, name])]}
        onChange={(reference_role) => onChange({ ...value, reference_role })} />}
      {type === "slot" && value.target_key && (() => {
        const target = workflow.items.find(({ slotKey }) => normalizedSlotKey(slotKey) === normalizedSlotKey(value.target_key));
        return target && <Link href={gameplayConfigPath(workflow.gameplay, { group: target.group, key: target.key, country })}>打开引用项 ↗</Link>;
      })()}
    </div>
  );
}

export function readUpload(event: ChangeEvent<HTMLInputElement>, onRead: (url: string) => void, onError: (message: string) => void) {
  const file = event.target.files?.[0];
  if (!file) return;
  if (!["image/png", "image/jpeg", "image/webp"].includes(file.type) || file.size > 2 * 1024 * 1024) {
    onError("请选择 2 MB 以内的 PNG、JPEG 或 WebP 图片。");
    return;
  }
  const reader = new FileReader();
  reader.onload = () => { if (typeof reader.result === "string") onRead(reader.result); };
  reader.onerror = () => onError("无法读取这张图片。");
  reader.readAsDataURL(file);
}

function ReferencePicture({ url, label, placeholder = "输入待就绪" }: { url?: string; label: string; placeholder?: string }) {
  // The schema can reference images outside the configured Next Image host list.
  return url ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img className={styles.reference} src={url} alt={label} loading="lazy" />
  ) : <div className={styles.missing}>{placeholder}</div>;
}

function FixedRegions({ step, image, onChange }: { step: Step; image?: string; onChange: (step: Step) => void }) {
  function update(index: number, region: FixedRegion) {
    onChange({ ...step, regions: step.regions.map((value, i) => i === index ? region : value) });
  }
  return (
    <details className={styles.advanced}>
      <summary>编辑固定区域{step.regions.length ? ` · ${step.regions.length} 个` : ""}</summary>
      <div className={styles.regionPreview}>
        <ReferencePicture url={image} label="固定区域参考图" />
        {step.regions.map((region) => (
          <span key={region.id} title={region.name} style={{
            left: `${region.x * 100}%`, top: `${region.y * 100}%`, width: `${region.w * 100}%`, height: `${region.h * 100}%`,
            borderRadius: `${(region.radius ?? 0) * 100}%`,
          }} />
        ))}
      </div>
      {step.regions.map((region, i) => (
        <div className={styles.region} key={region.id}>
          <Field label={`区域 ${i + 1} 名称`}><input value={region.name} onChange={(e) => update(i, { ...region, name: e.target.value })} /></Field>
          <div className={styles.inline}>
            {([["x", "左"], ["y", "上"], ["w", "宽"], ["h", "高"]] as const).map(([key, label]) => (
              <Field key={key} label={label}>
                <input type="number" min={0} max={100} step={0.1} value={Math.round(region[key] * 1000) / 10}
                  onChange={(e) => update(i, { ...region, [key]: Math.min(100, Math.max(0, Number(e.target.value))) / 100 })} />
              </Field>
            ))}
          </div>
          <SelectField label="区域处理" value={region.fill ?? "preserve"}
            options={[["preserve", "保留原图"], ["recolor", "换色"], ["clear", "留空"]]}
            onChange={(fill) => update(i, { ...region, fill })} />
          <button type="button" className={studio.control} onClick={() => onChange({ ...step, regions: step.regions.filter((_, j) => j !== i) })}>移除区域</button>
        </div>
      ))}
      <button type="button" className={studio.control} onClick={() => onChange({
        ...step, regions: [...step.regions, { id: crypto.randomUUID(), name: "固定区域", x: 0.25, y: 0.25, w: 0.5, h: 0.5 }],
      })}>＋ 添加区域</button>
    </details>
  );
}

function Composition({ step, onChange }: { step: Step; onChange: (step: Step) => void }) {
  const [invalid, setInvalid] = useState(false);
  return (
    <div className={styles.region}>
      <Field label="二次编辑配置 · JSON">
        <textarea rows={5} defaultValue={JSON.stringify(step.composition ?? { layers: [] }, null, 2)}
          onChange={(e) => {
            try {
              const value = JSON.parse(e.target.value);
              if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error();
              onChange({ ...step, composition: value });
              setInvalid(false);
            } catch { setInvalid(true); }
          }} />
      </Field>
      {invalid && <p role="alert">请输入有效 JSON。当前保留最近一次有效配置。</p>}
    </div>
  );
}

export function StepEditor({ item, original, workflow, country, visual, demo, onChange }: Props) {
  const [activeId, setActiveId] = useState(item.steps[0]?.id);
  const [locale, setLocale] = useState<Country | "common">(() => item.steps[0]?.countryPrompts[country] === undefined ? "common" : country);
  const [dragged, setDragged] = useState<number>();
  const [message, setMessage] = useState("");
  const step = item.steps.find(({ id }) => id === activeId) ?? item.steps[0];
  if (!step) return null;
  const index = item.steps.indexOf(step);
  const preceding = item.steps.slice(0, index);
  const image = item.kind !== "motion" && item.kind !== "theme";
  const own = locale === "common" ? undefined : step.countryPrompts[locale];
  const model = locale === "common" ? step.model : step.countryModels?.[locale] ?? step.model;
  const checked = step.inputs.length === 0 || inputOrder(step.inputs) === step.checkedOrder;
  const originalImage = resolveSource({ type: item.group === "visual" ? "gameplay_home" : "reference_image" },
    item, workflow, country, visual);
  const previewReference = originalImage ?? resolveSource(step.inputs[0]?.source ?? { type: "main_visual" }, item, workflow, country, visual);

  function setStep(next: Step) {
    onChange({ ...item, steps: item.steps.map((value) => value.id === step.id ? next : value) });
  }
  function updateInput(i: number, input: Input) {
    setStep({ ...step, inputs: step.inputs.map((old, j) => j === i ? input : old) });
  }
  function moveInput(from: number, to: number) {
    if (from === to || to < 0 || to >= step.inputs.length) return;
    const inputs = step.inputs.slice();
    const [moved] = inputs.splice(from, 1);
    inputs.splice(to, 0, moved);
    setStep({ ...step, inputs });
  }

  return (
    <div className={styles.flow}>
      <div className={styles.flowHeader}>
        <h3>{item.kind === "motion" ? "动效规则" : "自动生成流程"}</h3>
        <div className={styles.buttonRow} role="group" aria-label="生成步骤">
          {item.steps.map(({ id }, i) => (
            <button key={id} type="button" className={studio.control} aria-pressed={id === step.id} onClick={() => setActiveId(id)}>
              第 {i + 1} 步{i === item.steps.length - 1 ? " · 最终输出" : ""}
            </button>
          ))}
          {image && <button type="button" className={studio.control} onClick={() => {
            const id = crypto.randomUUID();
            const next = newStep(id);
            next.inputs = [{ id: crypto.randomUUID(), name: "", usage: "generation_input",
              source: { type: "step_result", step_id: item.steps.at(-1)?.id } }];
            onChange({ ...item, steps: [...item.steps, next] });
            setActiveId(id);
          }}>＋ 添加步骤</button>}
          {item.steps.length > 1 && <button type="button" className={studio.control} onClick={() => {
            const remaining = item.steps.filter(({ id }) => id !== step.id);
            onChange({ ...item, steps: remaining });
            setActiveId(remaining[Math.max(0, index - 1)].id);
          }}>删除本步</button>}
        </div>
      </div>

      <div className={styles.stepGrid}>
        {item.kind === "theme" ? <section className={styles.section} aria-label="主题方向输入">
          <h3>主题词</h3>
          <p className={styles.hint}>先根据用户输入的主题词给出方向。选定方向后，再选择激励物和是否使用主视觉参考图。</p>
        </section> : <section className={styles.section} aria-label="输入及来源">
          <h3>第 {index + 1} 步输入图片</h3>
          {image && <details className={styles.advanced}>
            <summary>替换当前国家原图</summary>
            <Field label={`${countries[country]}原图 URL`}>
              <input type="url" value={item.original[country] ?? ""} placeholder="沿用配置原图"
                onChange={(e) => onChange({ ...item, original: { ...item.original, [country]: e.target.value || undefined } })} />
            </Field>
            <Field label="上传国家原图"><input type="file" accept="image/png,image/jpeg,image/webp"
              onChange={(e) => readUpload(e, (url) => { onChange({ ...item, original: { ...item.original, [country]: url } }); setMessage(""); }, setMessage)} /></Field>
          </details>}
          {!step.inputs.length && <p className={styles.hint}>当前步骤没有显式图片输入。</p>}
          {step.inputs.length > 0 && <p className={styles.hint}>可拖动卡片，或用卡片上的方向键调整图序。</p>}
          <ol className={styles.inputList} aria-label="参考图顺序" data-visual={item.group === "visual"}>
            {step.inputs.map((input, i) => {
              const label = input.name || describeSource(input.source, workflow.items, item.steps);
              const upload = isVisualUpload(input.source, item);
              return <li key={input.id} className={styles.input} draggable onDragStart={(event) => {
                event.dataTransfer.effectAllowed = "move";
                event.dataTransfer.setData("text/plain", String(i));
                setDragged(i);
              }} onDragOver={(event) => event.preventDefault()} onDrop={(event) => {
                event.preventDefault();
                if (dragged !== undefined) moveInput(dragged, i);
                setDragged(undefined);
              }} onDragEnd={() => setDragged(undefined)}>
                <strong>图 {i + 1} · {label}</strong>
                <ReferencePicture url={resolveSource(input.source, item, workflow, country, visual, demo)}
                  label={label} placeholder={upload ? "待补齐" : undefined} />
                <Field label={`图 ${i + 1} 名称`}>
                  <input value={input.name} placeholder={sourceName(input.source)} onChange={(e) => updateInput(i, { ...input, name: e.target.value })} />
                </Field>
                <details>
                  <summary>改来源 / 上传替换</summary>
                  <SourceFields value={input.source} item={item} workflow={workflow} country={country} preceding={preceding}
                    onChange={(source) => updateInput(i, { ...input, source })} />
                  <Field label="上传替换">
                    <input type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) =>
                      readUpload(e, (url) => {
                        updateInput(i, { ...input, source: upload ? { ...input.source, url } : { type: "upload", url } });
                        setMessage("");
                      }, setMessage)} />
                  </Field>
                </details>
                <div className={styles.buttonRow}>
                  <button type="button" className={studio.control} aria-label={`向前移动图 ${i + 1}`} disabled={i === 0} onClick={() => moveInput(i, i - 1)}>←</button>
                  <button type="button" className={studio.control} aria-label={`向后移动图 ${i + 1}`} disabled={i === step.inputs.length - 1} onClick={() => moveInput(i, i + 1)}>→</button>
                  <button type="button" className={studio.control} aria-label={`移除图 ${i + 1}`}
                    onClick={() => setStep({ ...step, inputs: step.inputs.filter(({ id }) => id !== input.id) })}>移除</button>
                </div>
              </li>;
            })}
          </ol>
          <div className={styles.buttonRow}>
            <button type="button" className={studio.control} onClick={() => setStep({
              ...step, inputs: [...step.inputs, { id: crypto.randomUUID(), name: "", usage: "generation_input", source: { type: "reference_image", reference_role: "original" } }],
            })}>＋ 添加参考图</button>
            <button type="button" className={studio.control} onClick={() => setStep(original.steps.find(({ id }) => id === step.id) ?? newStep(step.id))}>恢复本步默认</button>
            <button type="button" className={studio.control} disabled={checked} onClick={() => setStep({ ...step, checkedOrder: inputOrder(step.inputs) })}>已核对图号与提示词</button>
          </div>
          {message && <p role="alert">{message}</p>}
          {!checked && <p className={styles.hint}>图序尚未核对。若图号改变，请同步检查提示词。</p>}
          {image && <div className={styles.comparison}>
            <div><h4>本国原图</h4><ReferencePicture url={originalImage} label="本国原图" /></div>
            <div><h4>历史输出</h4><ReferencePicture label="历史输出" url={
              country === "BR" && index === item.steps.length - 1 && item.result?.type === "image" ? previewUrl(item.result.file) : undefined
            } /></div>
          </div>}
        </section>}

        <section className={styles.section} aria-label="生成要求">
          <h3>第 {index + 1} 步生成要求</h3>
          <div className={styles.buttonRow} role="group" aria-label="Prompt 模式">
            <button type="button" className={studio.control} aria-pressed={step.mode === "auto"} onClick={() => setStep({ ...step, mode: "auto" })}>AI 自动写</button>
            <button type="button" className={studio.control} aria-pressed={step.mode === "custom"} onClick={() => setStep({ ...step, mode: "custom" })}>自己写</button>
          </div>
          {step.mode === "custom" ? (
            <>
              <div className={styles.buttonRow} role="group" aria-label="PE 适用国家">
                <button type="button" className={studio.control} aria-pressed={locale === "common"} onClick={() => setLocale("common")}>通用 PE</button>
                {(Object.entries(countries) as [Country, string][]).map(([code, label]) => (
                  <button type="button" className={studio.control} key={code} aria-pressed={locale === code} onClick={() => setLocale(code)}>
                    {label} · {step.countryPrompts[code] !== undefined ? "独立 PE" : "沿用通用"}
                  </button>
                ))}
              </div>
              <Field label="Prompt 正文">
                <textarea rows={9} spellCheck={false} disabled={locale !== "common" && own === undefined}
                  value={locale === "common" ? step.prompt : own ?? (step.prompt || workflow.templates[step.template] || "")}
                  onChange={(e) => setStep(locale === "common" ? { ...step, prompt: e.target.value }
                    : { ...step, countryPrompts: { ...step.countryPrompts, [locale]: e.target.value } })} />
              </Field>
              {locale !== "common" && (
                <button type="button" className={studio.control} onClick={() => {
                  const countryPrompts = { ...step.countryPrompts };
                  if (own === undefined) countryPrompts[locale] = step.prompt || workflow.templates[step.template] || "";
                  else delete countryPrompts[locale];
                  setStep({ ...step, countryPrompts });
                }}>{own === undefined ? "设为独立 PE" : "恢复通用 PE"}</button>
              )}
            </>
          ) : (
            <>
              <Field label={item.kind === "motion" ? "系统提示词" : "自动要求的参考描述"}>
                <textarea rows={6} value={step.automaticPrompt ?? ""}
                  onChange={(e) => setStep({ ...step, automaticPrompt: e.target.value })} />
              </Field>
              <Field label="补充要求"><textarea rows={4} value={step.supplement}
                onChange={(e) => setStep({ ...step, supplement: e.target.value })} /></Field>
            </>
          )}
          <p className={styles.hint}>试用使用 {country} · {step.mode === "auto" ? "自动模式" : step.countryPrompts[country] !== undefined ? "独立 PE" : "通用 PE"}</p>
          <SelectField label="备用模板" value={step.template}
            options={[["", "未绑定"], ...Object.keys(workflow.templates).map((key): [string, string] => [key, key])]}
            onChange={(template) => setStep({ ...step, template })} />
          {step.template && <details className={styles.advanced}><summary>查看模板正文</summary><pre>{workflow.templates[step.template]}</pre></details>}
          <details className={styles.advanced}>
            <summary>更多设置</summary>
            <SelectField label={item.kind === "motion" ? "视频模型" : "生图模型"} value={model}
              options={item.kind === "motion" ? [["", "跟随任务"], ["MiniMax-H3-Max", "MiniMax H3 Max"], ["MiniMax-H3-Fast", "MiniMax H3 Fast"], ["MiniMax-H3-Mini", "MiniMax H3 Mini"]]
                : [["", "跟随任务"], ["gpt-image-2.5-sunburst", "GPT Image 2.5 Sunburst"], ["gpt-image-2.5-flare", "GPT Image 2.5 Flare"]]}
              onChange={(value) => setStep(item.group === "visual" && locale !== "common"
                ? { ...step, countryModels: { ...step.countryModels, [locale]: value } } : { ...step, model: value })} />
            <Field label="首页上的位置"><textarea rows={2} value={step.position} onChange={(e) => setStep({ ...step, position: e.target.value })} /></Field>
            <SelectField label="生成方式" value={step.layout}
              options={item.kind === "motion" ? [["auto", "自动判断"], ["redo", "AI 重做"], ["keep", "沿用原动效"]]
                : [["auto", "自动判断"], ["redraw", "自由重绘"], ["locked", "按原图版式换皮"]]}
              onChange={(layout) => setStep({ ...step, layout })} />
            {image && (
              <>
                <SelectField label="外轮廓" value={step.contour}
                  options={[["auto", "自动判断"], ["native", "不裁切 · 透明底出图"], ["color_key", "纯色背景抠图"], ["opaque", "保留不透明底"]]}
                  onChange={(contour) => setStep({ ...step, contour })} />
                <div className={styles.inline}>
                  <Field label="输出宽 px"><input type="number" min={1} value={step.width ?? ""}
                    onChange={(e) => setStep({ ...step, width: Number(e.target.value) || undefined })} /></Field>
                  <Field label="输出高 px"><input type="number" min={1} value={step.height ?? ""}
                    onChange={(e) => setStep({ ...step, height: Number(e.target.value) || undefined })} /></Field>
                </div>
                <FixedRegions step={step} image={previewReference} onChange={setStep} />
                <button type="button" className={studio.control} aria-pressed={step.secondary} onClick={() => setStep({ ...step, secondary: !step.secondary })}>
                  {step.secondary ? "取消二次编辑" : "改成二次编辑"}
                </button>
                {step.secondary && <Composition key={step.id} step={step} onChange={setStep} />}
              </>
            )}
          </details>
          {image && <details className={styles.advanced}><summary>跟随其他槽位风格</summary>
            {(item.followStyles ?? []).map((target, i) => (
              <div key={i} className={styles.inline}>
                <SelectField label={`风格来源 ${i + 1}`} value={target}
                  options={[["", "选择槽位"], ...workflow.items.filter(({ kind, key }) => kind === "image" && key !== item.key)
                    .map(({ slotKey, label }): [string, string] => [slotKey, label])]}
                  onChange={(value) => onChange({ ...item, followStyles: (item.followStyles ?? []).map((key, j) => i === j ? value : key) })} />
                <button type="button" className={studio.control} onClick={() => onChange({ ...item, followStyles: item.followStyles?.filter((_, j) => i !== j) })}>移除</button>
              </div>
            ))}
            <button type="button" className={studio.control} onClick={() => onChange({ ...item, followStyles: [...item.followStyles ?? [], ""] })}>＋ 添加风格来源</button>
          </details>}
          {item.settings && Object.keys(item.settings).length > 0 && <details className={styles.advanced}><summary>其他配置</summary>
            {Object.entries(item.settings).map(([key, value]) => <Field label={key} key={key}>
              <input value={String(value)} onChange={(e) => onChange({ ...item, settings: { ...item.settings, [key]: e.target.value } })} />
            </Field>)}
          </details>}
          <details className={styles.advanced}>
            <summary>查看实际使用的 Prompt</summary>
            <pre>{effectivePrompt(step, country, workflow.templates) || "当前设置尚无可用 Prompt。"}</pre>
          </details>
        </section>
      </div>
    </div>
  );
}

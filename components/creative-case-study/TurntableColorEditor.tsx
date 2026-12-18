"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { countries, normalizedSlotKey } from "./TurntableSchema";
import type { ColorRule, Country, Workflow, WorkflowItem } from "./TurntableSchema";
import { candidateIssue, colorChannels, nearestColor, pixelSample, previewUrl, resolveSource } from "./TurntableTrials";
import { Field, readUpload, SelectField, SourceFields, TrialVisual } from "./TurntableStepEditor";
import { gameplayConfigPath } from "./TurntablePromptData";
import studio from "./TurntableStudio.module.css";
import styles from "./TurntableWorkflow.module.css";

const modes: [ColorRule["mode"], string, string][] = [
  ["sample", "AI 取色", "线上会依据指定图和要求取色"],
  ["palette", "AI 从候选色里选", "输出限定为候选色中的一项"],
  ["keep", "沿用原值", "使用目标国家的基准素材颜色"],
];

type Trial = { value: string; picked?: number; sampled?: string; note: string };

function toHex(channels: number[]) {
  return `#${channels.slice(0, 3).map((n) => n.toString(16).padStart(2, "0")).join("").toUpperCase()}`;
}

export function ColorEditor({ item, rule, workflow, country, visual, setVisual, onChange }: {
  item: WorkflowItem; rule: ColorRule; workflow: Workflow; country: Country; visual: string;
  setVisual: (value: string) => void; onChange: (rule: ColorRule) => void;
}) {
  const [point, setPoint] = useState({ x: 50, y: 50 });
  const [trial, setTrial] = useState<Trial>();
  const [failure, setFailure] = useState("");
  const [uploadedSample, setUploadedSample] = useState("");
  const turntable = workflow.gameplay === "turn_table";
  const [samplingInput, setSamplingInput] = useState<"trial" | "configured">("configured");
  const image = useRef<HTMLImageElement>(null);
  const positionInputs = useRef<HTMLDivElement>(null);
  const linked = workflow.items.filter((target) =>
    target.key !== item.key && rule.groupKey && target.color?.groupKey === rule.groupKey);
  const paired = workflow.items.find(({ slotKey }) => normalizedSlotKey(slotKey) === normalizedSlotKey(rule.paired) && !!rule.paired);
  const pairedValue = paired?.generatedColor;
  const resolved = resolveSource(rule.source, item, workflow, country, visual);
  const src = turntable
    ? samplingInput === "configured" && resolved?.startsWith("/api/") ? resolved : previewUrl(visual)
    : uploadedSample;
  const issue = rule.mode === "palette" ? candidateIssue(rule.candidates) : "";
  const signature = JSON.stringify([rule, country, visual, src, point, pairedValue]);
  const [trialSignature, setTrialSignature] = useState("");

  function update(next: ColorRule) {
    onChange(next);
    setTrial(undefined);
    setFailure("");
  }

  function tryColor() {
    setTrial(undefined);
    setFailure("");
    setTrialSignature(signature);
    if (issue) { setFailure(issue); return; }
    if (rule.mode === "keep") {
      const value = rule.baseline[country];
      if (!value) { setFailure(`${countries[country]}没有登记基准色。`); return; }
      setTrial({ value, note: `取自${countries[country]}的基准色` });
      return;
    }
    try {
      if (!image.current) throw new Error("没有可供取样的图片。");
      const rgb = pixelSample(image.current, point.x / 100, point.y / 100);
      const sampled = toHex(rgb);
      if (rule.mode === "sample") {
        setTrial({ value: sampled, note: "浏览器取样 · 5 × 5 像素平均值" });
      } else {
        const value = nearestColor(rule.candidates, rgb, pairedValue);
        setTrial({ value, picked: rule.candidates.indexOf(value), sampled,
          note: pairedValue ? "按配对底色计算候选色对比度" : "按取样色在候选色中匹配最接近的一项" });
      }
    } catch (error) {
      setFailure(error instanceof Error ? error.message : "无法取样。");
    }
  }

  return (
    <div className={styles.colorGrid}>
      <div className={styles.section}>
        <h3>各国现在的值</h3>
        <dl className={styles.baselines}>
          {(Object.entries(countries) as [Country, string][]).map(([code, label]) => (
            <div key={code}><span className={styles.swatch} style={{ backgroundColor: rule.baseline[code] }} />
              <div><dt>{label}</dt><dd><code>{rule.baseline[code] || "未配置"}</code></dd></div>
            </div>
          ))}
        </dl>
        <h3>这个颜色怎么定</h3>
        <fieldset className={styles.modes} aria-label="颜色模式">
          {modes.map(([key, label, hint]) => <label key={key} data-current={rule.mode === key}>
            <input type="radio" name="turntable-color-mode" checked={rule.mode === key}
              onChange={() => update({ ...rule, mode: key })} />
            <span><strong>{label}</strong><small>{hint}</small></span>
          </label>)}
        </fieldset>
        {rule.mode === "palette" && (
          <div className={styles.section}>
            <h3>候选色</h3>
            <p className={styles.hint}>2–32 个且不能重复。透明度可用 #RRGGBBAA 或 rgba(r,g,b,a)。</p>
            <ol className={styles.palette}>
              {rule.candidates.map((value, i) => {
                const channels = colorChannels(value);
                return <li key={i}>
                  <label className={styles.picker} aria-label={`候选色 ${i + 1} 取色器`}>
                    <input type="color" value={channels ? toHex(channels) : "#000000"}
                      onChange={(e) => {
                        const alpha = channels?.[3];
                        const suffix = alpha !== undefined && alpha < 255 ? alpha.toString(16).padStart(2, "0") : "";
                        update({ ...rule, candidates: rule.candidates.map((old, j) => j === i ? (e.target.value + suffix).toUpperCase() : old) });
                      }} />
                  </label>
                  <input aria-label={`候选色 ${i + 1}`} value={value} onChange={(e) =>
                    update({ ...rule, candidates: rule.candidates.map((old, j) => j === i ? e.target.value : old) })} />
                  <button type="button" className={studio.control} aria-label={`删除候选色 ${i + 1}`}
                    onClick={() => update({ ...rule, candidates: rule.candidates.filter((_, j) => j !== i) })}>删除</button>
                </li>;
              })}
            </ol>
            {issue && <p role="alert">{issue}</p>}
            <button type="button" className={studio.control} disabled={rule.candidates.length >= 32}
              onClick={() => update({ ...rule, candidates: [...rule.candidates, ""] })}>＋ 添加候选色</button>
            <Field label="联动候选组"><input value={rule.groupKey} onChange={(e) => update({ ...rule, groupKey: e.target.value })} /></Field>
            <Field label="候选色 Key"><input value={rule.paletteKey} onChange={(e) => update({ ...rule, paletteKey: e.target.value })} /></Field>
            {!!linked.length && <ul>{linked.map((target) => <li key={target.key}><Link href={gameplayConfigPath(workflow.gameplay, { group: "color", key: target.key, country })}>{target.label} ↗</Link></li>)}</ul>}
          </div>
        )}
        {rule.mode !== "keep" && <>
          <h3>AI 看哪里</h3>
          <SourceFields value={rule.source} item={item} workflow={workflow} country={country} color
            onChange={(source) => update({ ...rule, source })} />
          <SelectField label="颜色类型 / 取色模板" value={rule.template}
            options={[["", "未绑定"], ...Object.keys(workflow.templates).filter((key) => key.startsWith("asset_color.")).map((key): [string, string] => [key, key])]}
            onChange={(template) => update({ ...rule, template, purpose: template })} />
          <Field label="在图上的位置"><input value={rule.position} onChange={(e) => update({ ...rule, position: e.target.value })} /></Field>
          <SelectField label="配对底色" value={rule.paired} onChange={(paired) => update({ ...rule, paired })}
            options={[["", "未绑定"], ...workflow.items.filter((target) => target.kind === "color" && target.key !== item.key)
              .map((target): [string, string] => [target.slotKey, target.label])]} />
          {paired && <Link href={gameplayConfigPath(workflow.gameplay, { group: "color", key: paired.key, country })}>查看配对底色 ↗</Link>}
          <Field label="补充要求"><textarea rows={3} value={rule.supplement}
            onChange={(e) => update({ ...rule, supplement: e.target.value })} /></Field>
          <Field label="自己写取色要求"><textarea rows={5} value={rule.prompt}
            onChange={(e) => update({ ...rule, prompt: e.target.value })} /></Field>
          <details className={styles.advanced}>
            <summary>查看实际取色要求</summary>
            <pre>{rule.prompt || [workflow.templates[rule.template], rule.position, rule.supplement].filter(Boolean).join("\n\n") || "当前未配置规则。"}</pre>
          </details>
        </>}
      </div>
      <section className={styles.trial} aria-label="颜色试用">
        <h3>试一下</h3>
        <p className={styles.hint}>使用当前草稿做本地取样。文案里的 AI 规则随配置保存，试用按像素、候选色或基准值计算。</p>
        {item.generatedColor && <p className={styles.trialResult}><span className={styles.swatch} style={{ background: item.generatedColor }} />
          <span>任务历史生成色 <code>{item.generatedColor}</code></span></p>}
        {rule.mode !== "keep" && <>
          {turntable ? <TrialVisual value={visual} onChange={setVisual} />
            : <Field label="上传取样图"><input type="file" accept="image/png,image/jpeg,image/webp"
              onChange={(event) => readUpload(event, setUploadedSample, setFailure)} /></Field>}
          {turntable && rule.source.type !== "main_visual" && <SelectField label="试用取样图" value={src === previewUrl(visual) ? "trial" : samplingInput}
            options={[["trial", "试用任务主视觉"], ...(resolved?.startsWith("/api/") && resolved !== previewUrl(visual)
              ? [["configured", "配置引用图 · 本地历史结果"] as [string, string]] : [])]}
            onChange={(value) => setSamplingInput(value === "configured" ? "configured" : "trial")} />}
          {src && <><div className={styles.sampler}>
            {/* Same-origin historical assets can be sampled by canvas. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src} ref={image} alt="试用取样图" />
            <button type="button" className={styles.sampleTarget} aria-label="在图上选择取样点"
              onClick={(event) => {
                if (event.detail === 0) {
                  positionInputs.current?.querySelector("input")?.focus();
                  return;
                }
                const rect = event.currentTarget.getBoundingClientRect();
                setPoint({ x: Math.round(100 * (event.clientX - rect.left) / rect.width), y: Math.round(100 * (event.clientY - rect.top) / rect.height) });
              }} />
            <span aria-hidden="true" style={{ left: `${point.x}%`, top: `${point.y}%` }} />
          </div>
          <div className={styles.inline} ref={positionInputs}>
            <Field label="取样横向 %"><input type="range" min={1} max={99} value={point.x}
              onChange={(e) => setPoint({ ...point, x: Number(e.target.value) })} /></Field>
            <Field label="取样纵向 %"><input type="range" min={1} max={99} value={point.y}
              onChange={(e) => setPoint({ ...point, y: Number(e.target.value) })} /></Field>
          </div></>}
        </>}
        <button type="button" className={studio.control} onClick={tryColor} disabled={!!issue || (rule.mode !== "keep" && !src)}>试一下</button>
        {failure && <p role="alert">{failure}</p>}
        {trial && trialSignature === signature && (
          <div role="status" className={styles.trialResult}>
            <span className={styles.swatch} style={{ background: trial.value }} />
            <div><strong>{trial.value}</strong><p>{trial.note}{trial.sampled && ` · 取样 ${trial.sampled}`}</p>
              {trial.picked !== undefined && linked.length > 0 && <p>联动使用候选第 {trial.picked + 1} 项
                {linked.map((target) => ` · ${target.label} ${target.color?.candidates[trial.picked!] ?? "未配置该序号"}`)}</p>}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

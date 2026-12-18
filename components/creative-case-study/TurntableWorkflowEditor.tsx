"use client";

import Link from "next/link";
import { useState } from "react";
import {
  checkWorkflow, describeSource, effectivePrompt, imageDependencies, normalizedSlotKey,
} from "./TurntableSchema";
import type { Country, Workflow, WorkflowItem } from "./TurntableSchema";
import { useWorkflowEdits, saveWorkflowItem } from "./useTurntableSchema";
import { ColorEditor } from "./TurntableColorEditor";
import { Field, StepEditor, TrialVisual } from "./TurntableStepEditor";
import { candidateIssue, isVisualUpload, previewUrl, resolveSource } from "./TurntableTrials";
import { themeDirections } from "./TurntableThemeDirections";
import { gameplayConfigPath, workbenchPath } from "./TurntablePromptData";
import studio from "./TurntableStudio.module.css";
import styles from "./TurntableWorkflow.module.css";

function ImageTrial({ item, workflow, country, visual, task, setTask, issues, demo }: {
  item: WorkflowItem; workflow: Workflow; country: Country; visual: string;
  task?: string; setTask: (value: string) => void; issues: string[]; demo: boolean;
}) {
  const [testedSignature, setTestedSignature] = useState("");
  const [theme, setTheme] = useState("万圣节");
  const themeTrial = item.kind === "theme";
  const hasReplay = workflow.gameplay === "turn_table" && country === "BR";
  const signature = JSON.stringify([item, country, visual, theme, demo]);
  const missingUploads = item.steps.some(({ inputs }) => inputs.some(({ source }) =>
    isVisualUpload(source, item) && !resolveSource(source, item, workflow, country, visual, demo)));
  const tested = testedSignature === signature;

  return (
    <section className={styles.trial} aria-label="流程试用">
      <h3>试用流程</h3>
      {themeTrial
        ? <Field label="试用主题词"><input value={theme} onChange={(e) => setTheme(e.target.value)} /></Field>
        : hasReplay && <TrialVisual value={task ?? visual} onChange={setTask} optional={task !== undefined} />}
      {demo && (
        <p className={styles.hint}>万圣节演示已载入主视觉风格参考图和 IP 参考图。</p>
      )}
      <p className={styles.hint}>按当前草稿解析图序、依赖、模型和 PE。</p>
      {issues.length > 0 && <ul className={styles.issues}>{issues.map((issue) => <li key={issue}>{issue}</li>)}</ul>}
      {missingUploads && <p className={styles.hint}>{hasReplay ? "可载入万圣节示例图，或自行上传参考图。" : "请为当前国家上传主视觉风格和 IP 参考图。"}</p>}
      <button type="button" className={studio.control} disabled={issues.length > 0 || missingUploads || (themeTrial && !theme.trim())}
        onClick={() => setTestedSignature(signature)}>{themeTrial ? "试用主题方向" : "试跑整个流程"}</button>
      {tested && (
        <div className={styles.trialPlan} role="status">
          <strong>已解析 {item.steps.length} 步 · {country} · 本地试用</strong>
          <ol>
            {item.steps.map((step, i) => (
              <li key={step.id}>
                <h4>第 {i + 1} 步{i === item.steps.length - 1 ? " · 最终输出" : ""}</h4>
                <p>{step.countryModels?.[country] || step.model || "跟随任务模型"} · {step.mode === "auto" ? "自动要求" : step.countryPrompts[country] !== undefined ? "独立 PE" : "通用 PE"}
                  {step.width && step.height ? ` · ${step.width} × ${step.height}` : ""}</p>
                <ol>
                  {step.inputs.map(({ id, name, source }, j) => {
                    const ready = resolveSource(source, item, workflow, country, visual, demo);
                    const label = name || describeSource(source, workflow.items, item.steps);
                    return <li key={id}>图 {j + 1} · {label}
                      {source.type === "step_result" ? " · 依赖前序输出" : ready ? " · 已绑定" : " · 待就绪"}
                      {ready && item.group === "visual" && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img className={styles.trialInput} src={ready} alt={`试用图 ${j + 1} · ${label}`} loading="lazy" />
                      )}
                    </li>;
                  })}
                </ol>
                <details><summary>查看执行要求</summary><pre>{effectivePrompt(step, country, workflow.templates)}</pre></details>
              </li>
            ))}
          </ol>
          {themeTrial && workflow.gameplay === "turn_table" && (
            <div>
              <h4>本地方向示例</h4>
              <ol>{themeDirections(theme).map(({ name, detail }) => <li key={name}><strong>{name}</strong> · {detail}</li>)}</ol>
              <Link href={`${workbenchPath}?country=${country}`}>在工作台选择方向、激励物和参考图</Link>
            </div>
          )}
          {country === "BR" && item.result && (
            <div className={styles.history}>
              <p>历史结果 · 巴西万圣节</p>
              {item.result.type === "image" ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={previewUrl(item.result.file)} alt={`${item.label}历史输出`} loading="lazy" />
              ) : <video src={previewUrl(item.result.file)} controls playsInline preload="metadata" />}
            </div>
          )}
        </div>
      )}
    </section>
  );
}

export function WorkflowEditor({ item, original, workflow, country, onChange, legacyKeys }: {
  item: WorkflowItem; original: WorkflowItem; workflow: Workflow; country: Country;
  onChange: (item: WorkflowItem) => void; legacyKeys: string[];
}) {
  const hasDemo = workflow.gameplay === "turn_table" && item.steps.some(({ inputs }) => inputs.some(({ source }) => isVisualUpload(source, item)));
  const [task, setTask] = useState(hasDemo ? "" : "concept-2.webp");
  const selectedTask = country === "BR" ? task : "";
  const visual = selectedTask || "concept-2.webp";
  const demo = hasDemo && selectedTask !== "";
  function selectTask(value: string) {
    setTask(value);
  }
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const saved = useWorkflowEdits(workflow.gameplay);
  const current = saved[item.key]?.item ?? original;
  const dirty = JSON.stringify(current) !== JSON.stringify(item);
  const activeWorkflow = {
    ...workflow,
    items: workflow.items.map((entry) => entry.key === item.key ? item : saved[entry.key]?.item ?? entry),
  };
  const issues = checkWorkflow(item, activeWorkflow.items, workflow.templates, country, workflow.retiredKeys);
  const retiredDependencies = workflow.retiredKeys?.filter((key) =>
    imageDependencies(item).includes(normalizedSlotKey(key))) ?? [];
  const paletteIssue = item.color?.mode === "palette" ? candidateIssue(item.color.candidates) : "";
  const linked = activeWorkflow.items.filter((entry) =>
    entry.key !== item.key && imageDependencies(entry).includes(normalizedSlotKey(item.slotKey)));

  function edit(next: WorkflowItem) {
    onChange(next);
    setNotice("");
    setError("");
  }

  function save() {
    try {
      const step = item.steps.at(-1);
      const rule = item.color;
      const prompt = rule ? rule.prompt || [workflow.templates[rule.template], rule.position, rule.supplement].filter(Boolean).join("\n\n")
        : step ? effectivePrompt(step, "BR", workflow.templates) : item.prompt;
      saveWorkflowItem(item, original, prompt, legacyKeys, workflow.gameplay);
      setNotice("已应用到本地配置");
      setError("");
    } catch {
      setError("保存失败，浏览器本地空间可能不足。可移除大图后再试。");
    }
  }

  return (
    <div className={styles.workflow}>
      <div className={styles.top}>
        <div><h2>{item.label}</h2><code>{item.slotKey}</code></div>
      </div>
      {retiredDependencies.length > 0 && <p className={styles.hint}>此项仍引用线上停用项：{retiredDependencies.join("、")}</p>}
      {item.color ? <ColorEditor item={item} rule={item.color} workflow={activeWorkflow} country={country}
        visual={visual} setVisual={selectTask} onChange={(color) => edit({ ...item, color })} /> : (
        <>
          <StepEditor item={item} original={original} workflow={activeWorkflow} country={country} visual={visual} demo={demo} onChange={edit} />
          <ImageTrial item={item} workflow={activeWorkflow} country={country} visual={visual} task={hasDemo && country === "BR" ? selectedTask : undefined} setTask={selectTask} issues={issues} demo={demo} />
        </>
      )}
      {item.color && issues.length > 0 && <ul className={styles.issues}>{issues.map((issue) => <li key={issue}>{issue}</li>)}</ul>}
      {linked.length > 0 && <details className={styles.advanced}>
        <summary>引用此项的配置 · {linked.length}</summary>
        <ul>{linked.map(({ key, label, group }) => (
          <li key={key}><Link href={gameplayConfigPath(workflow.gameplay, { group, key, country })}>{label} ↗</Link></li>
        ))}</ul>
      </details>}
      <footer className={styles.actions}>
        <span>{dirty ? "有未应用更改" : saved[item.key] ? "使用本地配置" : "使用参考配置"}</span>
        <button type="button" className={studio.control} disabled={JSON.stringify(item) === JSON.stringify(original)}
          onClick={() => edit(original)}>恢复此项默认</button>
        <button type="button" className={styles.primary} disabled={!dirty || !!paletteIssue || !!issues.length} onClick={save}>应用到本地配置</button>
      </footer>
      {notice && <p role="status">{notice}</p>}
      {error && <p role="alert">{error}</p>}
    </div>
  );
}

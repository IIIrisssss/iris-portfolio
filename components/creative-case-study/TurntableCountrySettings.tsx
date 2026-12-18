"use client";

import { useId, useState, useSyncExternalStore } from "react";
import { gameplayStorageKey } from "./TurntablePromptData";
import type { Gameplay } from "./TurntablePromptData";
import { countries } from "./TurntableSchema";
import type { Country, Workflow } from "./TurntableSchema";
import { Field } from "./TurntableStepEditor";
import studio from "./TurntableStudio.module.css";
import styles from "./TurntableWorkflow.module.css";

type Overrides = {
  sharedHome?: string;
  home?: Workflow["regionHome"];
  anchors?: Workflow["anchors"];
};
const baseKey = "turntable-country-baselines-v1";

function snapshot(storageKey: string) {
  try {
    return window.localStorage.getItem(storageKey) ?? "{}";
  } catch {
    return "{}";
  }
}
function subscribe(storageKey: string, callback: () => void) {
  window.addEventListener(storageKey, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(storageKey, callback);
    window.removeEventListener("storage", callback);
  };
}
export function useCountryOverrides(gameplay: Gameplay = "turn_table"): Overrides {
  const storageKey = gameplayStorageKey(baseKey, gameplay);
  const raw = useSyncExternalStore((callback) => subscribe(storageKey, callback), () => snapshot(storageKey), () => "{}");
  try {
    const value = JSON.parse(raw);
    return value && typeof value === "object" ? value : {};
  } catch {
    return {};
  }
}

export function applyCountryOverrides(workflow: Workflow, overrides: Overrides): Workflow {
  const sharedHome = overrides.sharedHome ?? workflow.sharedHome;
  const regionHome = { ...workflow.regionHome, ...overrides.home };
  const home: Workflow["home"] = {};
  const anchors: Workflow["anchors"] = {};
  for (const country of Object.keys(countries) as Country[]) {
    home[country] = regionHome[country] || sharedHome;
    anchors[country] = { ...workflow.anchors[country], ...overrides.anchors?.[country] };
  }
  return { ...workflow, sharedHome, regionHome, home, anchors };
}

export function CountrySettings({ workflow, overrides, country }: { workflow: Workflow; overrides: Overrides; country: Country }) {
  const panelId = useId();
  const [expanded, setExpanded] = useState(false);
  const [draft, setDraft] = useState<Overrides>();
  const [status, setStatus] = useState("");
  const next = draft ?? overrides;
  const effective = applyCountryOverrides(workflow, next);
  const baseline = effective.regionHome?.[country] ?? "";
  const anchor = effective.anchors[country] ?? {};
  const dirty = JSON.stringify(next) !== JSON.stringify(overrides);

  function update(value: Overrides) {
    setDraft(value);
    setStatus("");
  }

  function save() {
    const storageKey = gameplayStorageKey(baseKey, workflow.gameplay);
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(next));
      window.dispatchEvent(new Event(storageKey));
      setDraft(undefined);
      setStatus("已应用到本地国家基准");
    } catch {
      setStatus("无法保存本地国家基准。");
    }
  }

  return (
    <div className={styles.referenceSettings}>
      <button type="button" className={studio.control} aria-expanded={expanded} aria-controls={panelId}
        onClick={() => setExpanded((open) => !open)}>{expanded ? "收起参考图设置" : "国家参考图设置"}</button>
      <div id={panelId} className={styles.section} hidden={!expanded} aria-label={`${countries[country]}参考图设置`}>
        <h3>{countries[country]}参考图</h3>
        <Field label="备用共用玩法主页 URL">
          <input value={effective.sharedHome ?? ""} placeholder="国家未设置主页时使用"
            onChange={(e) => update({ ...next, sharedHome: e.target.value })} />
        </Field>
        <Field label="国家默认玩法主页 URL"><input value={baseline}
          onChange={(e) => update({ ...next, home: { ...next.home, [country]: e.target.value } })} /></Field>
        <div className={styles.inline}>
          {([["ip", "IP 形象 URL"], ["coin", "激励物参考图 URL"]] as const).map(([role, label]) => (
            <Field key={role} label={label}><input value={anchor[role] ?? ""}
              onChange={(e) => update({
                ...next, anchors: { ...next.anchors, [country]: { ...next.anchors?.[country], [role]: e.target.value } },
              })} /></Field>
          ))}
        </div>
        <div className={styles.actions}>
          <button type="button" className={studio.control} disabled={!(country in (next.home ?? {})) && !(country in (next.anchors ?? {}))}
            onClick={() => {
              const home = { ...next.home };
              const anchors = { ...next.anchors };
              delete home[country];
              delete anchors[country];
              update({ ...next, home, anchors });
            }}>恢复当前国家默认图</button>
          <button type="button" className={styles.primary} disabled={!dirty} onClick={save}>保存参考图设置</button>
        </div>
        {status && <p role="status">{status}</p>}
      </div>
    </div>
  );
}

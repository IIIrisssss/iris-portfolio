"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import type { Workflow, WorkflowItem } from "./TurntableSchema";
import { gameplayStorageKey } from "./TurntablePromptData";
import type { Gameplay } from "./TurntablePromptData";

const baseKey = "turntable-workflow-overrides-v1";
type WorkflowEdits = Record<string, { item: WorkflowItem; legacyKeys: string[]; prompt: string }>;

function getSnapshot(key: string) {
  try {
    return window.localStorage.getItem(key) ?? "{}";
  } catch {
    return "{}";
  }
}

function subscribe(key: string, callback: () => void) {
  window.addEventListener(key, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(key, callback);
    window.removeEventListener("storage", callback);
  };
}

function parse(raw: string): WorkflowEdits {
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

export function useWorkflowEdits(gameplay: Gameplay = "turn_table") {
  const key = gameplayStorageKey(baseKey, gameplay);
  return parse(useSyncExternalStore((callback) => subscribe(key, callback), () => getSnapshot(key), () => "{}"));
}

export function saveWorkflowItem(item: WorkflowItem, original: WorkflowItem, prompt: string, legacyKeys: string[], gameplay: Gameplay = "turn_table") {
  const key = gameplayStorageKey(baseKey, gameplay);
  const latest = parse(getSnapshot(key));
  if (JSON.stringify(item) === JSON.stringify(original)) delete latest[item.key];
  else latest[item.key] = { item, prompt, legacyKeys };
  window.localStorage.setItem(key, JSON.stringify(latest));
  window.dispatchEvent(new Event(key));
}

export function useTurntableSchema(gameplay: Gameplay = "turn_table") {
  const [result, setResult] = useState<{ gameplay: Gameplay; data?: Workflow; error?: boolean }>();
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch(`/api/turntable-schema?gameplay=${gameplay}`, { signal: controller.signal });
        if (!response.ok) throw new Error("Workflow request failed");
        const data = await response.json();
        if (!controller.signal.aborted) setResult({ gameplay, data });
      } catch {
        if (!controller.signal.aborted) setResult({ gameplay, error: true });
      }
    }
    void load();
    return () => controller.abort();
  }, [gameplay]);
  return result?.gameplay === gameplay ? result : undefined;
}

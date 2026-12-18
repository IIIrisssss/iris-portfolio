"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { gameplayStorageKey } from "./TurntablePromptData";
import type { Gameplay, TurntablePrompt } from "./TurntablePromptData";
import { useWorkflowEdits } from "./useTurntableSchema";

const baseKey = "turntable-prompt-overrides-v1";

function subscribe(storageKey: string, callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(storageKey, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(storageKey, callback);
  };
}

function getSavedText(storageKey: string) {
  try {
    return window.localStorage.getItem(storageKey) ?? "{}";
  } catch {
    return "{}";
  }
}

function parseOverrides(raw: string): Record<string, string> {
  try {
    const value = JSON.parse(raw);
    if (!value || typeof value !== "object" || Array.isArray(value)) return {};
    return Object.fromEntries(Object.entries(value).filter((entry): entry is [string, string] =>
      typeof entry[1] === "string"));
  } catch {
    return {};
  }
}

export function usePromptOverrides(gameplay: Gameplay = "turn_table") {
  const storageKey = gameplayStorageKey(baseKey, gameplay);
  const raw = useSyncExternalStore((callback) => subscribe(storageKey, callback), () => getSavedText(storageKey), () => "{}");
  const prompts = parseOverrides(raw);
  const workflow = useWorkflowEdits(gameplay);
  for (const [key, edit] of Object.entries(workflow)) {
    if (typeof edit?.prompt !== "string" || !Array.isArray(edit.legacyKeys)) continue;
    for (const name of [key, ...edit.legacyKeys]) prompts[name] = edit.prompt;
  }
  return prompts;
}

export function savePromptOverride(entry: TurntablePrompt, text: string, gameplay: Gameplay = "turn_table") {
  const storageKey = gameplayStorageKey(baseKey, gameplay);
  const latest = parseOverrides(getSavedText(storageKey));
  if (text === entry.prompt) delete latest[entry.key];
  else latest[entry.key] = text;
  window.localStorage.setItem(storageKey, JSON.stringify(latest));
  window.dispatchEvent(new Event(storageKey));
}

export function useTurntablePrompts(enabled = true) {
  const [result, setResult] = useState<{ entries: TurntablePrompt[]; error: boolean }>();
  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch("/api/turntable-prompts", { signal: controller.signal });
        if (!response.ok) throw new Error("Prompt request failed");
        setResult({ entries: await response.json(), error: false });
      } catch {
        if (!controller.signal.aborted) setResult({ entries: [], error: true });
      }
    }
    void load();
    return () => controller.abort();
  }, [enabled]);
  return result;
}

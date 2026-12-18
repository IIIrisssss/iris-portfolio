import type { Asset } from "./TurntableWorkbenchAssets";
import type { SceneEdit, LogoFiles } from "./TurntableSceneEdit";
import type { TranslationDraft } from "./TurntableStagePanels";

export type CaseDraft = {
  replacements: Record<string, { preview: string; file: File; size: Asset["size"] }>;
  edits: Record<string, SceneEdit>;
  logos: LogoFiles;
  translation?: TranslationDraft;
  motions?: import("./TurntableMotion").MotionDraft;
  stage: number;
  selectedId: string;
  timestamp: number;
};

// Only explicit user actions read or write a local copy. Normal sessions always start clean.
export function localCaseDraft(key: string, draft?: Omit<CaseDraft, "timestamp">) {
  return new Promise<CaseDraft | undefined>((resolve, reject) => {
    const request = indexedDB.open("iris-workbench-drafts", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("cases");
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      try {
        const transaction = db.transaction("cases", draft ? "readwrite" : "readonly");
        const store = transaction.objectStore("cases");
        const action = draft ? store.put({ ...draft, timestamp: Date.now() }, key) : store.get(key);
        transaction.oncomplete = () => resolve(draft ? undefined : action.result);
        transaction.onabort = () => reject(transaction.error);
      } catch (error) {
        reject(error);
      } finally {
        db.close();
      }
    };
  });
}

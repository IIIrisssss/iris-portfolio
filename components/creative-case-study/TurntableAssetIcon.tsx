import studio from "./TurntableStudio.module.css";

const drawings = {
  replay: <path d="M20 4v5h-5m5 0a8.5 8.5 0 1 0 0 6" />,
  view: <><path d="M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6-10-6-10-6Z" /><circle cx="12" cy="12" r="2.4" /></>,
  upload: <><path d="M12 15V3m-4 4 4-4 4 4" /><path d="M5 14v5a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-5" /></>,
  download: <><path d="M12 3v12m-4-4 4 4 4-4" /><path d="M5 15v4a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-4" /></>,
};

export function TurntableAssetIcon({ name }: { name: keyof typeof drawings }) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {drawings[name]}
    </svg>
  );
}

export function TurntableGuideHand({ placement = "inline" }: { placement?: "inline" | "edge" | "composer" | "icon" }) {
  return (
    <span className={studio.guideHand} data-guide-placement={placement} aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"
        strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round">
        <path fill="white" d="M8 13V6a1.5 1.5 0 0 1 3 0v5l6 1a3 3 0 0 1 2.5 3.5l-.5 3a2 2 0 0 1-2 1.5h-5.5a3 3 0 0 1-2.3-1.1L5 14a1.5 1.5 0 0 1 2.2-2Z" />
        <path d="M9.5 1v1M4.5 3l1 1m8-1-1 1" />
      </svg>
    </span>
  );
}

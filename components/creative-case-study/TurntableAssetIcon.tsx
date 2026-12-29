import studio from "./TurntableStudio.module.css";

const drawings = {
  code: <path d="m7 7-5 5 5 5m10-10 5 5-5 5M14 4l-4 16" />,
  copy: <><rect x="8" y="8" width="12" height="13" rx="2" /><path d="M15 5V4a1 1 0 0 0-1-1H5a2 2 0 0 0-2 2v10a1 1 0 0 0 1 1h1" /></>,
  external: <path d="M14 4h6v6m0-6L10 14m0-9H6a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-4" />,
  edit: <path d="m4 16 12-12a2.83 2.83 0 0 1 4 4L8 20l-5 1 1-5Zm10-10 4 4" />,
  locate: <><circle cx="12" cy="12" r="7" /><circle cx="12" cy="12" r="2" /><path d="M12 2v3m0 14v3M2 12h3m14 0h3" /></>,
  film: <><rect x="3" y="4" width="18" height="16" rx="3" /><path d="m10 9 5 3-5 3Z" /></>,
  forward: <path d="M5 12h14m-6-6 6 6-6 6" />,
  info: <><circle cx="12" cy="12" r="9" /><path d="M12 11v5m0-9v.3" strokeWidth="2" /></>,
  back: <path d="M19 12H5m6-6-6 6 6 6" />,
  close: <path d="m6 6 12 12M18 6 6 18" />,
  search: <><circle cx="10.5" cy="10.5" r="6" /><path d="m15 15 5 5" /></>,
  more: <path d="M5 12h.01M12 12h.01M19 12h.01" strokeWidth="3" />,
  zoom: <><circle cx="10.5" cy="10.5" r="5.5" /><path d="m15 15 5 5m-12-9.5h5m-2.5-2.5v5" /></>,
  image: <><rect x="3" y="4" width="18" height="16" rx="2" /><circle cx="9" cy="9" r="1.5" /><path d="m4 17 5-4 3 2 4-5 4 5" /></>,
  verified: <><circle cx="12" cy="12" r="9" /><path d="m8 12 2.5 2.5 5-5" /></>,

  replay: <path d="M20 4v5h-5m5 0a8.5 8.5 0 1 0 0 6" />,
  view: <><path d="M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6-10-6-10-6Z" /><circle cx="12" cy="12" r="2.4" /></>,
  upload: <><path d="M12 15V3m-4 4 4-4 4 4" /><path d="M5 14v5a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-5" /></>,
  download: <><path d="M12 3v12m-4-4 4 4 4-4" /><path d="M5 15v4a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-4" /></>,
};

export function TurntableAssetIcon({ name }: { name: keyof typeof drawings }) {
  return (
    <svg className={studio.actionGlyph} focusable="false" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {drawings[name]}
    </svg>
  );
}

export type EntryGuide = "country" | "gameplay" | "theme";

export function TurntableGuideHand({ placement = "inline" }: { placement?: "inline" | "edge" | "composer" | "icon" | "entry" }) {
  return <span className={studio.guideHand} data-guide-placement={placement} aria-hidden="true">
    <span className={studio.guideHandIcon} />
  </span>;
}

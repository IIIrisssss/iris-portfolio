"use client";

import { useEffect, useRef, useState } from "react";
import { accentColors } from "@/lib/data";
import { useLanguage } from "./LanguageProvider";
import { useTheme } from "./ThemeProvider";

export function ColorPicker() {
  const [open, setOpen] = useState(false);
  const { accent, setAccent } = useTheme();
  const { locale } = useLanguage();
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const closeOutside = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    const closeEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      trigger.current?.focus({preventScroll: true});
    };
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", closeEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("keydown", closeEscape);
    };
  }, [open]);

  return (
    <div className="accent-picker" ref={root} onBlur={(event) => {
      if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpen(false);
    }}>
      <button type="button" ref={trigger} className="accent-trigger"
        aria-label={locale === "zh" ? "更换强调色" : "Pick accent color"}
        aria-expanded={open} onClick={() => setOpen(o => !o)}>
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
          <path
            d="M12 3a9 9 0 1 0 0 18c.9 0 1.6-.7 1.6-1.6 0-.4-.2-.8-.5-1.1-.3-.3-.5-.7-.5-1.1 0-.9.7-1.6 1.6-1.6H16a5 5 0 0 0 5-5c0-3.9-4-7-9-7Z"
            stroke="currentColor"
            strokeWidth="1.6"
          />
          <circle cx="7.5" cy="11" r="1.1" fill="currentColor" />
          <circle cx="10.5" cy="7.5" r="1.1" fill="currentColor" />
          <circle cx="14.5" cy="7.5" r="1.1" fill="currentColor" />
        </svg>
      </button>
      {open && (
        <div className="accent-options">
          {accentColors.map(color => (
            <button key={color} type="button" aria-pressed={accent === color}
              aria-label={locale === "zh" ? `设置强调色 ${color}` : `Set accent ${color}`}
              onClick={() => {
                setAccent(color);
                setOpen(false);
                trigger.current?.focus({preventScroll: true});
              }}>
              <span style={{backgroundColor: color}} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

import styles from "./MimiIcon.module.css";

type Variant = "avatar" | "thinking" | "time";

export function MimiIcon({ variant = "avatar" }: { variant?: Variant }) {
  return (
    <svg className={styles.icon} data-variant={variant} width="1em" height="1em"
      viewBox={variant === "time" ? "1 1 46 46" : "3 2 42 42"} fill="none" aria-hidden="true" focusable="false">
      <path d="M5 27 7 12a2 2 0 0 1 3.4-1.2l7.2 6.5a28 28 0 0 1 12.8 0l7.2-6.5A2 2 0 0 1 41 12l2 15v8a7 7 0 0 1-7 7H12a7 7 0 0 1-7-7v-8Z"
        fill="#fff" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" />
      <rect x="10" y="23" width="28" height="14" rx="5" fill="currentColor" />
      <path d="M19 28v4m10-4v4" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" />
      <path className={styles.star} d="M24 2c.5 3.2 2 4.7 5 5-3 .3-4.5 1.8-5 5-.5-3.2-2-4.7-5-5 3-.3 4.5-1.8 5-5Z" fill="currentColor" />
      {variant === "time" && <g stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="38.5" cy="38.5" r="7.5" fill="#fff" />
        <path d="M38.5 34.5v4l2.5 1.5" />
      </g>}
    </svg>
  );
}

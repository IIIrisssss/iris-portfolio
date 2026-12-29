import { Fragment } from "react";

// Keep copied keys intact while allowing wraps at snake_case and camelCase boundaries.
export function TurntableFieldKey({ value }: { value?: string }) {
  return <code>{value?.split(/(?<=_)|(?<=[a-z0-9])(?=[A-Z])/).map((part, index) =>
    <Fragment key={index}>{index > 0 && <wbr />}{part}</Fragment>
  )}</code>;
}

import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { Region, ReviewScene } from "@/components/creative-case-study/TurntableReviewData";

type Mapping = {
  extra?: ReviewScene[];
  scenes: Record<string, Region[]>;
  tasks: { id: number; title: string; group: string; preview: string; count: number;
    fields: {key: string; label: string; source: string; required: boolean}[] }[];
  target: Record<string, string>;
};

// Older offline archives can still be opened without the field index.
export async function fieldMap(directory: string, prefix: string): Promise<Mapping | undefined> {
  try {
    if (prefix === "br-scan-") return JSON.parse(await readFile(join(directory, prefix + "fields.json"), "utf8"));
    const data = JSON.parse(await readFile(join(directory, "field-map.json"), "utf8"));
    return data[prefix.slice(0,-1) || "br"];
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
  }
}

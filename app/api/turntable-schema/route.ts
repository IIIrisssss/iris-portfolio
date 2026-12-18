import { canUseLocalWorkbench } from "@/lib/local-workbench";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { normalizeSchema } from "@/lib/turntable-schema";
import type { SchemaSnapshot } from "@/lib/turntable-schema";
import type { ReviewPackage } from "@/components/creative-case-study/TurntableReviewData";

export async function GET(request: Request) {
  if (!(await canUseLocalWorkbench())) return new Response(null, { status: 404 });
  const gameplay = new URL(request.url).searchParams.get("gameplay") ?? "turn_table";
  if (gameplay !== "turn_table" && gameplay !== "scan_code_support") return new Response(null, { status: 404 });
  const scan = gameplay === "scan_code_support";
  const directory = join(process.cwd(), ".turntable-preview");

  try {
    const [schemaText, reviewText, legacyText] = await Promise.all([
      readFile(join(directory, scan ? "scan-code-support.schema.json" : "schema.json"), "utf8"),
      scan ? null : readFile(join(directory, "review.json"), "utf8").catch(() => null),
      scan ? null : readFile(join(directory, "prompts.json"), "utf8").catch(() => null),
    ]);
    const snapshot: SchemaSnapshot = JSON.parse(schemaText);
    const review: ReviewPackage | undefined = reviewText ? JSON.parse(reviewText) : undefined;
    const workflow = normalizeSchema(snapshot, review);
    if (legacyText) {
      const legacy: { key: string; label: string; prompt: string }[] = JSON.parse(legacyText);
      for (const entry of legacy) {
        if (!entry.key.startsWith("asset.") && entry.key !== "cardBannerImg") continue;
        const normalized = entry.label.toLowerCase().replace(/\s/g, "");
        const matches = workflow.items.filter((item) => item.kind === "image" &&
          (item.label.toLowerCase().replace(/\s/g, "") === normalized ||
            item.steps.some((step) => step.prompt.trim() === entry.prompt.trim())));
        const target = matches.find(({ label }) => label.toLowerCase().replace(/\s/g, "") === normalized) ?? matches[0];
        if (target) target.aliases = [...target.aliases ?? [], entry.key];
      }
    }
    return Response.json(workflow, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "本地流程配置读取失败" }, { status: 503 });
  }
}

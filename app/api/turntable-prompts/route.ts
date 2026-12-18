import { canUseLocalWorkbench } from "@/lib/local-workbench";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { ReviewPackage } from "@/components/creative-case-study/TurntableReviewData";
import type { TurntablePrompt } from "@/components/creative-case-study/TurntablePromptData";

type Reference = Pick<TurntablePrompt, "key" | "label" | "prompt">;

function classify(reference: Reference): TurntablePrompt {
  const { key } = reference;
  const base = { ...reference, source: "线上参考" };
  if (key.includes("方向要求")) return { ...base, group: "theme" };
  if (key.includes("主视觉提示词")) return { ...base, group: "visual", source: "线上参考 · 巴西独立 PE" };
  if (key === "turn_table.main_visual") return { ...base, group: "visual" };
  if (key.startsWith("turn_table.slice.")) return { ...base, group: "slice" };
  if (key.startsWith("asset_color.") || key.startsWith("color.")) return { ...base, group: "color" };
  if (key.startsWith("motion.")) return { ...base, group: "motion" };
  return { ...base, group: "extension" };
}

export async function GET() {
  if (!(await canUseLocalWorkbench())) return new Response(null, { status: 404 });

  try {
    const data = await readFile(join(process.cwd(), ".turntable-preview", "prompts.json"), "utf8");
    const references: Reference[] = JSON.parse(data);
    const entriesByKey = new Map(references.map((item) => [item.key, classify(item)]));
    const reviewData = await readFile(join(process.cwd(), ".turntable-preview", "review.json"), "utf8")
      .catch((error: NodeJS.ErrnoException) => {
        if (error.code === "ENOENT") return null;
        throw error;
      });
    if (reviewData) {
      const review: ReviewPackage = JSON.parse(reviewData);
      for (const { key, label, prompt } of review.colors) {
        if (!prompt) continue;
        const configKey = `color.${key}`;
        entriesByKey.set(configKey, { key: configKey, label, prompt, group: "color", source: "线上参考 · 取色规则" });
      }
    }
    const entries = [...entriesByKey.values()];
    entries.sort((left, right) => Number(right.label.startsWith("无参考图")) - Number(left.label.startsWith("无参考图")));
    entries.push({
      key: "local.translation.pt-BR",
      label: "巴西葡语文案 · 演示模板",
      group: "translation",
      source: "本地演示模板",
      prompt: "将逐项提供的活动文案翻译为巴西葡语（pt-BR）。保留字段 Key、变量、金额、倒计时格式和占位符。按钮文案优先简短清晰，同一玩法术语全文统一。逐项输出译文，不修改原始素材。",
    });
    return Response.json(entries, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "本地参考配置读取失败" }, { status: 503 });
  }
}

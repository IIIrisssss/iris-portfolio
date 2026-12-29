import { canUseLocalWorkbench } from "@/lib/local-workbench";
import { jpWheelTaskCardCopy } from "@/lib/jp-task-card";
import { fieldMap } from "@/lib/turntable-fields";
import { casePrefix } from "@/lib/turntable-case";
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";

export async function GET(request: Request) {
  if (!(await canUseLocalWorkbench())) return new Response(null, { status: 404 });

  try {
    const prefix = casePrefix(request);
    const directory = join(process.cwd(), ".turntable-preview");
    const map = await fieldMap(directory,prefix);
    if (prefix) {
      const catalog = await readFile(join(directory, prefix + "translation.json"), "utf8");
      const source = JSON.parse(catalog);
      if (map && prefix.startsWith("jp-")) {
        source.tasks.push(...map.tasks);
        source.target = {...map.target, ...source.target};
      }
      if (prefix === "jp-wheel-") {
        const retired = new Set(["reward", "taskmulti", "taskvertical", "taskentry", "welcome", "prize"]
          .map(name => "review-page-jp-wheel-" + name));
        source.tasks = source.tasks.filter((task: { preview: string }) => !retired.has(task.preview));
      }
      if (prefix === "jp-wheel-") {
        Object.assign(source.target, {
          "ja-JP/32/1": "友だちにマイQRコードをスキャンしてもらうと、最大2,000円分がもらえます",
          "ja-JP/1002/0": "回してゲット",
          "ja-JP/20/0": "おめでとうございます！\n8,000円分獲得しました。",
          "ja-JP/21/6": "おめでとうございます",
          "ja-JP/21/7": "アカウントに報酬が出金されました",
        });
      } else if (prefix === "jp-scan-") {
        Object.assign(source.target, {
          "ja-JP/4/4": "友達を招待しよう",
          "ja-JP/4/5": "友達最大 2,000円分がもらえます",
        });
      }
      if (prefix === "jp-wheel-") {
        source.tasks.push(jpWheelTaskCardCopy);
        jpWheelTaskCardCopy.fields.forEach((field, index) => {
          source.target[`ja-JP/${jpWheelTaskCardCopy.id}/${index}`] = field.text;
        });
      }
      const refreshed = prefix === "jp-wheel-" ? {
        guide: "review-page-jp-wheel-guide",
        winning: "review-page-jp-wheel-winning",
        settlement: "review-page-jp-wheel-settlement",
        qr: "review-page-jp-eoy-wheel-qr-4x",
        link: "review-page-jp-eoy-wheel-link-4x",
        firstshare: "review-page-jp-eoy-wheel-firstshare-4x",
        progressshare: "review-page-jp-eoy-wheel-progressshare-4x",
        og: "review-page-jp-eoy-wheel-og",
        reflow: "review-page-jp-eoy-wheel-reflow",
      } : prefix === "jp-scan-" ? {
        main: "review-page-jp-scan-reward",
        taskmulti: "review-page-jp-eoy-scan-task-multi",
        success: "review-page-jp-scan-figma-success",
        failure: "review-page-jp-scan-figma-failure",
        qr: "review-page-jp-eoy-scan-qr",
        og: "review-page-jp-scan-figma-og",
        reflow: "review-page-jp-eoy-scan-reflow",
      } : {};
      const wheelNoReference = new Set([18,19,22,23,24,25,26,28,29,30,31]);
      for (const task of source.tasks as { id: number; preview?: string }[]) {
        if (prefix === "jp-wheel-" && wheelNoReference.has(task.id)) {
          delete task.preview;
          continue;
        }
        if (!task.preview?.startsWith("review-page-" + prefix)) continue;
        const key = task.preview.slice(("review-page-" + prefix).length);
        task.preview = (refreshed as Record<string,string | undefined>)[key] ?? task.preview;
      }
      return Response.json(source, { headers: { "Cache-Control": "no-store" } });
    }
    const [data, files] = await Promise.all([
      readFile(join(directory, "translation.json"), "utf8"),
      readdir(directory),
    ]);
    const screenshots = files.flatMap((file) => {
      const match = /^translation-page-(\d{1,2})\.webp$/.exec(file);
      return match ? [Number(match[1])] : [];
    });
    const tasks = [...JSON.parse(data), ...(map?.tasks ?? [])];
    const bannerTask = tasks.find(task => task.id === 1001);
    const target = { ...map?.target };
    if (bannerTask) {
      const index = bannerTask.fields.length;
      bannerTask.fields.push({ key: "bannerCardRewardAmount", label: "奖励金额", source: "R$110", required: true });
      target[`pt-BR/1001/${index}`] = "R$110";
    }
    return Response.json({ tasks, target, screenshots }, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return Response.json({ error: "本地翻译任务读取失败" }, { status: 503 });
  }
}

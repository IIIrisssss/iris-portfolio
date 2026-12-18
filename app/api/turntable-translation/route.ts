import { canUseLocalWorkbench } from "@/lib/local-workbench";
import { casePrefix } from "@/lib/turntable-case";
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";

export async function GET(request: Request) {
  if (!(await canUseLocalWorkbench())) return new Response(null, { status: 404 });

  try {
    const prefix = casePrefix(request);
    const directory = join(process.cwd(), ".turntable-preview");
    if (prefix) {
      const catalog = await readFile(join(directory, prefix + "translation.json"), "utf8");
      return Response.json(JSON.parse(catalog), { headers: { "Cache-Control": "no-store" } });
    }
    const [data, files] = await Promise.all([
      readFile(join(directory, "translation.json"), "utf8"),
      readdir(directory),
    ]);
    const screenshots = files.flatMap((file) => {
      const match = /^translation-page-(\d{1,2})\.webp$/.exec(file);
      return match ? [Number(match[1])] : [];
    });
    return Response.json({ tasks: JSON.parse(data), screenshots }, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return Response.json({ error: "本地翻译任务读取失败" }, { status: 503 });
  }
}

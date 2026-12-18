import { canUseLocalWorkbench } from "@/lib/local-workbench";
import { casePrefix } from "@/lib/turntable-case";
import { readFile, stat } from "node:fs/promises";
import { join } from "node:path";
import type { ReviewPackage } from "@/components/creative-case-study/TurntableReviewData";

export async function GET(request: Request) {
  if (!(await canUseLocalWorkbench())) return new Response(null, { status: 404 });

  try {
    const prefix = casePrefix(request);
    const directory = join(process.cwd(), ".turntable-preview");
    const data: ReviewPackage = JSON.parse(await readFile(join(directory, prefix + "review.json"), "utf8"));
    const files = new Map<string, Promise<boolean>>();

    function exists(file: string, pattern: RegExp) {
      if (!pattern.test(file)) return Promise.resolve(false);
      const cached = files.get(file);
      if (cached) return cached;
      const check = stat(join(directory, file)).then((info) => info.isFile() && info.size > 0, () => false);
      files.set(file, check);
      return check;
    }

    await Promise.all(data.groups.flatMap(({ scenes }) => scenes.map(async (scene) => {
      await Promise.all(scene.images.map(async (image) => {
        if (!image.unavailable) image.unavailable = !await exists(`${image.id}.webp`, /^review-image-[a-z0-9-]+\.webp$/);
      }));
      if (scene.motion && !scene.motion.unavailable) {
        scene.motion.unavailable = !await exists(scene.motion.file, /^review-motion-[a-z0-9-]+\.mp4$/);
      }
    })));

    return Response.json(data, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "本地审核素材读取失败" }, { status: 503 });
  }
}

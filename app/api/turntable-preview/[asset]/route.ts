import { canUseLocalWorkbench } from "@/lib/local-workbench";
import { readFile, stat } from "node:fs/promises";
import { join } from "node:path";

const previewAssets = new Set([
  "concept-1.webp", "concept-2.webp", "concept-3.webp",
  "halloween-reference-visual.webp", "halloween-reference-ip.webp",
  "split-visual.webp", "split-ip.webp", "banner.webp",
  "feed.webp", "task-high.webp", "task-card.webp", "cold-1.webp",
  "cold-2.webp", "cold-3.webp", "guide.webp", "modal.webp", "share.webp", "return-card.webp",
]);

function serveVideo(video: Uint8Array<ArrayBuffer>, range: string | null, headers: Headers) {
  headers.set("Accept-Ranges", "bytes");
  if (!range) return new Response(video, { headers });

  const bounds = /^bytes=(\d*)-(\d*)$/.exec(range);
  const size = video.byteLength;
  if (bounds && (bounds[1] || bounds[2])) {
    const start = bounds[1] ? Number(bounds[1]) : Math.max(size - Number(bounds[2]), 0);
    const end = bounds[1] && bounds[2] ? Math.min(Number(bounds[2]), size - 1) : size - 1;
    if (start <= end && start < size) {
      headers.set("Content-Range", `bytes ${start}-${end}/${size}`);
      headers.set("Content-Length", String(end - start + 1));
      return new Response(video.subarray(start, end + 1), { status: 206, headers });
    }
  }

  headers.set("Content-Range", `bytes */${size}`);
  return new Response(null, { status: 416, headers });
}

export async function GET(request: Request, context: { params: Promise<{ asset: string }> }) {
  if (!(await canUseLocalWorkbench())) return new Response(null, { status: 404 });

  const { asset } = await context.params;
  const reviewImage = /^review-(page|image)-[a-z0-9-]+\.webp$/.test(asset);
  const translationImage = /^translation-page-\d{1,2}\.webp$/.test(asset);
  const reviewMotion = /^review-motion-[a-z0-9-]+\.(?:mp4|webm)$/.test(asset);
  const motionArchive = /^review-motion-(?:jp-wheel-cold[123]-replacement|br-spin-wheel-ip|br-(?:cold3|feed|scan-feed)-current)\.zip$/.test(asset);
  if (!previewAssets.has(asset) && !reviewImage && !translationImage && !reviewMotion && !motionArchive) return new Response(null, { status: 404 });

  try {
    const path = join(process.cwd(), ".turntable-preview", asset);
    const info = await stat(path);
    const tag = '"' + info.size + '-' + info.mtimeMs + '"';
    const headers = new Headers({
      "Content-Type": reviewMotion ? (asset.endsWith(".webm") ? "video/webm" : "video/mp4") : motionArchive ? "application/zip" : "image/webp",
      "Cache-Control": "private, max-age=900, stale-while-revalidate=3600",
      ETag: tag,
    });
    if (request.headers.get("if-none-match") === tag) return new Response(null, { status: 304, headers });
    const data = await readFile(path);
    if (reviewMotion) return serveVideo(data, request.headers.get("range"), headers);
    return new Response(data, { headers });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    return new Response(null, { status: 404 });
  }
}

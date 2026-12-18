// Run against a local production build after changing the original poster.
// Copy the existing Next.js q=88 responses verbatim so first visits do not
// have to wait for the server encoder. Interactive layers remain untouched.
import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import sharp from "sharp";

const port = Number(process.argv[2] || "3101");
const poster = "/hero-media/iris-portfolio-cover-wide.webp";
const widths = [640, 750, 828, 1080, 1200, 1920, 2048, 3840];
const candidates = [];
await mkdir("public/display", {recursive:true});
for (const w of widths) {
  const query = new URLSearchParams({url: poster, w: String(w), q: "88"});
  const response = await fetch(`http://127.0.0.1:${port}/_next/image?${query}`, {
    headers: {Accept: "image/avif"},
  });
  if (!response.ok || response.headers.get("content-type") !== "image/avif") {
    throw new Error("Start the portfolio production build before caching the cover");
  }
  const bytes = Buffer.from(await response.arrayBuffer());
  const {width} = await sharp(bytes).metadata();
  const hash = createHash("sha256").update(bytes).digest("hex").slice(0, 14);
  const file = "/display/poster-" + hash + ".avif";
  await writeFile("public" + file, bytes);
  candidates.push(file + " " + width + "w");
  console.log(width, bytes.length, file);
}
await writeFile("lib/coverPosters.json", JSON.stringify(candidates, null, 2) + "\n");

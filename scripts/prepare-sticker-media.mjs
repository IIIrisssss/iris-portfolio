// Keep an alternative only when it is smaller and every decoded frame matches.
// Hash the visible RGBA (fully transparent pixels have no visible RGB).
import { createHash } from "node:crypto";
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import sharp from "sharp";
const root = "public/creative/spring-dango-points/stickers/";
const variants = {};
await mkdir("public/display", {recursive:true});
async function digest(buffer) {
  const img = sharp(buffer, {animated:true});
  const { width, pageHeight, pages, delay, loop } = await img.metadata();
  const hash = createHash("sha256").update(JSON.stringify([width, pageHeight, pages, delay, loop]));
  const rgba = await img.ensureAlpha().raw().toBuffer();
  for (let p = 3; p < rgba.length; p += 4) {
    if (!rgba[p]) rgba[p-1] = rgba[p-2] = rgba[p-3] = 0;
  }
  return hash.update(rgba).digest("hex");
}
for (const name of (await readdir(root)).sort()) {
  if (!name.endsWith(".gif")) continue;
  const input = await readFile(root + name);
  const compressed = await sharp(input, { animated:true })
    .webp({lossless:true, effort:3, minSize:true, keepDuplicateFrames:true}).toBuffer();
  if (compressed.length >= input.length || await digest(input) !== await digest(compressed)) {
    console.log(name, "original retained");
    continue;
  }
  const filename = "/display/motion-" + createHash("sha256").update(compressed).digest("hex").slice(0,14) + ".webp";
  await writeFile("public" + filename, compressed);
  variants[name] = filename;
  console.log(name, "identical", input.length, compressed.length);
}
await writeFile("lib/stickerMedia.json", JSON.stringify(variants, null, 2) + "\n");

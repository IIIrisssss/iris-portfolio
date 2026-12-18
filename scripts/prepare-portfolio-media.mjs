// Build display copies only. Source artwork and all motion files stay untouched.
import { createHash } from "node:crypto";
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import sharp from "sharp";

const folderRoot = "public/folders";
const target = "public/display";
await mkdir(target, {recursive: true});
const assets = {};
for (const name of (await readdir(folderRoot, {recursive: true})).sort()) {
  if (!name.endsWith(".png") || (!name.includes("/") && name !== "paperclip.png")) continue;
  const input = await readFile(folderRoot + "/" + name);
  const hash = createHash("sha256").update(input).digest("hex").slice(0, 14);
  const { width } = await sharp(input).metadata();
  const sizes = [];
  const max = name.endsWith("paperclip.png") ? 384 : name.endsWith("kong.png") ? 2048 : 1280;
  for (const w of [112, 176, 256, 352, 448, 544, 672, 864, 1088, 1280, 1600, 2048]) {
    if (w >= width || w > max) break;
    const file = target + "/" + hash + "-" + w + ".webp";
    await sharp(input).resize({width:w}).webp({lossless:true, effort:3}).toFile(file);
    sizes.push(w);
  }
  assets["/folders/" + name] = { hash, width, sizes };
}
await writeFile("lib/folderMedia.json", JSON.stringify(assets, null, 2) + "\n");

// The still stays visible until the original GIF has loaded.
const stickers = "public/creative/spring-dango-points/stickers";
for (const gif of await readdir(stickers)) {
  if (!gif.endsWith(".gif")) continue;
  await sharp(stickers + "/" + gif, { pages: 1 }).webp({lossless:true})
    .toFile(target + "/sticker-" + gif.replace(".gif", ".webp"));
}

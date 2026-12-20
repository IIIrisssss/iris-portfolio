// Homepage previews only. The case studies serve the full Figma exports directly.
import { mkdir } from "node:fs/promises";
import sharp from "sharp";

// Art-directed preview windows in a 1040px wide view of each board.
const covers = {
  looppp: {
    left: [38, 116, 70, 226, 198],
    middle: [37, 497, 110, 361, 291],
    right: [36, 424, 57, 234, 223],
    front: [34, 399, 76, 313, 222],
  },
  "appliance-monsters": {
    left: [28, 338, 300, 298, 280],
    middle: [28, 499, 7, 279, 286],
    right: [31, 685, 237, 104, 111],
    front: [31, 281, 175, 154, 141],
  },
};

for (const [project, cards] of Object.entries(covers)) {
  const target = 'public/folders/' + project;
  await mkdir(target, {recursive: true});
  for (const [name, [frame, x, y, w, h]] of Object.entries(cards)) {
    const image = sharp('public/creative/' + project + '/frame-' + frame + '.jpg');
    const {width} = await image.metadata();
    const px = (value) => Math.round(value * width / 1040);
    await image.extract({left: px(x), top: px(y), width: px(w), height: px(h)})
      .resize({width: name === 'front' ? 680 : 448, withoutEnlargement: true})
      .webp({quality: 94})
      .toFile(target + '/' + name + '.webp');
  }
}

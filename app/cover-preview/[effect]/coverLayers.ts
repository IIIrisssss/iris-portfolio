export const COVER_WIDTH = 1920;
export const COVER_HEIGHT = 1080;
export const COVER_LAYER_PATH = "/hero-media/cover-layers";

// Top-level groups from Figma, in their original stacking order.
// Each bounds entry is [left, top, width, height] in the 1920 × 1080 frame.
export const coverLayers = [
  { id: "wordmark", figmaId: "136:33544", label: "印字", bounds: [67.756, 62.446, 1809.316, 372.574], depth: 0, kind: "background" },
  { id: "ribbon-back", figmaId: "136:33673", label: "后层底座", bounds: [0, 69.208, 1920, 1010.792], depth: -0.44, kind: "background" },
  { id: "ribbon-front", figmaId: "136:33558", label: "前层底座", bounds: [0, 189.337, 1920, 890.663], depth: -0.24, kind: "background" },
  { id: "star-left", figmaId: "136:33584", label: "左侧星芒", bounds: [88.494, 655.574, 102.092, 102.092], depth: 0.31, kind: "star" },
  { id: "star-right", figmaId: "136:33585", label: "右侧星芒", bounds: [1685.93, 252.578, 107.534, 107.534], depth: 0.36, kind: "star" },
  { id: "letter-p", figmaId: "136:33559", label: "蓝色 P", bounds: [171.316, 245.554, 439.29, 371.297], depth: 0.67, kind: "letter" },
  { id: "letter-face", figmaId: "136:33567", label: "粉色表情 O", bounds: [566.232, 358.791, 415.325, 416.658], depth: 0.88, kind: "letter" },
  { id: "letter-f", figmaId: "136:33573", label: "紫色 F", bounds: [273.394, 519.775, 323.836, 359.818], depth: 0.72, kind: "letter" },
  { id: "letter-i", figmaId: "136:33625", label: "绿色 I", bounds: [1090.463, 610.965, 291.995, 282.487], depth: 0.78, kind: "letter" },
  { id: "letter-r", figmaId: "136:33630", label: "紫色 R", bounds: [923.924, 281.701, 363.741, 410.374], depth: 0.75, kind: "letter" },
  { id: "letter-l", figmaId: "136:33638", label: "黑色 L", bounds: [823.276, 627.259, 364.412, 331.102], depth: 0.96, kind: "letter" },
  { id: "letter-t", figmaId: "136:33645", label: "蓝色 T", bounds: [1273.83, 320.862, 369.828, 359.166], depth: 0.65, kind: "letter" },
  { id: "letter-star", figmaId: "136:33652", label: "粉色星形 O", bounds: [1348.811, 511.129, 405.247, 395.249], depth: 0.92, kind: "letter" },
  { id: "letter-ring", figmaId: "136:33661", label: "绿色镂空 O", bounds: [514.092, 718.471, 316.468, 256.999], depth: 1, kind: "letter" },
] as const;

export type CoverLayer = (typeof coverLayers)[number];
export type CoverLetter = Extract<CoverLayer, { kind: "letter" }>;

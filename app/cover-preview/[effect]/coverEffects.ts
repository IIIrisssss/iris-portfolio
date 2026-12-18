export const coverEffects = {
  lift: { name: "字母浮起", instruction: "划过任意字母，它会单独浮起并扫过流光。触屏可以轻点字母。" },
  parallax: { name: "前后景视差", instruction: "在封面上缓慢移动鼠标，或在触屏上轻点不同位置。" },
  peek: { name: "表情彩蛋", instruction: "靠近粉色表情，它会朝你轻轻歪头，旁边的星芒也会回应。触屏可以轻点表情。" },
  ripple: { name: "弹力涟漪", instruction: "点一下任意字母，弹力会从这一枚传到其他字母和两侧星芒。" },
  pull: { name: "果冻拖拽", instruction: "按住一枚字母拖动，周围的字母也会被轻轻带动。松手后会弹回原位。" },
  spell: { name: "拼出 PORTFOLIO", instruction: "跟着发亮的字母依次点击，把散落的字母排成一行。" },
} as const;

export type CoverEffect = keyof typeof coverEffects;

export function isCoverEffect(value: string): value is CoverEffect {
  return Object.hasOwn(coverEffects, value);
}

export const rippleBackgrounds = {
  "ripple-glide": { name: "彩带流光", instruction: "点任意字母，看两层彩带错开接住一道光。" },
  "ripple-depth": { name: "双层视差", instruction: "移动鼠标，或轻点不同位置，看看两层彩带怎么错开。点字母仍会触发涟漪。" },
  "ripple-echo": { name: "彩带回波", instruction: "点任意字母，彩带会接住弹力，先抬起再回落。" },
  "ripple-prism": { name: "折射换色", instruction: "点任意字母，两层彩带会短暂偏向不同的色调，再恢复原色。" },
  "ripple-ink": { name: "底字显影", instruction: "移动鼠标或轻点封面，观察 IRIS’S 在光照处显影。试试点不同位置的字母。" },
  "ripple-print": { name: "双色印痕", instruction: "点任意字母，IRIS’S 会短暂分出一冷一暖两道彩色印痕。" },
} as const;

export type RippleBackground = keyof typeof rippleBackgrounds;

export function isRippleBackground(value: string): value is RippleBackground {
  return Object.hasOwn(rippleBackgrounds, value);
}

import manifest from "@/lib/folderMedia.json";

const variants: Record<string, { hash: string; width: number; sizes: number[] }> = manifest;

// Upper bounds measured across both rows, including perspective and rotation
// at full hover. The two phone cutouts have a large transparent margin.
function fraction(path: string) {
  if (path.endsWith("paperclip.png")) return .31;
  if (path.endsWith("kong.png") && /worldcup|osechi/.test(path)) return 2.18;
  if (path.includes("crowned-cat") && !path.includes("mava/")) return .56;
  if (path.includes("peanut")) return .67;
  if (path.includes("horse-rider") && /mava|manekineko|early-creations/.test(path)) return .78;
  if (/worldcup|figma-assets/.test(path)) return 1;
  return .87;
}

export function FolderImage({ src, className, cardWidth }: {
  src: string;
  className?: string;
  cardWidth: number;
}) {
  if (!cardWidth) return null;
  const path = src.split("?")[0];
  const media = variants[path];
  const widths = media?.sizes.map((w) => `/display/${media.hash}-${w}.webp ${w}w`);
  if (media) widths.push(`${src} ${media.width}w`);
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img alt="" className={className} decoding="async" draggable={false}
      fetchPriority="low"
      sizes={`${Math.ceil(cardWidth * fraction(path) * 1.035)}px`}
      srcSet={widths?.join(", ")} src={src}
      onError={(event) => {
        const image = event.currentTarget;
        if (image.srcset) image.removeAttribute("srcset");
      }}
    />
  );
}

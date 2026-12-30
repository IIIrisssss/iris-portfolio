import Image from "next/image";

export type Asset = {
  id: string;
  title: string;
  size: [width: number, height: number];
  src?: string;
};

export type ArtworkEdit = {
  scale: number;
  x: number;
  y: number;
  replacement?: string;
};

export const defaultEdit: ArtworkEdit = { scale: 100, x: 0, y: 0 };

export const concepts: Asset[] = [
  { id: "concept-1", title: "主视觉方案 01", size: [1528, 3416] },
  { id: "concept-2", title: "主视觉方案 02", size: [1528, 3416] },
  { id: "concept-3", title: "主视觉方案 03", size: [1528, 3416] },
];

export const splitAssets: Asset[] = [
  { id: "split-visual", title: "主视觉", size: [848, 1856] },
  { id: "split-ip", title: "IP", size: [1024, 1024] },
];

export const banner: Asset = { id: "banner", title: "冷启横幅", size: [1456, 720] };
export const recordedConcept = concepts[1];

export const sceneAssets: Asset[] = [
  recordedConcept,
  { id: "feed", title: "沉浸式触点 · 背景", size: [1560, 3380] },
  { id: "task-high", title: "任务页 · 高触达卡", size: [528, 672] },
  { id: "task-card", title: "任务页 · 活动入口", size: [440, 664] },
  banner,
  { id: "cold-1", title: "冷启引导 · 初次", size: [800, 960] },
  { id: "cold-2", title: "冷启引导 · 二次", size: [800, 960] },
  { id: "cold-3", title: "冷启引导 · 三次", size: [800, 960] },
  { id: "guide", title: "引导气泡", size: [1560, 432] },
  { id: "modal", title: "弹窗 · 背景", size: [780, 1688] },
  { id: "share", title: "分享面板 · 背景", size: [1200, 1520] },
  { id: "return-card", title: "回流页 · 主卡片", size: [1336, 1560] },
];

export function assetUrl(id: string) {
  return `/api/turntable-preview/${id}.webp`;
}

export function assetSource(asset: Asset) { return asset.src ?? assetUrl(asset.id); }

export function preload(asset: Asset) {
  return new Promise<void>((resolve, reject) => {
    const image = new window.Image();
    image.onload = () => resolve();
    image.onerror = () => {
      image.onerror = reject;
      window.setTimeout(() => { image.src = assetSource(asset); }, 500);
    };
    image.src = assetSource(asset);
  });
}

export function Artwork({ asset, edit }: { asset: Asset; edit?: ArtworkEdit }) {
  return <Image unoptimized src={edit?.replacement ?? assetSource(asset)} alt={asset.title}
    width={asset.size[0]} height={asset.size[1]}
    onError={event => {
      const image = event.currentTarget;
      const url = image.src;
      if (!url.includes("/api/turntable-preview/") || image.dataset.retry === url) return;
      image.dataset.retry = url;
      window.setTimeout(() => { if (image.isConnected && image.src === url) image.src = url; }, 600);
    }}
    style={edit ? { transform: `translate(${edit.x}%, ${edit.y}%) scale(${edit.scale / 100})` } : undefined} />;
}

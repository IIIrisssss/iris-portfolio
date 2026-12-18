"use client";

import { useEffect, useRef, useState } from "react";
import { useInView, useReducedMotion } from "framer-motion";
import variants from "@/lib/stickerMedia.json";

const motionFiles: Record<string, string> = variants;

// A quick scroll past a sticker should cost only its still. Each alternative
// animation has the same decoded pixels and timing as the original GIF.
export function Sticker({ src, alt, className }: {src:string; alt:string; className:string}) {
  const ref = useRef<HTMLImageElement>(null);
  const visible = useInView(ref);
  const reduced = useReducedMotion();
  const [moving, setMoving] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!visible || reduced) return;
    const id = window.setTimeout(() => setMoving(true), 180);
    return () => {
      window.clearTimeout(id);
      setMoving(false);
    };
  }, [visible, reduced]);
  const file = src.split("/").pop()!;
  const still = "/display/sticker-" + file.replace(".gif", ".webp");
  const motion = motionFiles[file] ?? src;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img ref={ref} className={className} alt={alt} draggable={false}
      src={failed ? src : moving ? motion : still}
      loading="lazy" decoding="async" width={240} height={240}
      fetchPriority="low" onError={() => setFailed(true)} />
  );
}

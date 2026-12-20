import { ScaledCanvas } from "../ScaledCanvas";

import { MavaVideoPlayer } from "./MavaVideoPlayer";

const SECTION_BG =
  "/creative/mava-social-media/sections/section-6-video-design.webp";
const VIDEO_SRC = "/creative/mava-social-media/original-video.mp4";
const VIDEO_POSTER = "/creative/mava-social-media/video-poster.webp";

const DESIGN_W = 1920;
const DESIGN_H = 1456;

export function MavaVideoDesignSection() {
  return (
    <ScaledCanvas
      designWidth={DESIGN_W}
      designHeight={DESIGN_H}
      className="mava-s6"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={SECTION_BG}
        alt="5 · 视频设计 — Video Design section"
        className="mava-s6__bg"
        loading="lazy"
        decoding="async"
      />

      <MavaVideoPlayer src={VIDEO_SRC} poster={VIDEO_POSTER} />
    </ScaledCanvas>
  );
}

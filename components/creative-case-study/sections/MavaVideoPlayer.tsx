"use client";

import { useEffect, useRef, useState } from "react";

type MavaVideoPlayerProps = {
  src: string;
  poster?: string;
};

export function MavaVideoPlayer({ src, poster }: MavaVideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [started, setStarted] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) video.pause();
    });
    const onVisibility = () => { if (document.hidden) video.pause(); };
    document.addEventListener("visibilitychange", onVisibility);
    observer.observe(video);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  async function start() {
    const video = videoRef.current;
    if (!video) return;
    setStarted(true);
    video.controls = true;
    video.focus({preventScroll:true});
    try {
      await video.play();
    } catch {
      // Keep the native controls available for retry and browser errors.
    }
  }

  return (
    <div id="video-design" className="mava-video-player">
      <div className="mava-video-player__surface">
        <video
          ref={videoRef}
          className="mava-video-player__video"
          aria-label="Spring Sakura Collection"
          src={src}
          poster={poster}
          playsInline
          preload="none"
          controls={started}
        />
        {!started && (
          <button type="button" className="mava-video-player__play"
            onClick={start} aria-label="Play video with sound">
            <span className="mava-video-player__play-icon" aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );
}

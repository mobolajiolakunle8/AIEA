"use client";

import React, { useEffect, useRef, useState } from "react";
import Hls from "hls.js";

/** Adaptive HLS playback for signed Mux streams, with native fallback for Safari/iOS. */
export function VideoPlayer({ src, poster, title }: { src: string; poster?: string; title: string }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    setError("");
    let hls: Hls | null = null;

    if (video.canPlayType("application/vnd.apple.mpegurl")) {
      video.src = src;
    } else if (Hls.isSupported()) {
      hls = new Hls({ enableWorker: true });
      hls.loadSource(src);
      hls.attachMedia(video);
      hls.on(Hls.Events.ERROR, (_event, data) => {
        if (data.fatal) setError("Playback was interrupted. Check your connection and try again.");
      });
    } else {
      setError("This browser cannot play HLS video.");
    }

    return () => {
      hls?.destroy();
    };
  }, [src]);

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-black">
      <video
        ref={videoRef}
        controls
        playsInline
        poster={poster}
        title={title}
        controlsList="nodownload"
        className="aspect-video w-full"
      />
      {error && <p className="bg-[#111827] px-4 py-2 text-xs text-amber-300">{error}</p>}
      <p className="bg-[#111827] px-4 py-2 text-[11px] text-slate-300">
        Adaptive HLS streaming · signed playback link valid for 15 minutes
      </p>
    </div>
  );
}

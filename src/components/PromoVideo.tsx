"use client";

import { useRef, useState } from "react";

export function PromoVideo({ brand }: { brand: string }) {
  const video = useRef<HTMLVideoElement>(null);
  const [started, setStarted] = useState(false);
  return (
    <div className="promo">
      <video
        ref={video}
        src="/video/esapia-promo.mp4"
        poster="/video/esapia-promo.jpg"
        width={1600}
        height={900}
        preload="none"
        playsInline
        controls={started}
        onPlay={() => setStarted(true)}
        aria-label={`${brand} in 50 seconds: drop in a data room, see the E&S gaps, edit the draft action plan, review investee evidence with AI and track every deadline. Music only, no speech.`}
      />
      {!started && (
        <button type="button" className="promo-play" onClick={() => { setStarted(true); video.current?.play().catch(() => {}); }}>
          <span className="btn pri"><svg width="14" height="16" viewBox="0 0 14 16" aria-hidden="true"><path d="M0 0l14 8-14 8z" fill="currentColor" /></svg>Watch the video · 50 s</span>
        </button>
      )}
    </div>
  );
}

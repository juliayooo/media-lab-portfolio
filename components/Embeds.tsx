"use client";
import { useState } from "react";

export function YouTube({ id, title }: { id: string; title: string }) {
  const [on, setOn] = useState(false);
  return (
    <div className="embed">
      {on ? (
        <iframe src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`} title={title}
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen" />
      ) : (
        <button onClick={() => setOn(true)} aria-label={`Play ${title}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`https://i.ytimg.com/vi/${id}/hqdefault.jpg`} alt="" loading="lazy" />
          <span className="play mono">▶ Play — {title}</span>
        </button>
      )}
    </div>
  );
}

export function Figma({ src }: { src: string }) {
  return (
    <div className="embed">
      <iframe src={src} loading="lazy" title="Figma presentation" allowFullScreen />
    </div>
  );
}

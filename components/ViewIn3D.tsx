"use client";
import dynamic from "next/dynamic";
import { useState } from "react";

const ObjectViewer = dynamic(() => import("./rooms/ObjectViewer"), { ssr: false });

/** A button that opens the work's 3D model. three.js only loads once someone presses it. */
export default function ViewIn3D({ slug, title, label = "3D", className }: { slug: string; title: string; label?: string; className?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className={className} onClick={() => setOpen(true)} aria-label={`View ${title} in 3D`}>{label}</button>
      {open && <ObjectViewer slug={slug} title={title} onClose={() => setOpen(false)} />}
    </>
  );
}

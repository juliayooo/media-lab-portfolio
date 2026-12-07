"use client";
import ProjectPage from "@/components/ProjectPage";
import { projects } from "@/lib/content";

/** The full project page, shown beside the zoomed-in work. */
export default function RoomDetail({ slug, onBack }: { slug: string; onBack: () => void }) {
  const project = projects.find((p) => p.slug === slug);
  if (!project) return null;
  return (
    <>
      <div className="room-detail-bar"><button className="room-back mono" onClick={onBack}>← Back to room</button></div>
      <ProjectPage p={project} />
    </>
  );
}

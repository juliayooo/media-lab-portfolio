import Image from "next/image";
import Link from "next/link";
import { href, type Project } from "@/lib/content";

export default function ProjectCard({ p, index, priority }: { p: Project; index?: number; priority?: boolean }) {
  return (
    <Link href={href(p)} className="card">
      <div className="card-media">
        {p.cover && (
          <Image src={p.cover} alt={p.title} fill sizes="(max-width: 600px) 100vw, 50vw" priority={priority}
            unoptimized={p.cover.endsWith(".gif")} />
        )}
        {index !== undefined && <span className="card-index mono">{String(index + 1).padStart(2, "0")}</span>}
      </div>
      <div className="card-meta mono">
        <span>{p.dateLabel}</span>
        <span className="muted">{p.materials}</span>
      </div>
      <h3 className="card-title">{p.title}</h3>
      {p.summary && <p className="card-summary">{p.summary.length > 180 ? p.summary.slice(0, 178).trimEnd() + "…" : p.summary}</p>}
      {p.tools && <span className="card-tools mono">{p.tools}</span>}
    </Link>
  );
}

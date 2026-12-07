import Image from "next/image";
import Link from "next/link";
import { href as defaultHref, type Project } from "@/lib/content";
import ViewIn3D from "./ViewIn3D";

export default function ProjectCard({ p, href, index, priority }: { p: Project; href?: string; index?: number; priority?: boolean }) {
  const to = href ?? defaultHref(p);
  return (
    <article className="card">
      <div className="card-media">
        <Link href={to} tabIndex={-1} aria-hidden="true">
          {p.cover && (
            <Image src={p.cover} alt="" fill sizes="(max-width: 600px) 100vw, 50vw" priority={priority}
              unoptimized={p.cover.endsWith(".gif")} />
          )}
        </Link>
        {index !== undefined && <span className="card-index mono">{String(index + 1).padStart(2, "0")}</span>}
        <ViewIn3D slug={p.slug} title={p.title} className="card-3d mono" />
      </div>
      <Link href={to} className="card-link">
        <div className="card-meta mono">
          <span>{p.dateLabel}</span>
          <span className="muted">{p.materials}</span>
        </div>
        <h3 className="card-title">{p.title}</h3>
        {p.summary && <p className="card-summary">{p.summary.length > 180 ? p.summary.slice(0, 178).trimEnd() + "…" : p.summary}</p>}
        {p.tools && <span className="card-tools mono">{p.tools}</span>}
      </Link>
    </article>
  );
}

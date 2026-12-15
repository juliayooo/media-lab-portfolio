import { type Project } from "@/lib/content";
import ProjectBody, { githubLinks, introLinks } from "./ProjectBody";
import Image from "next/image";
import { existsSync } from "node:fs";
import path from "node:path";

/** A still of the work's 3D model, if one was rendered into public/models. */
/** Stills that are not Rhino models (DISEUSE is built from frames of the film), captioned just "Render". */
const notRhino = new Set(["diseuse"]);
const modelStill = (slug: string) => (existsSync(path.join(process.cwd(), "public/models", `${slug}.png`)) ? `/models/${slug}.png` : null);

export default function ProjectPage({ p, note }: { p: Project; note?: { label: string; text: string[] } }) {
  const specs = [
    ["Date", p.dateLabel],
    ["Materials", p.materials],
    ["Tools", p.tools],
  ].filter(([, v]) => v);
  const art = p.section === "art";
  // Header links: the intro row's links, plus every GitHub link on the page, once each.
  const links = [...(art ? introLinks(p.body) : []), ...githubLinks(p.body)]
    .map((l) => (/^github$/i.test(l.label) ? { ...l, label: "GitHub" } : l))
    .filter((l, i, all) => all.findIndex((o) => o.url === l.url) === i);
  const still = modelStill(p.slug);

  return (
    <article className="page">
      <header className="project-hero">
        <h1 className="display">{p.title}</h1>
        <div className="project-intro">
          <div className="project-text">
            {p.summary.split(/\n\s*\n/).map((para, i) => <p key={i} className="lead">{para}</p>)}
            {note && (
              <section className="lab-note" aria-label={`${note.label} statement`}>
                <h2 className="eyebrow mono">{note.label}</h2>
                {note.text.map((t, i) => <p key={i}>{t}</p>)}
              </section>
            )}
          </div>
          <div className="project-side">
          {still && (
            <figure className="model-still">
              <Image src={still} alt={`3D model of ${p.title}`} width={1400} height={1232} sizes="(max-width: 800px) 100vw, 40vw" />
              <figcaption className="mono muted">{notRhino.has(p.slug) ? "RENDER" : "RHINO RENDER"}</figcaption>
            </figure>
          )}
          <dl className="spec mono">
            {specs.map(([k, v]) => (
              <div key={k}><dt>{k}</dt><dd>{v}</dd></div>
            ))}
            {links.length > 0 && (
              <div><dt>Links</dt><dd>{links.map((l) => <a key={l.url} href={l.url} target="_blank" rel="noreferrer" style={{ marginRight: "1rem" }}>{l.label} ↗</a>)}</dd></div>
            )}
          </dl>
          </div>
        </div>
      </header>

      <ProjectBody body={p.body} intro={art ? p.summary : undefined} strip={art ? [] : [p.title, p.dateLabel]} />
    </article>
  );
}

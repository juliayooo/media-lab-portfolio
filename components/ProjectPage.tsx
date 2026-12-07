import { type Project } from "@/lib/content";
import ProjectBody, { introLinks } from "./ProjectBody";

export default function ProjectPage({ p }: { p: Project }) {
  const specs = [
    ["Date", p.dateLabel],
    ["Materials", p.materials],
    ["Tools", p.tools],
  ].filter(([, v]) => v);
  const art = p.section === "art";
  const links = art ? introLinks(p.body) : [];

  return (
    <article className="page">
      <header className="project-hero">
        <h1 className="display">{p.title}</h1>
        <div className="project-intro">
          <p className="lead">{p.summary}</p>
          <dl className="spec mono">
            {specs.map(([k, v]) => (
              <div key={k}><dt>{k}</dt><dd>{v}</dd></div>
            ))}
            {links.length > 0 && (
              <div><dt>Links</dt><dd>{links.map((l) => <a key={l.url} href={l.url} target="_blank" rel="noreferrer" style={{ marginRight: "1rem" }}>{l.label} ↗</a>)}</dd></div>
            )}
          </dl>
        </div>
      </header>

      <ProjectBody body={p.body} intro={art ? p.summary : undefined} strip={art ? [] : [p.title, p.dateLabel]} />
    </article>
  );
}

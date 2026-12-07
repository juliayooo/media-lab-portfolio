import { cv, SITE } from "@/lib/content";

// "Title- City, Country" → ["Title", "City, Country"]
function split(text: string) {
  const i = text.lastIndexOf("- ");
  return i > 0 ? [text.slice(0, i).trim(), text.slice(i + 2).trim()] : [text, ""];
}

/** The CV, with the resume's roles merged in. */
export default function CvContent({ id }: { id?: string }) {
  return (
    <div className="page cv-page" id={id}>
      <header className="cv-head"><h1 className="display">CV</h1><p className="mono cv-resume"><a href={SITE.resume} target="_blank" rel="noreferrer">Download resume (PDF) ↗</a></p></header>
      {cv.map((sec) => (
        <section key={sec.heading} className="cv-section">
          <h2 className="mono">{sec.heading.replace("Exhibition", "Exhibitions")}</h2>
          <ol>
            {sec.entries.map((e, i) => {
              const [title, where] = split(e.text);
              const link = e.links.find((l) => !/^\d{4}$/.test(l.label));
              return (
                <li key={i}>
                  <span className="mono muted">{e.year}</span>
                  <span>
                    {link ? <a href={link.url} target="_blank" rel="noreferrer">{title}</a> : title}
                    {e.detail && <span className="detail">{e.detail}</span>}
                    {e.bullets && <ul className="cv-bullets">{e.bullets.map((b, j) => <li key={j}>{b}</li>)}</ul>}
                    {e.skills && <span className="cv-skills mono">{e.skills}</span>}
                  </span>
                  <span className="where mono">{where}</span>
                </li>
              );
            })}
          </ol>
        </section>
      ))}
    </div>
  );
}

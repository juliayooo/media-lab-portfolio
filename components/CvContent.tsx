import { cv } from "@/lib/content";

// "Title- City, Country" → ["Title", "City, Country"]
function split(text: string) {
  const i = text.lastIndexOf("- ");
  return i > 0 ? [text.slice(0, i).trim(), text.slice(i + 2).trim()] : [text, ""];
}

/** The CV, with the resume's roles merged in. On its own page, and at the end of the About page (with an id, and an h2 title). */
export default function CvContent({ id }: { id?: string }) {
  return (
    <div className="page cv-page" id={id}>
      <header className="cv-head">{id ? <h2 className="display">CV</h2> : <h1 className="display">CV</h1>}</header>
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

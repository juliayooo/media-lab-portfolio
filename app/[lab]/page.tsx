import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Image from "next/image";
import Lightbox from "@/components/Lightbox";
import ProjectCard from "@/components/ProjectCard";
import { getLab, labHref, labProject, LABS } from "@/lib/labs";

type Props = { params: Promise<{ lab: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => LABS.map((l) => ({ lab: l.slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const lab = getLab((await params).lab);
  return lab ? { title: lab.name, description: lab.lead?.split(/\n\s*\n/)[0] } : {};
}

export default async function LabPage({ params }: Props) {
  const lab = getLab((await params).lab);
  if (!lab) notFound();
  let n = 0;
  return (
    <div className="page lab-page">
      <header className="page-head">
        <hgroup className="lab-title">
          <p className="lab-kicker">Selected works for</p>
          <h1 className="display" style={{ fontSize: "var(--fs-display)" }}>{lab.name}</h1>
        </hgroup>
        {lab.lead && (
          <div className={lab.leadLabel ? "lab-statement" : undefined}>
            {lab.leadLabel && <h2 className="eyebrow mono">{lab.leadLabel}</h2>}
            {lab.lead.split(/\n\s*\n/).map((para, i) => <p key={i} className="lead">{para}</p>)}
          </div>
        )}
      </header>

      {lab.visitors && (
        <section className="lab-visitors" aria-label="People with the work">
          <Lightbox>
            <div className="visitor-strip c-zoom">
              {lab.visitors.map((v, i) => (
                <Image key={v.src} src={v.src} alt={v.alt} width={v.w} height={v.h} sizes="(max-width: 800px) 80vw, 40vw"
                  data-full={v.src} data-credit={v.credit} priority={i < 2} unoptimized={v.src.endsWith(".gif")} />
              ))}
            </div>
          </Lightbox>
        </section>
      )}

      {lab.categories.map((c, ci) => {
        const count = c.groups.reduce((s, g) => s + g.works.length, 0);
        return (
          <section key={c.title} className="lab-category" aria-labelledby={`cat-${ci}`}>
            <div className="section-label mono">
              <span id={`cat-${ci}`}>{String(ci + 1).padStart(2, "0")} — {c.title}</span>
              <span className="muted">{count} {count === 1 ? "work" : "works"}</span>
            </div>
            {c.groups.map((g, gi) => (
              <div key={gi} className="lab-group">
                {g.title && (
                  <div className="lab-group-head">
                    <h2 className="display">{g.title}</h2>
                    {g.intro && <div className="lab-group-intro">{g.intro.map((p, i) => <p key={i}>{p}</p>)}</div>}
                  </div>
                )}
                {(g.photos || g.still) && (
                  <Lightbox>
                    <div className="lab-photos c-zoom">
                      {g.photos?.map((ph, i) => (
                        <Image key={ph.src} src={ph.src} alt={ph.alt} width={2400} height={1600} sizes="(max-width: 800px) 100vw, 60vw" data-full={ph.src} priority={i === 0} />
                      ))}
                      {g.still && (
                        <figure className="lab-still">
                          <Image src={g.still.src} alt={g.still.alt} width={1400} height={1400} sizes="(max-width: 800px) 100vw, 40vw" data-full={g.still.src} />
                          <figcaption className="mono muted">RHINO RENDER</figcaption>
                        </figure>
                      )}
                    </div>
                  </Lightbox>
                )}
                <div className="cards">
                  {g.works.map((slug) => {
                    const i = n++;
                    return <ProjectCard key={slug} p={labProject(lab, slug)} href={labHref(lab, slug)} index={i} priority={i < 2} />;
                  })}
                </div>
              </div>
            ))}
          </section>
        );
      })}
    </div>
  );
}

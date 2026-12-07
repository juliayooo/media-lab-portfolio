import Image from "next/image";
import { aboutBio, media } from "@/lib/content";
import { SKILLS } from "@/content/skills";

const IMAGES = [
  { src: "/media/BookScanCenter28.jpg", alt: "Julia Yoo" },
  { src: "/media/spinning-2frames.gif", alt: "Spinning portrait animation" },
  { src: "/media/IMG_0513.JPG", alt: "Illustration of Julia Yoo", caption: "Illustration by A. Glass" },
];

/** The About page: bio and portraits. Also the last stop on the home page, after the rooms. */
export default function AboutContent({ id }: { id?: string }) {
  return (
    <div className={`page about-page${id ? " home-about" : ""}`} id={id}>
      <div className="about">
        <div className="about-text">
          {aboutBio().map((p, i) => <p key={i}>{p}</p>)}
        </div>
        <section className="about-skills" aria-labelledby="skills-heading">
          <h2 id="skills-heading" className="eyebrow mono">Skills &amp; technologies</h2>
          <dl>
            {SKILLS.map((g) => (
              <div key={g.area}>
                <dt className="mono">{g.area}</dt>
                <dd>{g.items.join(" · ")}</dd>
              </div>
            ))}
          </dl>
        </section>
        <div className="about-media">
          {IMAGES.map((im) => {
            const d = media[im.src] ?? { w: 1000, h: 1250 };
            return (
              <figure key={im.src} style={{ margin: 0 }}>
                <Image src={im.src} alt={im.alt} width={d.w} height={d.h} sizes="(max-width: 800px) 100vw, 33vw" unoptimized={im.src.endsWith(".gif")} />
                {im.caption && <figcaption className="mono muted" style={{ marginTop: "0.5rem" }}>{im.caption}</figcaption>}
              </figure>
            );
          })}
        </div>
      </div>
    </div>
  );
}

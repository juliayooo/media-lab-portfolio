import type { Metadata } from "next";
import ProjectCard from "@/components/ProjectCard";
import { byGroup, GROUP_LABEL } from "@/lib/content";

export const metadata: Metadata = { title: "Artistic", description: "Sculptural installations, interactive objects and moving image by Julia Yoo." };

export default function ArtPage() {
  const installs = byGroup("installation");
  const earlier = byGroup("earlier");
  return (
    <div className="page">
      <header className="page-head">
        <span className="eyebrow mono">Artistic</span>
        <h1 className="display" style={{ fontSize: "var(--fs-display)" }}>Installations</h1>
        <p className="lead">
          Sculptural machines and rooms built from Rhino models, CNC-milled ply, waterjet-cut ceramic, printed resin and
          embedded computers, made to be touched, picked up and talked to.
        </p>
      </header>

      <section aria-labelledby="installs">
        <div className="section-label mono"><span id="installs">{GROUP_LABEL.installation}</span><span className="muted">{installs.length} works</span></div>
        <div className="cards">
          {installs.map((p, i) => <ProjectCard key={p.slug} p={p} index={i} priority={i < 2} />)}
        </div>
      </section>

      <section aria-labelledby="earlier" style={{ marginTop: "clamp(4rem, 9vw, 8rem)" }}>
        <div className="section-label mono"><span id="earlier">{GROUP_LABEL.earlier}</span><span className="muted">{earlier.length} works</span></div>
        <div className="cards small">
          {earlier.map((p) => <ProjectCard key={p.slug} p={p} />)}
        </div>
      </section>
    </div>
  );
}

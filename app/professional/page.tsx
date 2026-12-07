import type { Metadata } from "next";
import ProjectCard from "@/components/ProjectCard";
import { byGroup, GROUP_LABEL, SITE, type Group } from "@/lib/content";

export const metadata: Metadata = { title: "Professional", description: "Education, web and design work by Julia Yoo." };

const GROUPS: Group[] = ["education", "web", "design"];

export default function ProfessionalPage() {
  return (
    <div className="page">
      <header className="page-head">
        <span className="eyebrow mono">Professional</span>
        <h1 className="display" style={{ fontSize: "var(--fs-display)" }}>Work</h1>
        <p className="lead">
          Teaching physical computing, building websites and platforms, and designing identities for programs and
          organizations. <a href={SITE.resume} target="_blank" rel="noreferrer" style={{ textDecoration: "underline" }}>Resume ↗</a>
        </p>
      </header>
      {GROUPS.map((g) => (
        <section key={g} style={{ marginBottom: "clamp(3rem, 7vw, 6rem)" }}>
          <div className="section-label mono"><span>{GROUP_LABEL[g]}</span></div>
          <div className="cards">
            {byGroup(g).map((p) => <ProjectCard key={p.slug} p={p} />)}
          </div>
        </section>
      ))}
    </div>
  );
}

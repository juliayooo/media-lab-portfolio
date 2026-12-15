import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import ProjectPage from "@/components/ProjectPage";
import { getLab, labProject, labSlugs, LABS } from "@/lib/labs";

type Props = { params: Promise<{ lab: string; slug: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => LABS.flatMap((lab) => labSlugs(lab).map((slug) => ({ lab: lab.slug, slug })));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lab: l, slug } = await params;
  const lab = getLab(l);
  if (!lab || !labSlugs(lab).includes(slug)) return {};
  const p = labProject(lab, slug);
  return { title: p.title, description: p.summary, openGraph: { images: p.cover ? [p.cover] : [] } };
}

export default async function Page({ params }: Props) {
  const { lab: l, slug } = await params;
  const lab = getLab(l);
  if (!lab || !labSlugs(lab).includes(slug)) notFound();
  const p = labProject(lab, slug);
  const note = lab.notes[slug];
  // The next work in the tab's order; the last one leads to the About page (with the CV below it).
  const slugs = labSlugs(lab);
  const nextSlug = slugs[slugs.indexOf(slug) + 1];
  const next = nextSlug
    ? { href: `/${lab.slug}/${nextSlug}`, title: labProject(lab, nextSlug).title, label: "Next project" }
    : { href: "/about", title: "About", label: "Next" };
  return (
    <>
      <nav className="lab-back page mono" aria-label="Project navigation">
        <Link href={`/${lab.slug}`}>← {lab.name}</Link>
        <Link href={next.href} className="lab-next" aria-label={`${next.label}: ${next.title}`}>Next: {next.title} →</Link>
      </nav>
      <ProjectPage p={p} note={note ? { label: lab.name, text: note } : undefined} />
      <nav className="lab-next-foot page" aria-label={next.label}>
        <Link href={next.href}>
          <span className="mono">{next.label}</span>
          <span className="lab-next-title">{next.title} →</span>
        </Link>
      </nav>
    </>
  );
}

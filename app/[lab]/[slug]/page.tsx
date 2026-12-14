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
  // The next work in the tab's order; the last one leads back to the first.
  const slugs = labSlugs(lab);
  const nextSlug = slugs[(slugs.indexOf(slug) + 1) % slugs.length];
  const next = labProject(lab, nextSlug);
  return (
    <>
      <nav className="lab-back page mono" aria-label="Project navigation">
        <Link href={`/${lab.slug}`}>← {lab.name}</Link>
        <Link href={`/${lab.slug}/${nextSlug}`} className="lab-next" aria-label={`Next project: ${next.title}`}>Next: {next.title} →</Link>
      </nav>
      <ProjectPage p={p} note={note ? { label: lab.name, text: note } : undefined} />
      <nav className="lab-next-foot page" aria-label="Next project">
        <Link href={`/${lab.slug}/${nextSlug}`}>
          <span className="mono">Next project</span>
          <span className="lab-next-title">{next.title} →</span>
        </Link>
      </nav>
    </>
  );
}

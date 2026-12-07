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
  return (
    <>
      <div className="lab-back page mono"><Link href={`/${lab.slug}`}>← {lab.name}</Link></div>
      <ProjectPage p={p} note={note ? { label: lab.name, text: note } : undefined} />
    </>
  );
}

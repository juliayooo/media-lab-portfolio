import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CargoProject } from "@/components/CargoPage";
import { bySection, getProject } from "@/lib/content";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;
export function generateStaticParams() {
  return bySection("professional").map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = getProject("professional", (await params).slug);
  return p ? { title: p.title, description: p.summary, openGraph: { images: p.cover ? [p.cover] : [] } } : {};
}

export default async function Page({ params }: Props) {
  const p = getProject("professional", (await params).slug);
  if (!p) notFound();
  return <CargoProject slug={p.slug} />;
}

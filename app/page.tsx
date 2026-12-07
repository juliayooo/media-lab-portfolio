import Link from "next/link";
import AboutContent from "@/components/AboutContent";
import { CargoHome } from "@/components/CargoPage";
import CvContent from "@/components/CvContent";
import RoomsExperience from "@/components/rooms/RoomsExperience";
import { ROOMS } from "@/lib/rooms";
import { CATEGORIES } from "@/lib/stops";

export default function Home() {
  return (
    <>
      <RoomsExperience rooms={ROOMS} />
      <CargoHome />
      <AboutContent id="about" />
      <section id="index" className="index rooms-index" aria-label="Project index">
        {CATEGORIES.map((c) => (
          <div key={c.category}>
            <h2 className="mono">{c.category}</h2>
            <ol>
              {c.rooms.flatMap((id) => ROOMS.find((r) => r.id === id)!.works).map((w, i) => (
                <li key={w.slug}>
                  <Link href={w.href}>
                    <span className="mono muted">{String(i + 1).padStart(2, "0")}</span>
                    <span className="name">{w.title}</span>
                    <span className="mono muted">{w.date}</span>
                  </Link>
                </li>
              ))}
            </ol>
          </div>
        ))}
      </section>
      <CvContent id="cv" />
    </>
  );
}

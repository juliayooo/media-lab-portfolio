import cargo from "@/content/cargo.json";
import Lightbox from "./Lightbox";

// The 2D site is the Cargo site's own markup, converted by scripts/build-cargo.mjs, with Cargo's header and footer.
const Html = ({ html, className }: { html: string; className?: string }) => <div className={className} dangerouslySetInnerHTML={{ __html: html }} />;

export default function CargoPage({ sections, home = false }: { sections: string[]; home?: boolean }) {
  return (
    <div className={`cargo-page${home ? " cargo-home" : " cargo-project"}`}>
      <Html className="c-header c-body" html={cargo.header} />
      <Lightbox>
        {sections.map((html, i) => <Html key={i} className="c-section c-body" html={html} />)}
      </Lightbox>
      <Html className="c-footer c-body" html={cargo.footer} />
    </div>
  );
}

/** The home page as it is on Cargo: the project grid, the bio and the CV. */
export const CargoHome = () => <CargoPage home sections={cargo.home} />;
export const CargoProject = ({ slug }: { slug: string }) => <CargoPage sections={[(cargo.pages as Record<string, string>)[slug]]} />;

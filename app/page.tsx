import Link from "next/link";
import { LABS } from "@/lib/labs";

/** First screen: a black page where the visitor picks which lab's selected works to view. */
export default function Home() {
  return (
    <div className="landing">
      <p className="landing-kicker mono">View selected works for:</p>
      <nav className="landing-labs" aria-label="Labs">
        {LABS.map((l) => (
          <Link key={l.slug} href={`/${l.slug}`} className="display">{l.name}</Link>
        ))}
      </nav>
    </div>
  );
}

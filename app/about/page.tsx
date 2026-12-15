import type { Metadata } from "next";
import AboutContent from "@/components/AboutContent";
import CvContent from "@/components/CvContent";

export const metadata: Metadata = { title: "About" };

export default function About() {
  // The CV follows the About text, so it can be reached by scrolling as well as from the menu.
  return (
    <>
      <AboutContent />
      <CvContent id="cv" />
    </>
  );
}

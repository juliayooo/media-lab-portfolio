import type { Metadata } from "next";
import CvContent from "@/components/CvContent";

export const metadata: Metadata = { title: "CV" };

export default function CvPage() {
  return <CvContent />;
}

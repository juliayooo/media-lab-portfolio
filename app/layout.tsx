import type { Metadata, Viewport } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import ScrollMemory from "@/components/ScrollMemory";
import { LABS } from "@/lib/labs";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://media-lab-portfolio.vercel.app"),
  title: { default: "Julia Yoo", template: "%s — Julia Yoo" },
  description:
    "Julia Yoo is a multidisciplinary artist from Toronto based in Boston, working across sculptural installation, interactivity, data and computation.",
  openGraph: { title: "Julia Yoo", type: "website", images: ["/media/POLAROID1.jpg"] },
};

export const viewport: Viewport = { themeColor: "#ffffff" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${GeistSans.variable} ${GeistMono.variable}`}>
      <body>
        <ScrollMemory indexPaths={LABS.map((l) => `/${l.slug}`)} />
        <Header />
        <main>{children}</main>
        <Footer />
        <SpeedInsights />
        <Analytics />
      </body>
    </html>
  );
}

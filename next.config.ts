import type { NextConfig } from "next";
import projects from "./content/projects.json";
import tangibleMedia from "./content/labs/tangible-media";

// Only this site, plus the YouTube and Figma embeds and YouTube thumbnails, may load content.
// 'wasm-unsafe-eval' lets the 3D model's decompressor run; inline scripts and styles are needed by Next.js and the 3D labels.
const csp = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://i.ytimg.com",
  "media-src 'self' blob:",
  "font-src 'self' data:",
  "connect-src 'self' blob: data:",
  "frame-src https://www.youtube-nocookie.com https://www.figma.com https://embed.figma.com",
  "worker-src 'self' blob:",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), interest-cohort=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
];

const nextConfig: NextConfig = {
  outputFileTracingRoot: __dirname,
  poweredByHeader: false,
  // Security headers in production only: the dev server needs looser rules for live reloading.
  async headers() {
    if (process.env.NODE_ENV !== "production") return [];
    return [
      { source: "/:path*", headers: securityHeaders },
    ];
  },
  images: {
    remotePatterns: [{ protocol: "https", hostname: "i.ytimg.com" }],
  },
  // Old juliayoo.com and Cargo URLs land on the work's lab page, or on the first lab.
  async redirects() {
    const inLab = new Set(tangibleMedia.categories.flatMap((c) => c.groups.flatMap((g) => g.works)));
    const to = (slug: string) => (inLab.has(slug) ? `/tangible-media/${slug}` : "/tangible-media");
    return [
      ...projects.flatMap((p) => [`/${p.slug}`, `/art/${p.slug}`, `/professional/${p.slug}`].map((source) => ({ source, destination: to(p.slug), permanent: false }))),
      { source: "/tangible-media/video-installation", destination: "/tangible-media/diseuse", permanent: false },
      { source: "/video-installation", destination: "/tangible-media/diseuse", permanent: false },
      { source: "/art/video-installation", destination: "/tangible-media/diseuse", permanent: false },
      { source: "/art", destination: "/tangible-media", permanent: false },
      { source: "/professional", destination: "/tangible-media", permanent: false },
      { source: "/information", destination: "/about", permanent: false },
    ];
  },
};

export default nextConfig;

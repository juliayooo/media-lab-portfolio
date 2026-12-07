import type { NextConfig } from "next";
import projects from "./content/projects.json";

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
  // Keep old Cargo URLs working.
  async redirects() {
    return [
      ...projects.map((p) => ({
        source: `/${p.slug}`,
        destination: `/${p.section}/${p.slug}`,
        permanent: true,
      })),
      { source: "/information", destination: "/about", permanent: true },
      { source: "/all-projects", destination: "/art", permanent: true },
      { source: "/set-a", destination: "/", permanent: true },
    ];
  },
};

export default nextConfig;

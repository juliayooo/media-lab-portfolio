# juliayoo.com: Cargo export (for the Vercel rebuild)

Pulled from https://juliayoo.com (Cargo 3 site `jyooportfolio`) on 2026-11-20.
This folder is **reference material**. The new site will be built next to it.

## What's here

| Path | What it is |
|---|---|
| `projects.json` | The 14 projects in the order they appear on the "All Projects" grid: slug, title, date label, thumbnail(s) |
| `pages/*.md` | Every page's content as Markdown with local image paths. Front-matter has id, title, slug and original URL. `<!-- row -->` / `<!-- column span=N -->` markers keep Cargo's 12-column layout |
| `pages/*.cargo.html` | The original Cargo markup for each page plus its page-level CSS. Every `<media-item>` has a `data-local-src` pointing to the downloaded file |
| `pages/index.json` | Every page with its media list, thumbnail and pin/overlay settings |
| `media/` | All 128 original-resolution files (images, GIFs, MP4s, SVGs, resume PDF, favicon), 279 MB |
| `media-manifest.json` | Cargo media hash mapped to local file, original name, dimensions, mime type and source URL. YouTube embeds are listed here as `type: "embed"` |
| `site-stylesheet.css` | The site-wide Cargo CSS: type styles, colors, spacing |
| `custom-html.html` | Custom HTML/CSS injected sitewide (a sticky tab bar and scroll-fade section styles) |
| `site.json` | Site metadata, fonts, page tree (sets), and Cargo design settings |
| `raw/html/` | Full HTML snapshots of each URL as served |
| `raw/cargo-state-merged.json` | The complete Cargo data dump (all pages merged) |

## Site map

- **Home (`/`)** stacks three pages: Information → All Projects → CV
  - `information`: bio and three images (BookScanCenter28.jpg, spinning-2frames.gif, IMG_0513.JPG "Illustration by A. Glass"). It also had a backdrop: headshot.JPG plus a YouTube video
  - `all-projects`: a 4-column grid of project cards (see `projects.json`)
  - `cv`: education, exhibitions, film festivals, awards, publications and press
- **Header** (pinned, top): "JULIA YOO" on the left. LinkedIn, Instagram and GitHub icons on the right. The desktop and mobile versions are separate.
- **Footer** (pinned, bottom): "JULIA YOO" on the left, "2026" on the right.
- **Project pages** (each has a ← back arrow to home): `edu`, `web`, `polaroid`, `landline`, `rock-and-log`, `clock-and-pond`, `gameboy`, `say-it-back`, `cassi`, `djm`, `theyll-definitely-remember`, `design`, `video-installation`, `mom-and-i`

## External links and embeds

- LinkedIn: https://www.linkedin.com/in/julia-yoo-92a7282b5/
- Instagram: https://www.instagram.com/juliayooart/
- GitHub: https://github.com/juliayooo
- Resume: `media/Julia-Yoo-Resume-2026.pdf`
- YouTube:
  - They'll definitely remember all your efforts: https://youtu.be/TdY1STwlnLc
  - DISEUSE (2024): https://youtu.be/qLia_-oYMNE
  - i could only exist in (2023): https://youtu.be/ZOXxFUA6RCo
- Figma slides embed on `cassi`: https://embed.figma.com/slides/Ct7UqgoG9MgaMKwAVBDGYH/
- `gameboy` video: `media/GAMEGIRL.mp4`

## Design tokens (current site)

- **Fonts:**
  - Terminal Grotesque: body text, `.nav`, `.bio`, `.description`. It's free and open source (Raphaël Bastide / Velvetyne).
  - ABC Diatype Variable, Diatype Semi-Mono and Diatype Mono: headings, captions, `.desdev`. These are **commercial fonts from Dinamo**. Cargo licenses them only for sites hosted on Cargo. To keep using them on Vercel you need a web license from abcdinamo.com. Otherwise pick an alternative such as Inter, Geist or IBM Plex Mono.
  - The custom tab bar uses IBM Plex Mono (free, on Google Fonts).
- **Colors:** white background. Text is black at reduced opacity: 0.85 for headings, 0.75 for body, 0.4 for captions, and 0.15–0.25 for rules and lines.
- **Type scale (desktop):**

  | Style | Size | Line height |
  |---|---|---|
  | nav | 5.55rem | 0.85 |
  | bio | 3.5rem | 0.5 |
  | desdev | 3rem | n/a |
  | h1 | 2.6rem | n/a |
  | description | 1.4rem | n/a |
  | body | 1.2rem | 1.2 |
  | caption | 1rem | n/a |

  On mobile, the scale multiplier is 0.92, body is 0.9rem and bio is 2.35rem.
- **Layout:** 12-column grid with a 1rem gutter and 1rem page padding. Columns stack on mobile.
- **Images:** click-to-zoom lightbox ("quick view") with a #efefef background.

## Rebuild notes

- Cargo uses `--font-scale` inline styles a lot to tweak sizes one element at a time. In the new build those should become a small set of reusable type styles.
- Some photo credits are in captions (A. Vasquez, M. Tavares, A. Glass and others). They are kept in the `.md` files.
- File names were made URL-safe. If two files had the same name, the later one got a hash suffix (for example `IMG_0133-P29308.jpeg`).

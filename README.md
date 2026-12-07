# juliayoo.com

Portfolio site for Julia Yoo, built with Next.js and React Three Fiber. The home page is a 3D floorplan with one row of rooms per category: Professional; Objects (Halmoni, Objects, CASSI); Video (Film, Installations). About and the CV follow the last room. In Rhino the rooms sit side by side; the site moves each into its row, and the CASSI room is a copy of the Installations walls made by the build script.

## Run it locally

```sh
npm install
npm run dev
```

Then open http://localhost:3000.

## Where things live

- `app/`: the site's pages
- `components/rooms/`: the 3D floorplan and rooms
- `lib/rooms.ts`: which works appear in which room
- `lib/stops.ts`: the categories and the order you scroll through them
- `content/`: project, CV and page text
- `public/`: images, video and the 3D model

## Updating the 3D model

The Rhino and STL source files are too large for GitHub and stay on Julia's computer. `ROOM 2.3dm` is kept in this project folder, and `grass3.3dm` in the folder above it. After changing either one, run this from the project folder to regenerate `public/scene/room.glb` and `public/scene/grass.glb`:

```sh
pip install rhino3dm numpy trimesh fast-simplification scipy embreex scikit-image
python scripts/build-room.py
npm run compress-model           # shrinks room.glb about 3x; run after every build-room
python scripts/build-grass.py
python scripts/build-rug.py      # needs pillow
python scripts/build-plates.py   # needs pymupdf and pillow
python scripts/build-pro-assets.py  # needs pillow
```

Photos shown inside the 3D rooms use small copies in `public/scene/tex/photo-*.webp` (1024 px), not the full-size originals in `public/media/`. If you swap one of those photos, make a new small copy too.

## Deploying on Vercel

Import the GitHub repository in Vercel and keep the defaults (framework: Next.js, build command `npm run build`). No environment variables are needed. Then point juliayoo.com at the Vercel project in its Domains settings.

The site sends security headers in production (see `next.config.ts`). If you embed something from a new website, such as a Vimeo video, add that site to the `frame-src` line there or the embed will be blocked.

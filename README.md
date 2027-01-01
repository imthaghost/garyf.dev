# garyf.dev

My site: [garyf.dev](https://garyf.dev). Built with Next.js; every page is static.

```sh
npm install
npm run dev        # http://localhost:3000
npm run build      # then: npm start
npm run typecheck
```

## What's here

| Path | What it is |
| --- | --- |
| `app/` | The pages, one folder each, and the stylesheet in `site.css` |
| `components/` | The parts the pages share, and the interactive ones |
| `content/gists/` | The code listings in the articles |
| `lib/figures/`, `app/figures.css` | The isometric figures. Generated, don't edit by hand |
| `scripts/figures/` | The source of the figures |
| `lib/mountain/` | The 3D mountains on the hobbies page, drawn with three.js |
| `public/terrain/` | Elevation grids and routes for each peak. Generated |
| `data/contributions.json` | A year of GitHub contributions. Generated |

## Regenerating things

```sh
node scripts/figures/build.mjs          # every figure
node scripts/figures/build.mjs rack     # one figure
node scripts/make-terrain.mjs rysy      # terrain for a peak listed in scripts/peaks.json
node scripts/work-contours.mjs          # the contour map on the Cordee card
./scripts/update-contributions.sh       # refresh the contribution graph
```

## Deploying

Dokploy builds the `Dockerfile` and runs the standalone Next.js server on port 3000. The old
`.html` addresses and `www.garyf.dev` are redirected in `next.config.ts`.

![Repobeats analytics](https://repobeats.axiom.co/api/embed/19c24b0f438952a6d2c4f5b2f9fa08c2d331fa2e.svg "Repobeats analytics image")

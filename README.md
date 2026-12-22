# garyf.dev

My site: [garyf.dev](https://garyf.dev). Hand-written HTML, CSS and JavaScript with no framework and no build step for the pages. Open `index.html` in a browser, or serve the folder with any static server.

## What's here

| Path | What it is |
| --- | --- |
| `*.html` | The pages, one file each |
| `css/site.css` | The stylesheet for every page |
| `js/site.js` | Scroll reveals, the contribution graph, the photo deck |
| `js/figures/`, `css/figures.css` | The isometric figures. Generated, don't edit by hand |
| `scripts/figures/` | The source of the figures |
| `js/mountain/` | The 3D mountains on the hobbies page, drawn with three.js |
| `data/terrain/` | Elevation grids and routes for each peak. Generated |
| `data/contributions.js` | A year of GitHub contributions. Generated |

## Regenerating things

```sh
node scripts/figures/build.mjs          # every figure
node scripts/figures/build.mjs rack     # one figure
node scripts/make-terrain.mjs rysy      # terrain for a peak listed in scripts/peaks.json
./scripts/update-contributions.sh       # refresh the contribution graph
```

The scripts need Node 18 or newer and have no dependencies.

![Repobeats analytics](https://repobeats.axiom.co/api/embed/19c24b0f438952a6d2c4f5b2f9fa08c2d331fa2e.svg "Repobeats analytics image")

# garyf.dev

Hi, I'm Gary 👋 This is the code behind my site, [garyf.dev](https://garyf.dev). It's where I keep my projects, my resume, a few articles, and the mountains I've climbed, drawn in 3D.

It's built with [Next.js](https://nextjs.org), React and TypeScript, plus [three.js](https://threejs.org) for the mountains.

## Run it yourself

You'll need Node 20.9 or newer.

```sh
git clone https://github.com/imthaghost/garyf.dev.git
cd garyf.dev
npm install
npm run dev
```

Then open [localhost:3000](http://localhost:3000).

## Find your way around

- `app/` has the pages and styles
- `components/` has the interactive pieces
- `content/` has the code samples from the articles
- `data/` and `public/terrain/` hold my GitHub activity and the mountain data
- `lib/` has the drawings and shared helpers
- `scripts/` has the tools that generate the drawings and data

## Refresh the drawings and data

Some files are generated, so change the script rather than the output:

```sh
./scripts/update-contributions.sh     # my GitHub activity (needs the GitHub CLI)
node scripts/figures/build.mjs        # the isometric drawings
node scripts/make-terrain.mjs rysy    # one mountain from scripts/peaks.json
node scripts/work-contours.mjs        # the contour map on the home page
```

## Deployment

The site runs in Docker on [Dokploy](https://dokploy.com), which deploys every push to `main`. To try the same image locally:

```sh
docker build -t garyf.dev .
docker run -p 3000:3000 garyf.dev
```

## Say hello

Spotted a bug or have a question? [Open an issue](https://github.com/imthaghost/garyf.dev/issues) or email me at [hello@garyf.dev](mailto:hello@garyf.dev).

![Repobeats analytics](https://repobeats.axiom.co/api/embed/19c24b0f438952a6d2c4f5b2f9fa08c2d331fa2e.svg "Repobeats analytics image")

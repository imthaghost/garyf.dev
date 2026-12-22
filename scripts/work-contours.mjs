// Draws the contour map on the Cordee card of the home page: real contours of Rysy,
// cut from data/terrain/rysy.js, with the route from Morskie Oko to the summit.
//
//   node scripts/work-contours.mjs
//
// It rewrites the SVG between the "contours" markers in index.html.
import { readFileSync, writeFileSync } from "node:fs";
import { blur, contour, loadTerrain, sampler } from "./figures/relief.mjs";

const W = 300, H = 160, PAD = 10;          // the drawing, and a margin that hides where rings close
const U0 = 0.34, V0 = 0.43, DU = 0.6, DV = 0.32; // the part of the terrain grid in view
const STEP = 100, INDEX = 500;             // a line every 100 m, a heavier one every 500 m

const terrain = loadTerrain("rysy");
const heightAt = sampler(blur(terrain.metres, terrain.size, 2), terrain.size);
const metresAt = (x, y) => heightAt(U0 + (x / W) * DU, V0 + (y / H) * DV);
const plan = { x: -PAD, y: -PAD, w: W + PAD * 2, d: H + PAD * 2 };
const at = ([u, v]) => [((u - U0) / DU) * W, ((v - V0) / DV) * H];
const n = (value) => String(Math.round(value * 10) / 10);
const line = (points, close) => "M" + points.map(([x, y]) => `${n(x)} ${n(y)}`).join("L") + (close ? "Z" : "");

const thin = [], heavy = [];
for (let level = Math.ceil(terrain.min / STEP) * STEP; level < terrain.max; level += STEP) {
  const rings = contour(metresAt, plan, level, { cell: 2, tolerance: 0.3, crumb: 24 });
  (level % INDEX ? thin : heavy).push(...rings.map((ring) => line(ring, true)));
}
const camps = terrain.camps.map((camp) => at([camp.u, camp.v]));
const dots = camps.slice(0, -1).map(([x, y]) => `<circle class="camp" cx="${n(x)}" cy="${n(y)}" r="2"/>`).join("");
const [sx, sy] = camps[camps.length - 1];

const svg = `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">`
  + `<path class="thin" d="${thin.join("")}"/><path class="heavy" d="${heavy.join("")}"/>`
  + `<path class="route" pathLength="1" d="${line(terrain.route.map(at))}"/>${dots}`
  + `<circle class="summit" cx="${n(sx)}" cy="${n(sy)}" r="3"/></svg>`;

const page = new URL("../index.html", import.meta.url);
const html = readFileSync(page, "utf8");
const marked = /(<!-- contours:start -->)[\s\S]*?(<!-- contours:end -->)/;
if (!marked.test(html)) throw new Error("index.html has no contours markers");
writeFileSync(page, html.replace(marked, `$1${svg}$2`));
console.log(`contours: ${thin.length + heavy.length} rings, ${svg.length} bytes`);

// Party: Cordee as a planning table. At the back stands a layered relief of
// Rysy, cut from the elevation data in data/terrain; at the front, a slide
// rule of dates. Each block is someone's stay. The frame is yours: slide it
// along the fortnight and whoever shares a day with you ropes up behind you
// and climbs the red trail from Morskie Oko. No shared day, no rope.
import { readFileSync } from "node:fs";
import { k, tools, group } from "./lib.mjs";
import { blur, contour, loadTerrain, sampler } from "./relief.mjs";

export const name = "party";
export const width = 640;
export const height = 496;
export const label =
  "A planning table. At the back, a relief model of Rysy in stacked sheets, with two lakes, a hut and a trail to the summit. At the front, a slide rule marked with fourteen days that carries three blocks, the stays of Ania, Mateo and Yuki, and a sliding frame for your own three days. When the frame crosses someone's block, the shared days turn red and that person's peg climbs the trail roped to yours.";

/* The fortnight, in whole days from Monday; `label` is where on the block the name is cut, clear of the frame. The people are invented, as on Cordee's own page. */
const PEOPLE = [
  { name: "Ania", from: 3, days: 4, label: 2.2 },
  { name: "Mateo", from: 5, days: 4, label: 0.25 },
  { name: "Yuki", from: 12, days: 2, label: 0.35 },
];
const FORTNIGHT = 14, STAY = 3;

const BENCH = { x: -100, y: -100, w: 200, d: 218, r: 9 };

/* Relief */
const TRAY = { x: -54, y: -93, w: 138, d: 135, r: 2.5 };
const LAND = { x: -50, y: -89, w: 130, d: 127 };
const U0 = 0.436, V0 = 0.432, KM = 40;               // the crop's corner, and units per kilometre
const LOW = 1380, STEP = 70, SHEET = 3.5, FLOOR = 3; // metres at the first sheet, metres and height per sheet
const terrain = loadTerrain("rysy");
const N = terrain.size;
const perU = terrain.sizeKm * KM;
const smooth = sampler(blur(terrain.metres, N, 2), N);
const toWorld = ([u, v]) => [LAND.x + (u - U0) * perU, LAND.y + (v - V0) * perU];
const metresAt = (x, y) => smooth(U0 + (x - LAND.x) / perU, V0 + (y - LAND.y) / perU);
const sheetTop = (index) => FLOOR + (index + 1) * SHEET;
const levelAt = (x, y) => Math.max(0, Math.floor((metresAt(x, y) - LOW) / STEP));

/* Slide rule */
const DAY = 11.4, RULE_X = -FORTNIGHT * DAY / 2;
const RULE = { x: RULE_X - 11, y: 49, w: FORTNIGHT * DAY + 22, d: 62, r: 3 };
const DECK = 5, BACK = 51.6, HEAD = { y: 99.4, d: 8 }, ROWS = [58, 68.4, 78.8], MINE = 93.2;
const BLOCK = { d: 7, h: 4 };
const BLOCK_Z = DECK + 1, BLOCK_TOP = BLOCK_Z + BLOCK.h;
const FRAME_Z = BLOCK_TOP + 1.2;
const dayX = (day) => RULE_X + day * DAY;

const peakTop = sheetTop(levelAt(...toWorld(terrain.summit)));
const P = k.fitProjection([...k.boxCorners(BENCH, -15, 0), [...toWorld(terrain.summit), peakTop + 14]], width, height, { pad: 20, azimuth: 60, elevation: 33 });
const T = tools(P);
const { S, L, D, slab, cyl, onY, poly, seam } = T;

/** The lake that holds a grid point, as rings on the model: every cell joined to it at its own height. */
function lake([u, v], within) {
  const n0 = Math.round(v * (N - 1)) * N + Math.round(u * (N - 1)), flat = terrain.metres[n0];
  const seen = new Uint8Array(N * N), wet = new Float64Array(N * N), queue = [n0];
  seen[n0] = 1;
  while (queue.length) {
    const at = queue.pop();
    if (Math.abs(terrain.metres[at] - flat) > within) continue;
    wet[at] = 1;
    for (const to of [at - 1, at + 1, at - N, at + N]) if (to >= 0 && to < N * N && !seen[to]) { seen[to] = 1; queue.push(to); }
  }
  const read = sampler(blur(wet, N, 3), N);
  const wetAt = (x, y) => read(U0 + (x - LAND.x) / perU, V0 + (y - LAND.y) / perU);
  const rings = contour(wetAt, LAND, 0.5, { cell: 0.8, tolerance: 0.1, crumb: 20 });
  const levels = rings.flat().map(([x, y]) => levelAt(x, y)).sort((a, b) => a - b);
  return { rings, wetAt, level: levels[Math.floor(levels.length / 2)] };
}
const LAKES = [lake([0.75, 0.66], 4), lake([0.672, 0.57], 9)];

/* The trail, sampled along its length and laid on the sheets it crosses. */
const TRAIL = (() => {
  const points = terrain.route.map(toWorld), dense = [];
  const spline = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3);
  for (let i = 0; i < points.length - 1; i++) {
    const [a, b, c, d] = [points[Math.max(0, i - 1)], points[i], points[i + 1], points[Math.min(points.length - 1, i + 2)]];
    for (let s = 0; s < 14; s++) dense.push([0, 1].map((axis) => spline(a[axis], b[axis], c[axis], d[axis], s / 14)));
  }
  dense.push(points[points.length - 1]);
  // The waypoints are few, so between them the line can cut a lake: walk it round by the east shore, as the path goes.
  for (const point of dense) for (const water of LAKES) while (water.wetAt(point[0] + 2.4, point[1]) > 0.35 || water.wetAt(...point) > 0.05) point[0] -= 0.4;
  for (let pass = 0; pass < 6; pass++) for (let i = 1; i < dense.length - 1; i++) dense[i] = [0, 1].map((axis) => (dense[i - 1][axis] + 2 * dense[i][axis] + dense[i + 1][axis]) / 4);
  // Only ever up: a dip smaller than one sheet is the data's, not the trail's.
  let level = 0;
  return dense.map(([x, y]) => { level = Math.max(level, levelAt(x, y)); return [x, y, sheetTop(level)].map((n) => Math.round(n * 100) / 100); });
})();
function relief() {
  const out = [slab(TRAY, 0, FLOOR, { inner: seam(TRAY, 1.4) }, 4, 0.5)];
  const inWater = (ring, z) => ring.map((points) => {
    const d = k.onTop(points, z, P, true);
    return `<path class="iso-water" d="${d}"/>` + L(d, { tone: "mid" });
  }).join("");
  let sheets = 0;
  for (let index = 0; ; index++) {
    const rings = index === 0
      ? [k.ringOf({ ...LAND, r: 0 }, 1)]
      : contour(metresAt, LAND, LOW + index * STEP);
    if (!rings.length) break;
    sheets++;
    for (const ring of rings) {
      const paths = k.extrude(ring, sheetTop(index - 1), SHEET, P, { convex: false });
      const shades = paths.shades.map((d, shade) => (d ? `<path class="iso-shade" data-shade="${shade}" d="${d}"/>` : "")).join("");
      // Walls and their feet first, then the sheet's top over them: a lobe in front hides the cove behind it.
      out.push(`<g class="iso-solid" data-seamless="">${shades}${L(paths.outline, { tone: "lo" })}<path class="iso-top" d="${paths.top}"/><path class="iso-line iso-edge" data-tone="${index % 5 === 0 ? "mid" : "lo"}" d="${paths.top}"/></g>`);
    }
    for (const water of LAKES) if (water.level === index) out.push(inWater(water.rings, sheetTop(index)));
  }
  console.log(`party: ${sheets} sheets, lakes on ${LAKES.map((water) => `${water.level} (${water.rings.length})`)}, summit sheet ${levelAt(...toWorld(terrain.summit))}, trail ${TRAIL[0][2]} to ${TRAIL.at(-1)[2]}`);
  return out.join("");
}


/* The pieces on the relief */
const faceOf = (points, shade) => `<path class="iso-shade" data-shade="${shade}" d="${poly(points)}"/>`;
const TOPMOST = TRAIL.at(-1), HEAD_OF_TRAIL = TRAIL[0];

function hut(x, y, z) {
  const w = 7, d = 4.6, h = 2.8, up = 2.6, over = 0.7;
  const out = [slab({ x: x - 1, y: y - 1, w: w + 2, d: d + 2, r: 0.5 }, z, 0.6, { tone: "lo" })];
  out.push(slab({ x, y, w, d, r: 0 }, z + 0.6, h, { crease: "none", tone: "mid" }));
  const base = z + 0.6 + h, eave = base - 0.3, ridge = base + up, mid = y + d / 2;
  const gable = [[x + w, y, base], [x + w, y + d, base], [x + w, mid, ridge - 0.4]];
  const near = [[x - over, y + d + over, eave - 0.4], [x + w + over, y + d + over, eave - 0.4], [x + w + over, mid, ridge], [x - over, mid, ridge]];
  out.push(faceOf(gable, 1), L(poly(gable), { tone: "mid" }));
  out.push(`<path class="iso-top" d="${poly(near)}"/>`, L(poly(near), { tone: "mid" }));
  const lerp = (a, b, t) => a.map((n, i) => n + (b[i] - n) * t);
  out.push(L([0.25, 0.5, 0.75].map((t) => k.segment(lerp(near[0], near[1], t), lerp(near[3], near[2], t), P)).join(""), { tone: "faint" }));
  out.push(L(onY(y + d, x + 0.9, x + 2.1, z + 0.6, z + 2.5) + onY(y + d, x + 3.2, x + 4.2, z + 1.4, z + 2.3) + onY(y + d, x + 5.1, x + 6.1, z + 1.4, z + 2.3), { tone: "lo" }));
  return out.join("");
}

/** The summit post, with a red trail's waymark on it: white, red, white. */
function summitPost() {
  const x = TOPMOST[0] - 6.4, y = TOPMOST[1] + 2.6, z = sheetTop(levelAt(x, y)), sign = TOPMOST[2] + 7;
  const out = [slab({ x: x - 0.6, y: y - 0.6, w: 1.2, d: 1.2, r: 0.1 }, z, sign + 6 - z, { crease: "none" }, 1)];
  const board = { x: x - 3.4, y: y + 0.6, w: 6.8, d: 0.7, r: 0 };
  out.push(slab(board, sign, 5.4, { crease: "none", tone: "hi" }, 1));
  out.push(`<path class="iso-red" d="${onY(board.y + board.d, board.x, board.x + board.w, sign + 1.8, sign + 3.6)}"/>`);
  return out.join("");
}

/* The altitude gauge: one tick to a sheet, a pointer at the height of your peg. */
const GAUGE = { x: -84, y: 24, w: 8, d: 5, r: 0.6 };
const GAUGE_FOOT = 3, GAUGE_TOP = TOPMOST[2] + 5;
function gauge() {
  const out = [slab({ x: GAUGE.x - 5, y: GAUGE.y - 5, w: 18, d: 17, r: 2 }, 0, GAUGE_FOOT, { inner: seam({ x: GAUGE.x - 5, y: GAUGE.y - 5, w: 18, d: 17, r: 2 }, 1.4) }, 4, 0.5)];
  out.push(T.screws([[GAUGE.x - 2.4, GAUGE.y + 9], [GAUGE.x + 10.4, GAUGE.y + 9]], GAUGE_FOOT, 1));
  out.push(slab(GAUGE, GAUGE_FOOT, GAUGE_TOP - GAUGE_FOOT, {}, 2, 0.4));
  const face = GAUGE.y + GAUGE.d, side = GAUGE.x + GAUGE.w - 0.6;
  let minor = "", major = "";
  for (let i = 0; sheetTop(i) <= TOPMOST[2] + 0.01; i++) {
    const line = k.segment([side, face, sheetTop(i)], [side - (i % 5 ? 2.2 : 4), face, sheetTop(i)], P);
    i % 5 ? (minor += line) : (major += line);
  }
  out.push(L(minor + k.segment([side, face, GAUGE_FOOT], [side, face, GAUGE_TOP], P), { tone: "lo" }), L(major, { tone: "mid", free: "end" }));
  const pointer = slab({ x: GAUGE.x - 1.4, y: face, w: GAUGE.w + 2.8, d: 2.2, r: 0.4 }, -1.3, 2.6, { lit: true, crease: "lo" }, 2, 0.3)
    + D([[GAUGE.x + GAUGE.w / 2, face + 2.2, 0]], { size: 0.7, tone: "hi" });
  out.push(group("pointer", pointer, k.translateAlong(P, [0, 0, HEAD_OF_TRAIL[2]])));
  return out.join("");
}

/* A compass let into the bench, set to the model's own north. */
const viewFrom = JSON.parse(readFileSync(new URL("../peaks.json", import.meta.url), "utf8")).rysy.viewFrom ?? 139;
function compass() {
  const x = -84, y = -80, r = 10.5, turn = ((viewFrom - 139) * Math.PI) / 180, north = [-Math.sin(turn), -Math.cos(turn)], z = 4;
  const out = [cyl(x, y, r + 1.6, 0, 1.2, { tone: "lo" }, 48), S(k.cylinder(x, y, r, 1.2, z - 1.2, P, 56, 0.6), { tone: "mid" })];
  out.push(L(k.knurl(x, y, r, 1.2, z - 0.6, 60, P), { tone: "faint" }), L(k.ring(x, y, r - 1.6, z, P, 48), { tone: "lo" }));
  const ticks = k.radialTicks(x, y, r - 1.6, 36, 9, z, [1.1, 2.4], P, Math.atan2(north[1], north[0]));
  out.push(L(ticks.minor, { tone: "lo" }), L(ticks.major, { tone: "mid" }));
  const [nx, ny] = north, tip = (s, side) => [x + nx * s - ny * side, y + ny * s + nx * side, z];
  out.push(`<path class="iso-red" d="${poly([tip(6.6, 0), tip(0, 1.5), tip(0, -1.5)])}"/>`);
  out.push(L(poly([tip(-6.6, 0), tip(0, 1.5), tip(0, -1.5)]), { tone: "mid" }), D([[x, y, z]], { size: 0.8, tone: "hi" }));
  return out.join("");
}

/* A climber: a turned peg with a round head. Built at the origin and carried along the trail. */
const PEG = 8.2;
function peg(mine) {
  const style = { lit: mine, tone: mine ? "hi" : "mid", crease: "lo" };
  const [cx, cy] = k.iso([0, 0, PEG], P), r = 2.1 * P.scale;
  const round = (radius, from = 0, span = 360, ox = 0, oy = 0) => k.pathOf(Array.from({ length: 25 }, (_, i) => { const a = ((from + (span * i) / 24) * Math.PI) / 180; return [cx + ox + radius * Math.cos(a), cy + oy + radius * Math.sin(a)]; }), span === 360);
  return cyl(0, 0, 2.7, 0, 1.1, style, 22) + cyl(0, 0, 1.55, 1.1, 5.6, { ...style, crease: "none" }, 18)
    + `<g class="iso-solid"${mine ? ' data-lit=""' : ""}><path class="iso-shade" data-shade="1" d="${round(r)}"/><path class="iso-top" d="${round(r * 0.74, 0, 360, -r * 0.14, -r * 0.16)}"/><path class="iso-line iso-edge" data-tone="${mine ? "hi" : "mid"}" d="${round(r)}"/></g>`;
}

/* The slide rule */
const WEEK = ["M", "T", "W", "T", "F", "S", "S"];
function rule() {
  const out = [S(k.slabOf(RULE, 0, DECK, P, 5, 0.9), { tone: "mid", inner: seam(RULE, 1.4, 5) })];
  out.push(T.screws(k.corners(RULE, 4.4), DECK, 1.3));
  const x0 = RULE_X, x1 = RULE_X + FORTNIGHT * DAY;
  // The rear rail the frame's back shoe runs on.
  out.push(slab({ x: x0 - 3, y: BACK - 1, w: x1 - x0 + 6, d: 2, r: 0.4 }, DECK, 1, { tone: "lo" }));
  const strip = { x: x0, y: HEAD.y, w: x1 - x0, d: HEAD.d, r: 0.4 };
  out.push(slab(strip, DECK, 0.6, { tone: "mid", crease: "lo" }));
  let cells = "";
  for (let day = 1; day < FORTNIGHT; day++) cells += k.lineOnTop([dayX(day), strip.y], [dayX(day), strip.y + strip.d], DECK + 0.6, P);
  out.push(L(cells, { tone: "lo" }));
  for (let day = 0; day < FORTNIGHT; day++) out.push(k.faceTextSvg(k.topMatrix([dayX(day + 0.5), strip.y + strip.d / 2 + 1.7], DECK + 0.6, P, "x"), WEEK[day % 7], { size: 4.8, tone: day % 7 > 4 ? "hi" : "mid", anchor: "middle" }));
  for (const y of [...ROWS, MINE]) {
    out.push(slab({ x: x0 - 3, y: y - 1.4, w: x1 - x0 + 6, d: 2.8, r: 0.4 }, DECK, 1, { tone: "lo" }));
    for (const x of [x0 - 5.6, x1 + 3]) out.push(slab({ x, y: y - 2.4, w: 2.6, d: 4.8, r: 0.5 }, DECK, 2.6));
  }
  return out.join("");
}

function block({ name, from, days, label }, y) {
  const plan = { x: dayX(from) + 0.4, y: y - BLOCK.d / 2, w: days * DAY - 0.8, d: BLOCK.d, r: 0.8 }, front = plan.y + plan.d;
  const out = [S(k.slabOf(plan, BLOCK_Z, BLOCK.h, P, 3, 0.4), { tone: "hi", crease: "lo" })];
  out.push(`<path data-part="shared" class="iso-red" d=""/>`);
  let days_ = "";
  for (let day = 1; day < days; day++) days_ += k.segment([dayX(from + day), front, BLOCK_Z], [dayX(from + day), front, BLOCK_TOP], P);
  out.push(L(days_, { tone: "lo" }));
  out.push(k.faceTextSvg(k.topMatrix([dayX(from + label), y + 1.7], BLOCK_TOP, P, "x"), name, { size: 4.9, tone: "hi" }));
  return out.join("");
}

const SPAN = STAY * DAY;
/** Your frame, built with its first day at x = 0. The back shoe stands behind the blocks, the rest spans over them. */
function shoe() {
  return slab({ x: 0, y: BACK - 1.2, w: SPAN, d: 2.4, r: 0.6 }, DECK + 1, FRAME_Z - DECK - 1, { tone: "mid" });
}
function frame() {
  const carriage = { x: 0, y: MINE - 4.4, w: SPAN, d: 8.8, r: 1.2 }, front = carriage.y + carriage.d, top = DECK + 3.6;
  const out = [S(k.slabOf(carriage, DECK + 1, top - DECK - 1, P, 4, 0.5), { lit: true, crease: "lo" })];
  // Two rods, from the shoe over the blocks to a post at each end of the carriage. The carriage sits low, so the row behind it shows.
  for (const x of [0.4, SPAN - 2]) {
    out.push(slab({ x, y: carriage.y + 0.6, w: 1.6, d: 2.2, r: 0.3 }, top, FRAME_Z - top, { lit: true, crease: "none" }, 1));
    out.push(slab({ x, y: BACK - 1.2, w: 1.6, d: carriage.y - BACK + 4, r: 0.3 }, FRAME_Z, 1.4, { lit: true, crease: "none" }, 1));
  }
  out.push(L([1, 2].map((day) => k.segment([day * DAY, front, DECK + 1], [day * DAY, front, top], P)).join(""), { tone: "lo" }));
  out.push(k.faceTextSvg(k.topMatrix([4, MINE + 1.7], top, P, "x"), "You", { size: 4.9, tone: "hi" }));
  out.push(T.knob(SPAN - 7, MINE + 0.6, 2.6, top, 2.4, [0.7, 0.7]));
  return out.join("");
}

/* Where the four pegs wait: on the flat by the hut, before the trail. */
const WAIT = [[44, 18], [39.6, 22], [45.2, 24.4], [41, 27.6]];

export function svg() {
  return [
    T.bench(BENCH), compass(), T.label({ x: -94, y: -40, w: 26, d: 11 }, 0),
    relief(), summitPost(),
    `<path class="iso-line iso-trail" data-tone="red" data-free="" d="${k.pathOf(k.pointsAt(TRAIL, P))}"/>`,
    `<path data-part="climbed" class="iso-line iso-climbed" data-tone="red" data-free="" d=""/>`,
    `<path data-part="rope" class="iso-line iso-rope" data-tone="lit" data-free="" d=""/>`,
    `<g data-part="pegs">${[0, 1, 2, 3].map((i) => group("peg", peg(i === 0))).join("")}</g>`,
    hut(33.6, 31.4, sheetTop(0)), gauge(), rule(),
    group("shoe", shoe()),
    ...PEOPLE.map((person, i) => group("block", block(person, ROWS[i]))),
    group("frame", frame()),
  ];
}

export const consts = {
  P, PEOPLE, FORTNIGHT, STAY, DAY, RULE_X, TRAIL, WAIT, ROWS, MINE, HALF: BLOCK.d / 2, BLOCK_Z, BLOCK_TOP, FRAME_Z, GROUND: sheetTop(0),
};

export function live(K, F, C) {
  const { P, PEOPLE, TRAIL, DAY, STAY } = C;
  const LAST = C.FORTNIGHT - STAY, WEEK = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const TOUR = [4, 9, 11, 7, 1, 2], DWELL = 6.2, GAP = 0.13, PACE = 0.34;
  const frame = F.part("frame"), shoe = F.part("shoe"), pointer = F.part("pointer"), rope = F.part("rope"), climbed = F.part("climbed");
  const holder = F.part("pegs"), pegs = F.parts("peg"), shared = F.parts("shared");
  const dayX = (day) => C.RULE_X + day * DAY;

  // Distance along the trail, so a peg walks at one pace whatever the waypoints do.
  const reach = [0];
  for (let i = 1; i < TRAIL.length; i++) reach.push(reach[i - 1] + Math.hypot(TRAIL[i][0] - TRAIL[i - 1][0], TRAIL[i][1] - TRAIL[i - 1][1], TRAIL[i][2] - TRAIL[i - 1][2]));
  const whole = reach[reach.length - 1];
  /** The ground at share t of the trail; heights are eased over the sheets' edges. */
  const along = (t) => {
    const want = Math.max(0, Math.min(1, t)) * whole;
    let i = 1;
    while (i < reach.length - 1 && reach[i] < want) i++;
    const f = (want - reach[i - 1]) / (reach[i] - reach[i - 1] || 1);
    return TRAIL[i].map((n, axis) => TRAIL[i - 1][axis] + (n - TRAIL[i - 1][axis]) * f);
  };
  const APPROACH = 0.08;
  const standing = (index, t) => {
    const [x, y, z] = along(t), near = Math.min(1, t / APPROACH), mix = near * near * (3 - 2 * near), [wx, wy] = C.WAIT[index];
    return [wx + (x - wx) * mix, wy + (y - wy) * mix, C.GROUND + (z - C.GROUND) * mix];
  };

  let want = 4, at = 4, told = -1, order = "";
  const place = [0, 0, 0, 0];
  const overlap = (person, start) => Math.max(0, Math.min(person.from + person.days, start + STAY) - Math.max(person.from, start));

  F.stage.setAttribute("role", "slider");
  F.stage.setAttribute("aria-label", "Your three days in the mountains: arrow keys slide them along the fortnight");
  F.stage.setAttribute("aria-valuemin", "0");
  F.stage.setAttribute("aria-valuemax", String(LAST));

  function tick(dt, calm) {
    if (F.touring) want = TOUR[Math.floor(F.clock / DWELL) % TOUR.length];
    at = K.ease(at, want, dt, 0.16, calm);
    const slide = K.translateAlong(P, [dayX(at), 0, 0]);
    frame.setAttribute("transform", slide);
    shoe.setAttribute("transform", slide);

    // The days under the frame, on each block's front face and a band of its top.
    PEOPLE.forEach((person, i) => {
      const x0 = dayX(Math.max(person.from, at)) + 0.4, x1 = dayX(Math.min(person.from + person.days, at + STAY)) - 0.4;
      const y = C.ROWS[i] + C.HALF, pt = (x, py, z) => K.iso([x, py, z], P);
      shared[i].setAttribute("d", x1 > x0 ? K.pathOf([pt(x0, y, C.BLOCK_Z), pt(x1, y, C.BLOCK_Z), pt(x1, y, C.BLOCK_TOP), pt(x1, y - 1.3, C.BLOCK_TOP), pt(x0, y - 1.3, C.BLOCK_TOP), pt(x0, y, C.BLOCK_TOP)], true) : "");
    });

    // Who shares a day with you? They rope up behind you, in the order they arrive in the valley.
    const days = PEOPLE.map((person) => overlap(person, want));
    const party = days.flatMap((n, i) => (n > 0 ? [i + 1] : []));
    let moving = at !== want;
    pegs.forEach((peg, index) => {
      const rank = index === 0 ? (party.length ? 0 : -1) : party.indexOf(index) < 0 ? -1 : party.indexOf(index) + 1;
      const goal = rank < 0 ? 0 : 1 - rank * GAP, gap = goal - place[index];
      const settledSlide = Math.abs(at - want) < 0.4;
      if (calm || Math.abs(gap) < 0.0008) place[index] = goal;
      else {
        moving = true;
        if (settledSlide) place[index] += Math.max(-PACE * 1.5, Math.min(PACE, gap / 0.22)) * dt;
      }
    });
    const spots = place.map((t, index) => standing(index, t));
    pegs.forEach((peg, index) => peg.setAttribute("transform", K.translateAlong(P, spots[index])));
    // Nearer pegs are drawn later.
    const sorted = [0, 1, 2, 3].sort((a, b) => K.depthOf([spots[a][0], spots[a][1], 0], P) - K.depthOf([spots[b][0], spots[b][1], 0], P));
    if (sorted.join() !== order) { order = sorted.join(); sorted.forEach((index) => holder.appendChild(pegs[index])); }
    pointer.setAttribute("transform", K.translateAlong(P, [0, 0, spots[0][2]]));

    const tied = [0, ...party].map((index) => ({ index, t: place[index] })).sort((a, b) => a.t - b.t);
    let line = "";
    if (party.length) {
      const low = tied[0], high = tied[tied.length - 1], waist = (point) => K.iso([point[0], point[1], point[2] + 4.4], P);
      const points = [waist(spots[low.index])];
      for (let t = Math.max(low.t, APPROACH) + 0.012; t < high.t - 0.006; t += 0.012) points.push(waist(along(t)));
      points.push(waist(spots[high.index]));
      line = K.pathOf(points);
    }
    rope.setAttribute("d", line);
    let done = "";
    if (place[0] > 0.004) {
      const points = [];
      for (let t = 0; t < place[0]; t += 0.006) points.push(K.iso(along(t), P));
      points.push(K.iso(along(place[0]), P));
      done = K.pathOf(points);
    }
    climbed.setAttribute("d", done);

    const dates = `${WEEK[want % 7]}–${WEEK[(want + STAY - 1) % 7]}`;
    const mates = party.map((index) => `${PEOPLE[index - 1].name} ${days[index - 1]}d`).join(", ");
    F.say(party.length ? `${dates} · ${mates}` : `${dates} · nobody yet`);
    if (told !== want) {
      told = want;
      F.stage.setAttribute("aria-valuenow", String(want));
      F.stage.setAttribute("aria-valuetext", `${dates}, week ${want < 7 ? 1 : 2}: ${party.length ? party.map((index) => `${PEOPLE[index - 1].name} shares ${days[index - 1]} ${days[index - 1] === 1 ? "day" : "days"}`).join(", ") : "nobody shares these days"}`);
    }
    return moving;
  }

  const choose = (next) => { want = Math.max(0, Math.min(LAST, next)); F.touch(); };
  const follow = (event) => {
    const [x] = K.floorAt(P, F.at(event), C.FRAME_Z);
    // Over the relief the same sideways move still counts: read the day off the screen, along your own row.
    const left = K.iso([dayX(0), C.MINE, C.FRAME_Z], P)[0], right = K.iso([dayX(C.FORTNIGHT), C.MINE, C.FRAME_Z], P)[0];
    const [, y] = K.floorAt(P, F.at(event), C.FRAME_Z);
    const day = y > 46 ? (x - dayX(0)) / DAY : ((F.at(event)[0] - left) / (right - left)) * C.FORTNIGHT;
    choose(Math.round(day - STAY / 2));
  };
  F.stage.addEventListener("pointermove", follow);
  F.stage.addEventListener("pointerdown", follow);
  F.stage.addEventListener("keydown", (event) => {
    const to = { ArrowRight: want + 1, ArrowUp: want + 1, ArrowLeft: want - 1, ArrowDown: want - 1, Home: 0, End: LAST }[event.key];
    if (to === undefined) return;
    event.preventDefault();
    choose(to);
  });
  F.loop(tick);
}

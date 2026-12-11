// Rack: the home page figure. An open-frame rack with four server nodes and
// a switch. The node under the pointer slides out on its rails with its lid
// off, so what a backend runs on is on show: power supply, heatsinks, memory,
// a row of fans and the drive cage.
import { k, tools } from "./lib.mjs";

export const name = "rack";
export const width = 560;
export const height = 520;
export const label =
  "A server rack on a bench: four posts, a plinth and a vented top, holding four server nodes and a network switch. One node slides out toward you on its rails with its lid off, showing a power supply, two finned heatsinks, memory modules, a row of five fans and a cage of four drives.";

const NODES = 4, FANS = 5, BAYS = 4;
const BENCH = { x: -58, y: -56, w: 116, d: 160, r: 8 };
const FRAME = { x: -44, y: -44, w: 88, d: 88, r: 2 };
const PLINTH = 6, FIRST = 8, PITCH = 15, TALL = 14.6, OUT = 50;
const SWITCH = FIRST + NODES * PITCH, CAP = SWITCH + 9;
const BODY = { x: -36, y: -42, w: 72, d: 84 };
const FACE = 43.6;                               // the bezel's front face
const levelOf = (index) => FIRST + index * PITCH;

const P = k.fitProjection([...k.boxCorners(BENCH, -15, 0), [-44, -44, CAP + 5], [44, 44, CAP + 5]], width, height, { pad: 20, azimuth: 56 });
const T = tools(P);
const { S, L, D, slab, cyl, onY, seam } = T;

/** One node's tray and what is in it, built at height 0. Every node is a copy of it. */
function tray() {
  const out = [slab({ ...BODY, r: 0.4 }, 0, 1, { crease: "none" }, 1)];
  out.push(slab({ x: BODY.x, y: BODY.y, w: BODY.w, d: 1.2, r: 0 }, 1, TALL - 1, {}, 1));
  out.push(slab({ x: BODY.x, y: BODY.y, w: 1.2, d: BODY.d, r: 0 }, 1, TALL - 1, {}, 1));
  const parts = [];
  const put = (plan, body) => parts.push({ at: T.depth([plan.x + plan.w / 2, plan.y + plan.d / 2, 0]), body });
  const io = { x: -33, y: -40, w: 22, d: 15, r: 0.6 };
  put(io, slab(io, 1, 7, {}, 2, 0.3) + D([[io.x + 4, io.y + io.d / 2, 8], [io.x + 11, io.y + io.d / 2, 8], [io.x + 18, io.y + io.d / 2, 8]], { size: 0.4 }));
  const psu = { x: 10, y: -40, w: 23, d: 24, r: 0.8 };
  put(psu, slab(psu, 1, 11, {}, 2, 0.4) + L(k.ring(psu.x + 11.5, psu.y + 12, 6.4, 12, P, 28) + k.ring(psu.x + 11.5, psu.y + 12, 2, 12, P, 14), { tone: "lo" })
    + D(k.corners(psu, 2).map(([x, y]) => [x, y, 12]), { size: 0.4 }));
  for (const x of [-29, 7]) {
    const sink = { x, y: -14, w: 22, d: 21, r: 0.5 };
    let fins = "";
    for (let fx = x + 2.2; fx < x + sink.w - 1; fx += 2.2) fins += k.lineOnTop([fx, sink.y], [fx, sink.y + sink.d], 10, P);
    put(sink, slab({ ...sink, x: x - 1.5, w: sink.w + 3, y: sink.y - 1.5, d: sink.d + 3 }, 1, 1.4, { tone: "lo", crease: "none" }, 2)
      + S(k.slabOf(sink, 2.4, 7.6, P, 2), { tone: "hi", crease: "lo", inner: seam(sink, 4.4, 2) }) + L(fins, { tone: "lo" }));
  }
  for (const x of [-4.4, -1.9, 0.6, 3.1]) {
    const dimm = { x, y: -15, w: 1.3, d: 23, r: 0 };
    put(dimm, slab(dimm, 1, 7.4, { crease: "none" }, 1));
  }
  for (let n = 0; n < FANS; n++) {
    const fan = { x: -34 + n * 13.7, y: 10.5, w: 12.4, d: 9.5, r: 1 };
    put(fan, slab(fan, 1, 11.4, {}, 2, 0.3) + L(k.ring(fan.x + 6.2, fan.y + 4.75, 3.7, 12.4, P, 20), { tone: "lo" }) + D([[fan.x + 6.2, fan.y + 4.75, 12.4]], { size: 0.5, tone: "hi" }));
  }
  const cage = { x: -34, y: 24, w: 68, d: 16.6, r: 0.6 };
  let bays = "";
  for (let n = 1; n < BAYS; n++) bays += k.lineOnTop([cage.x + (cage.w / BAYS) * n, cage.y], [cage.x + (cage.w / BAYS) * n, cage.y + cage.d], 11, P);
  put(cage, slab(cage, 1, 10, {}, 2, 0.3) + L(bays, { tone: "lo" })
    + D(Array.from({ length: BAYS }, (_, n) => [cage.x + (cage.w / BAYS) * (n + 0.5), cage.y + 4, 11]), { size: 0.45 }));
  parts.sort((a, b) => a.at - b.at).forEach((part) => out.push(part.body));
  const wall = { x: BODY.x + BODY.w - 1.2, y: BODY.y, w: 1.2, d: BODY.d, r: 0 };
  out.push(slab(wall, 1, TALL - 1, {}, 1));
  out.push(slab({ x: BODY.x + BODY.w, y: BODY.y, w: 0.7, d: BODY.d, r: 0 }, 5.6, 3, { tone: "lo", crease: "none" }, 1));
  out.push(D([-30, -10, 10, 30].map((y) => [BODY.x + BODY.w + 0.7, y, 7.1]), { size: 0.35 }));
  return out.join("");
}

/** A node's front: the bezel with its four drive bays, lights and handles, at the node's own height. */
function bezel(z) {
  const plan = { x: -36.6, y: 42, w: 73.2, d: FACE - 42, r: 0.5 };
  const out = [S(k.slabOf(plan, z, TALL, P, 2), { tone: "hi", crease: "lo" })];
  let bays = "", latches = "";
  for (let n = 0; n < BAYS; n++) {
    const x = -30 + n * 13;
    bays += onY(FACE, x, x + 11.4, z + 3, z + 11.6);
    latches += k.segment([x + 9, FACE, z + 3], [x + 9, FACE, z + 11.6], P);
  }
  out.push(L(bays, { tone: "lo" }), L(latches, { tone: "faint" }));
  out.push(D(Array.from({ length: BAYS }, (_, n) => [-30 + n * 13 + 1.6, FACE, z + 10]), { size: 0.4, tone: "lo" }));
  out.push(L(onY(FACE, 24.4, 33, z + 3, z + 7), { tone: "faint" }));
  out.push(D([[26.4, FACE, z + 10], [29.4, FACE, z + 10]], { size: 0.5, tone: "hi" }));
  for (const x of [-35.6, 33.6]) out.push(slab({ x, y: FACE, w: 2, d: 2.8, r: 0.5 }, z + 3, 8.6, {}, 2));
  return out.join("");
}

function post(x, y, face) {
  const plan = { x, y, w: 5, d: 4, r: 0.4 };
  const out = [slab(plan, PLINTH, CAP - PLINTH, { crease: "none" }, 1)];
  const holes = [];
  for (let z = FIRST + 2.5; z < CAP - 2; z += 5) holes.push(z);
  if (face) out.push(D(holes.map((z) => [x + 2.5, y + 4, z]), { size: 0.4, tone: "lo" }));
  if (x > 0) out.push(D(holes.map((z) => [x + 5, y + 2, z]), { size: 0.4, tone: "lo" }));
  return out.join("");
}

function netswitch() {
  const plan = { x: BODY.x, y: BODY.y, w: BODY.w, d: FACE - BODY.y, r: 0.5 };
  const out = [S(k.slabOf(plan, SWITCH, 7, P, 2), { tone: "mid" })];
  let ports = "";
  const lights = [];
  for (let n = 0; n < 12; n++) {
    const x = -32 + n * 4.6;
    ports += onY(FACE, x, x + 3.2, SWITCH + 1.6, SWITCH + 4.4);
    lights.push([x + 1.6, FACE, SWITCH + 5.6]);
  }
  out.push(L(ports, { tone: "lo" }), D(lights, { size: 0.35, tone: "hi" }));
  out.push(L(onY(FACE, 25, 33, SWITCH + 1.6, SWITCH + 5.4), { tone: "faint" }));
  return out.join("");
}

function cap() {
  const out = [S(k.slabOf(FRAME, CAP, 4, P, 4, 0.8), { tone: "mid", inner: seam(FRAME, CAP + 1.2, 4) })];
  const top = CAP + 4;
  let slots = "";
  for (let n = 0; n < 7; n++) slots += k.planOutline({ x: -30 + n * 9, y: -34, w: 5, d: 30, r: 2 }, top, P, 4);
  out.push(L(slots, { tone: "lo" }));
  for (const x of [-18, 18]) out.push(L(k.ring(x, 22, 9, top, P, 36) + k.ring(x, 22, 2.4, top, P, 14), { tone: "lo" }), D([[x, 22, top]], { size: 0.5 }));
  out.push(T.screws(k.corners(FRAME, 4), top, 1.3));
  return out.join("");
}

export function svg() {
  const out = [`<defs><g id="rack-tray">${tray()}</g></defs>`, T.bench(BENCH)];
  out.push(T.label({ x: 16, y: 82, w: 34, d: 12 }, 0));
  out.push(`<path class="iso-halo" d="${k.haloOf(k.insetPlan(FRAME, 4), 0, 0.1, P)}" style="filter:blur(6px)"/>`);
  for (const [x, y] of T.byDepth(k.corners(FRAME, 7))) out.push(cyl(x, y, 3.4, 0, 1.6, { tone: "lo" }, 16));
  out.push(S(k.slabOf(FRAME, 1.6, PLINTH - 1.6, P, 4, 0.6), { tone: "mid" }));
  out.push(post(-42, -42, false), post(-42, 38, true));
  for (let index = 0; index < NODES; index++) {
    const z = levelOf(index);
    out.push(`<g data-part="node"><use href="#rack-tray" transform="${k.translateAlong(P, [0, 0, z])}"/>${bezel(z)}</g>`);
    // The shelf over each bay stays in the rack, so an empty bay is a clean slot.
    out.push(slab({ x: BODY.x, y: BODY.y, w: BODY.w + 0.7, d: BODY.d, r: 0 }, z + TALL, PITCH - TALL, { crease: "none" }, 1));
    out.push(slab({ x: 36.8, y: -38, w: 0.9, d: 76, r: 0 }, z + 5, 4.2, { crease: "none" }, 1));
  }
  out.push(netswitch());
  out.push(post(37, -42, false), post(37, 38, true));
  out.push(cap());
  return out;
}

export const consts = { P, NODES, FANS, BAYS, OUT, FACES: Array.from({ length: NODES }, (_, index) => [0, FACE, levelOf(index) + TALL / 2]) };

export function live(K, F, C) {
  const { P, NODES, OUT } = C;
  const nodes = F.parts("node"), bezels = nodes.map((node) => node.querySelector(":scope > .iso-solid"));
  const TOUR = [2, -1, 0, -1, 3, -1, 1, -1];
  const out = nodes.map(() => 0);
  let want = -1, lit = -2, told = -2;

  F.stage.setAttribute("role", "slider");
  F.stage.setAttribute("aria-label", "Server rack with four nodes: arrow keys slide a node out on its rails, Escape pushes it back");
  F.stage.setAttribute("aria-valuemin", "0");
  F.stage.setAttribute("aria-valuemax", String(NODES));

  function tick(dt, calm) {
    if (F.touring) want = TOUR[Math.floor(F.clock / 2.3) % TOUR.length];
    let moving = false;
    nodes.forEach((node, index) => {
      const to = index === want ? OUT : 0;
      const next = K.ease(out[index], to, dt, 0.17, calm);
      if (next === out[index] && node.hasAttribute("data-set")) return;
      out[index] = next;
      node.setAttribute("data-set", "");
      next ? node.setAttribute("transform", K.translateAlong(P, [0, next, 0])) : node.removeAttribute("transform");
      if (next !== to) moving = true;
    });
    if (lit !== want) {
      bezels.forEach((bezel, index) => (index === want ? bezel.setAttribute("data-lit", "") : bezel.removeAttribute("data-lit")));
      lit = want;
    }
    const open = want >= 0 && out[want] > OUT * 0.6;
    F.say(want < 0 ? `${NODES} nodes · 1 switch` : open ? `node ${want + 1} · ${C.FANS} fans · ${C.BAYS} drives` : `node ${want + 1} · sliding out`);
    if (told !== want) {
      told = want;
      F.stage.setAttribute("aria-valuenow", String(want + 1));
      F.stage.setAttribute("aria-valuetext", want < 0 ? "All four nodes in the rack" : `Node ${want + 1} of ${NODES} out on its rails`);
    }
    return moving;
  }

  const choose = (next) => { want = next; F.touch(); };
  // The node whose bezel, in the rack or out of it, is nearest the pointer.
  F.stage.addEventListener("pointermove", (event) => {
    const [px, py] = F.at(event);
    let best = -1, least = Infinity;
    C.FACES.forEach(([x, y, z], index) => {
      for (const slide of [0, OUT / 2, OUT]) {
        const [sx, sy] = K.iso([x, y + (index === want ? slide : 0), z], P), gap = Math.hypot((sx - px) * 0.35, sy - py);
        if (gap < least) { least = gap; best = index; }
      }
    });
    choose(best);
  });
  F.stage.addEventListener("pointerleave", () => choose(-1));
  F.stage.addEventListener("keydown", (event) => {
    const top = NODES - 1;
    const to = { ArrowUp: Math.min(top, want + 1), ArrowRight: Math.min(top, want + 1), ArrowDown: Math.max(0, want < 0 ? 0 : want - 1), ArrowLeft: Math.max(0, want < 0 ? 0 : want - 1), Home: 0, End: top, Escape: -1 }[event.key];
    if (to === undefined) return;
    event.preventDefault();
    choose(to);
  });
  F.loop(tick);
}

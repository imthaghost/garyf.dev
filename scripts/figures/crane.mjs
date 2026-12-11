// Crane: a CapRover server as a dock. The deck is the one droplet, the five
// containers on it are the apps the guide deploys, and the gantry over them
// is CapRover itself: it travels to an app, locks on and hoists it.
import { k, tools, group } from "./lib.mjs";

export const name = "crane";
export const width = 600;
export const height = 400;
export const label =
  "A dock with a gantry crane over a low deck that carries five shipping containers in a row: captain, nginx, hello-world, mysql and mongodb. The crane's trolley travels along its girders to one container, lowers its spreader onto it and hoists it off the deck.";

const APPS = ["captain", "nginx", "hello-world", "mysql", "mongodb"];
const SLOTS = [-56, -28, 0, 28, 56];
const DOCK = { x: -124, y: -64, w: 248, d: 128, r: 8 };
const DECK = { x: -78, y: -30, w: 156, d: 60, r: 3 };
const DECK_H = 6;
const BOX = { w: 20, d: 48, h: 20 };
const TOP = DECK_H + BOX.h;      // a container's roof
const CLEAR = TOP + 9;           // the spreader's travelling height
const LIFT = 20;
const LEG_X = 96, LEG_Y = 27, HEAD = 84, GIRDER = 90, RAIL = 96, FRAME = 97.4;
const ROPES = [[-3.2, -3.2], [3.2, -3.2], [-3.2, 3.2], [3.2, 3.2]];
const HEADBLOCK = 5;             // the rope landings, above the spreader's underside

const P = k.fitProjection([...k.boxCorners(DOCK, -15, 0), [-LEG_X, -31, HEAD + 6], [LEG_X, 31, HEAD + 6], [-12, -15, 107], [12, 15, 107]], width, height, { pad: 22 });
const T = tools(P);
const { S, L, D, slab, cyl, onY, seam } = T;

const ropesAt = (x, z) => ROPES.map(([dx, dy]) => k.segment([x + dx, dy, FRAME], [x + dx, dy, z + HEADBLOCK], P)).join("");

function dock() {
  const out = [T.bench(DOCK)];
  for (const x of [-LEG_X, LEG_X]) {
    const rail = { x: x - 2, y: -58, w: 4, d: 116 };
    out.push(slab(rail, 0, 1.5, { tone: "lo" }));
    out.push(L(k.lineOnTop([x, -58], [x, 58], 1.5, P), { tone: "faint" }));
    out.push(D([-50, -25, 0, 25, 50].map((y) => [x + 1.4, y, 1.5]), { size: 0.35, tone: "lo" }));
  }
  out.push(T.label({ x: -72, y: 42, w: 34, d: 12 }, 0));
  for (const x of [-10, 30, 70]) {
    out.push(cyl(x, 50, 2.6, 0, 4.4, {}, 18), cyl(x, 50, 3.6, 4.4, 1.2, {}, 20));
  }
  return out.join("");
}

function deck() {
  const out = [S(k.slabOf(DECK, 0, DECK_H, P, 5, 0.8), { tone: "mid", inner: seam(DECK, 1.4, 5) })];
  const front = DECK.y + DECK.d;
  let vents = "";
  for (let x = 38; x <= 66; x += 4.6) vents += onY(front, x, x + 2.6, 2.4, 4.8);
  out.push(L(vents, { tone: "lo" }));
  out.push(L(onY(front, -70, -62, 2.4, 4.8) + onY(front, -59, -51, 2.4, 4.8), { tone: "lo" }));
  out.push(D([[-45, front, 3.6], [-41.5, front, 3.6]], { size: 0.5, tone: "hi" }));
  SLOTS.forEach((x) => {
    const plan = { x: x - BOX.w / 2 - 1.2, y: -BOX.d / 2 - 1.2, w: BOX.w + 2.4, d: BOX.d + 2.4, r: 1 };
    out.push(L(k.planOutline(plan, DECK_H, P, 2), { tone: "faint" }));
    out.push(D(k.corners(plan, 2.6).map(([px, py]) => [px, py, DECK_H]), { size: 0.4, tone: "lo" }));
  });
  out.push(T.screws(k.corners(DECK, 2.6), DECK_H, 1));
  return out.join("");
}

function container(x) {
  const plan = { x: x - BOX.w / 2, y: -BOX.d / 2, w: BOX.w, d: BOX.d, r: 0.7 };
  const z0 = DECK_H, z1 = TOP, side = x + BOX.w / 2, end = BOX.d / 2;
  const out = [S(k.slabOf(plan, z0, BOX.h, P, 2, 0.5), { tone: "hi", crease: "lo", inner: seam(plan, z0 + 1.6, 2) + seam(plan, z1 - 1.6, 2) })];
  let ribs = "";
  for (let y = -end + 4; y <= end - 4; y += 4) ribs += k.segment([side, y, z0 + 1.6], [side, y, z1 - 1.6], P);
  out.push(L(ribs, { tone: "lo" }));
  // Doors on the end that faces you: a centre seam, two lock rods and their handles.
  out.push(L(k.segment([x, end, z0 + 1.6], [x, end, z1 - 1.6], P), { tone: "mid" }));
  out.push(L([-5.4, -2.6, 2.6, 5.4].map((dx) => k.segment([x + dx, end, z0 + 1.6], [x + dx, end, z1 - 1.6], P)).join(""), { tone: "lo" }));
  out.push(D([-5.4, -2.6, 2.6, 5.4].map((dx) => [x + dx, end, z0 + 8]), { size: 0.45, tone: "hi" }));
  out.push(L(k.planOutline(k.insetPlan(plan, 2.2), z1, P, 2), { tone: "faint" }));
  out.push(D(k.corners(plan, 1.5).map(([px, py]) => [px, py, z1]), { size: 0.45 }));
  return out.join("");
}

function spreader() {
  const frame = { x: -9, y: -22, w: 18, d: 44, r: 1 };
  const out = [slab(frame, 0, 2.2, {}, 3, 0.4)];
  out.push(L(k.planOutline(k.insetPlan(frame, 3.4), 2.2, P, 2), { tone: "faint" }));
  out.push(D(k.corners(frame, 1.9).map(([x, y]) => [x, y, 2.2]), { size: 0.5, tone: "hi" }));
  out.push(slab({ x: -5.6, y: -5.6, w: 11.2, d: 11.2, r: 1.4 }, 2.2, HEADBLOCK - 2.2, {}, 3, 0.4));
  out.push(L(k.ring(0, 0, 2, HEADBLOCK, P, 16), { tone: "lo" }));
  out.push(D(ROPES.map(([x, y]) => [x, y, HEADBLOCK]), { size: 0.5 }));
  return out.join("");
}

function portal(x) {
  const out = [];
  for (const y of [-LEG_Y, LEG_Y]) {
    out.push(slab({ x: x - 4, y: y - 7, w: 8, d: 14, r: 1.4 }, 1.5, 5.5, {}, 3, 0.4));
    out.push(D([[x + 4, y - 3.6, 4], [x + 4, y + 3.6, 4]], { size: 0.55 }));
    out.push(slab({ x: x - 3.4, y: y - 3.4, w: 6.8, d: 6.8, r: 0.8 }, 7, 2.4));
    const leg = { x: x - 2.5, y: y - 2.5, w: 5, d: 5, r: 0.6 };
    out.push(S(k.slabOf(leg, 9.4, HEAD - 9.4, P, 2), { tone: "mid", crease: "none", inner: seam(leg, 34, 2) + seam(leg, 60, 2) }));
    if (y < 0) out.push(slab({ x: x - 1.5, y: -LEG_Y + 2.5, w: 3, d: LEG_Y * 2 - 5, r: 0.4 }, 10.5, 3.2));
  }
  const head = { x: x - 3.5, y: -LEG_Y - 4, w: 7, d: LEG_Y * 2 + 8, r: 0.9 };
  out.push(slab(head, HEAD, GIRDER - HEAD, {}, 3, 0.5));
  return out.join("");
}

function girder(y, front) {
  const plan = { x: -LEG_X - 5, y: y - 2.5, w: LEG_X * 2 + 10, d: 5, r: 0.6 };
  const out = [slab(plan, GIRDER, RAIL - GIRDER, {}, 2, 0.4)];
  out.push(L(k.lineOnTop([plan.x, y], [plan.x + plan.w, y], RAIL, P), { tone: "faint" }));
  if (front) {
    let ribs = "";
    for (let x = -80; x <= 80; x += 16) ribs += k.segment([x, y + 2.5, GIRDER], [x, y + 2.5, RAIL], P);
    out.push(L(ribs, { tone: "faint" }));
  }
  return out.join("");
}

function stops() {
  const out = [];
  for (const y of [-10, 10]) for (const x of [-LEG_X - 3.5, LEG_X + 0.5]) out.push(slab({ x, y: y - 2.5, w: 3, d: 5, r: 0.5 }, RAIL, 3));
  return out.join("");
}

function trolley() {
  const out = [];
  for (const y of [-10, 10]) for (const x of [-8, 8]) out.push(slab({ x: x - 2.2, y: y - 2.5, w: 4.4, d: 5, r: 0.6 }, RAIL, FRAME - RAIL, { crease: "none" }));
  const frame = { x: -12, y: -15, w: 24, d: 30, r: 1.5 };
  out.push(slab(frame, FRAME, 2.8, {}, 4, 0.5));
  const deckZ = FRAME + 2.8;
  out.push(D(k.corners(frame, 2).map(([x, y]) => [x, y, deckZ]), { size: 0.4 }));
  out.push(cyl(7.4, -10, 3, deckZ, 4.6, { inner: L(k.sideArc(7.4, -10, 3, deckZ + 2.3, P, 12), { tone: "faint" }) }, 20), D([[7.4, -10, deckZ + 4.6]], { size: 0.45 }));
  const house = { x: -6, y: -6, w: 12, d: 12, r: 1 };
  out.push(slab(house, deckZ, 6, {}, 3, 0.4));
  out.push(L(k.planOutline(k.insetPlan(house, 2), deckZ + 6, P, 2), { tone: "faint" }), D([[-3, -3, deckZ + 6], [3, 3, deckZ + 6]], { size: 0.4 }));
  const cab = { x: -10.5, y: 7.6, w: 9, d: 6, r: 0.8 };
  out.push(slab(cab, deckZ, 5.4, {}, 3, 0.3));
  out.push(L(onY(cab.y + cab.d, cab.x + 1.4, cab.x + cab.w - 1.4, deckZ + 1.8, deckZ + 4.4), { tone: "lo" }));
  return out.join("");
}

export function svg() {
  const x = SLOTS[2];
  return [
    dock(),
    portal(-LEG_X),
    deck(),
    ...SLOTS.map((at, index) => `<g data-part="box" data-app="${APPS[index]}">${container(at)}</g>`),
    group("spreader", spreader(), k.translateAlong(P, [x, 0, CLEAR])),
    portal(LEG_X),
    girder(-10, false),
    `<path data-part="ropes" class="iso-line" data-tone="mid" d="${ropesAt(x, CLEAR)}"/>`,
    girder(10, true),
    stops(),
    group("trolley", trolley(), k.translateAlong(P, [x, 0, 0])),
  ];
}

export const consts = { P, APPS, SLOTS, TOP, CLEAR, LIFT, FRAME, HEADBLOCK, ROPES, MID: DECK_H + BOX.h / 2 };

export function live(K, F, C) {
  const { P, APPS, SLOTS, TOP, CLEAR, LIFT } = C;
  const boxes = F.parts("box"), spreader = F.part("spreader"), ropes = F.part("ropes"), trolley = F.part("trolley");
  const solids = boxes.map((box) => box.querySelector(".iso-solid"));
  const ropesAt = (x, z) => C.ROPES.map(([dx, dy]) => K.segment([x + dx, dy, C.FRAME], [x + dx, dy, z + C.HEADBLOCK], P)).join("");
  // Ease toward a target at a capped speed, so long travels glide and short ones settle.
  const glide = (value, target, dt, top, calm) => {
    if (calm) return target;
    const gap = target - value, move = Math.max(-top, Math.min(top, gap / 0.11)) * dt;
    return Math.abs(gap) < 0.06 ? target : value + move;
  };
  let want = -1, held = -1, x = SLOTS[2], z = CLEAR, lit = -1, told = null;

  F.stage.setAttribute("role", "slider");
  F.stage.setAttribute("aria-label", "Gantry crane over five app containers: arrow keys choose a container to hoist, Escape sets it down");
  F.stage.setAttribute("aria-valuemin", "0");
  F.stage.setAttribute("aria-valuemax", String(APPS.length));

  function tick(dt, calm) {
    if (F.touring) want = Math.floor(F.clock / 4.4) % APPS.length;
    let toX = x, toZ = z;
    if (held >= 0 && held !== want) { toZ = TOP; if (z === TOP) held = -1; }
    else if (held >= 0) toZ = TOP + LIFT;
    else if (want < 0) toZ = CLEAR;
    else if (x !== SLOTS[want]) { if (z < CLEAR) toZ = CLEAR; else toX = SLOTS[want]; }
    else { toZ = TOP; if (z === TOP) held = want; }
    if (calm) { held = want; x = want < 0 ? x : SLOTS[want]; z = want < 0 ? CLEAR : TOP + LIFT; }
    else { x = glide(x, toX, dt, 90); z = glide(z, toZ, dt, 34); }

    const up = held >= 0 ? z - TOP : 0;
    boxes.forEach((box, index) => {
      const text = index === held && up > 0 ? K.translateAlong(P, [0, 0, up]) : "";
      if (box.getAttribute("transform") !== text) text ? box.setAttribute("transform", text) : box.removeAttribute("transform");
    });
    if (lit !== held) {
      solids.forEach((solid, index) => (index === held ? solid.setAttribute("data-lit", "") : solid.removeAttribute("data-lit")));
      lit = held;
    }
    spreader.setAttribute("transform", K.translateAlong(P, [x, 0, z]));
    trolley.setAttribute("transform", K.translateAlong(P, [x, 0, 0]));
    ropes.setAttribute("d", ropesAt(x, z));

    const settled = x === toX && z === toZ;
    F.say(held >= 0 ? `${APPS[held]} · ${up >= LIFT ? "hoisted" : held === want ? "hoisting" : "setting down"}` : want >= 0 ? `to ${APPS[want]}` : `${APPS.length} apps on one deck`);
    if (told !== want) {
      told = want;
      F.stage.setAttribute("aria-valuenow", String(want + 1));
      F.stage.setAttribute("aria-valuetext", want < 0 ? "All five containers on the deck" : `${APPS[want]} hoisted off the deck`);
    }
    return !settled || (held !== want);
  }

  const choose = (next) => { want = next; F.touch(); };
  F.stage.addEventListener("pointermove", (event) => {
    const [px, py] = F.at(event);
    let best = 0, least = Infinity;
    SLOTS.forEach((slot, index) => {
      const [sx, sy] = K.iso([slot, 0, C.MID], P), gap = Math.hypot(sx - px, sy - py);
      if (gap < least) { least = gap; best = index; }
    });
    choose(best);
  });
  F.stage.addEventListener("pointerleave", () => choose(-1));
  F.stage.addEventListener("keydown", (event) => {
    const last = APPS.length - 1;
    const next = { ArrowRight: Math.min(last, want + 1), ArrowUp: Math.min(last, want + 1), ArrowLeft: Math.max(0, want < 0 ? last : want - 1), ArrowDown: Math.max(0, want < 0 ? last : want - 1), Home: 0, End: last, Escape: -1 }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    choose(next);
  });
  F.loop(tick);
}

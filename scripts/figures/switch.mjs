// Switch: IP rotation as a stepping switch. Nine contact studs on a bakelite
// deck are the exits of a proxy pool; the wiper rests on the one in use. The
// dial beside it is the server's count of requests from that address. When the
// count reaches the limit the coil pulls the pawl, the wiper steps to the next
// stud and the count starts again; after the last stud it flies back to the first.
import { k, tools } from "./lib.mjs";

export const name = "switch";
export const width = 600;
export const height = 400;
export const label =
  "A stepping switch on a bench. A round deck carries nine contact studs in a half circle and a wiper arm on a central spindle with a ratchet wheel, a pawl and a coil behind it. Beside the deck a dial gauge counts requests from zero to five. Each request moves the dial's needle one division; at five the wiper steps to the next stud and the needle falls back to zero.";

const IPS = ["198.51.100.23", "203.0.113.7", "198.51.100.140", "203.0.113.61", "198.51.100.88", "203.0.113.212", "198.51.100.5", "203.0.113.149", "198.51.100.201"];
const LIMIT = 5;
const BENCH = { x: -108, y: -66, w: 224, d: 132, r: 8 };
const C0 = [-36, 0];
const DECK_R = 60, DECK_H = 5, RING = 46, STUD = 9;
const RAD = Math.PI / 180;
const ANGLES = IPS.map((_, index) => (45 + (index - 4) * 20) * RAD);
const BACK = 225 * RAD;
const COIL = [C0[0] + Math.cos(BACK) * 31, C0[1] + Math.sin(BACK) * 31];
const DIAL = { x: 72, y: 12, r: 22, top: 15 };
const SWEEP = [-135 * RAD, 1.5 * Math.PI];

const P = k.fitProjection([...k.boxCorners(BENCH, -15, 0), [COIL[0], COIL[1], 24], [DIAL.x, DIAL.y - DIAL.r, DIAL.top]], width, height, { pad: 22 });
const T = tools(P);
const { S, L, D, slab, cyl } = T;

const around = (angle, r, centre = C0) => [centre[0] + Math.cos(angle) * r, centre[1] + Math.sin(angle) * r];
/** A flat bar lying along a bearing from the centre: its floor outline. */
const bar = (angle, r0, r1, wide, centre = C0) => {
  const c = Math.cos(angle), s = Math.sin(angle), h = wide / 2;
  return [[r0, -h], [r1, -h], [r1, h], [r0, h]].map(([r, n]) => [centre[0] + c * r - s * n, centre[1] + s * r + c * n]);
};

function bench() {
  const out = [T.bench(BENCH)];
  out.push(T.label({ x: -103, y: 50, w: 30, d: 11 }, 0));
  out.push(T.knob(102, 50, 5, 0, 4, [-0.7, -0.7]));
  return out.join("");
}

function deck() {
  const [x, y] = C0;
  const out = [`<path class="iso-halo" d="${k.cylinder(x, y, DECK_R - 4, 0, 0.1, P, 48).fill}" style="filter:blur(5px)"/>`];
  out.push(S(k.cylinder(x, y, DECK_R, 0, DECK_H, P, 96, 1), { tone: "mid", inner: L(k.sideArc(x, y, DECK_R, 1.6, P, 60), { tone: "faint" }) }));
  const ticks = k.radialTicks(x, y, DECK_R - 0.4, 72, 4, DECK_H, [1.6, 2.9], P, 135 * RAD);
  out.push(L(ticks.minor, { tone: "lo" }), L(ticks.major, { tone: "mid" }));
  out.push(L(k.ring(x, y, DECK_R - 6, DECK_H, P, 96), { tone: "faint" }));
  out.push(L(k.ring(x, y, 20, DECK_H, P, 48), { tone: "faint" }));
  return out.join("");
}

function coil() {
  const [x, y] = COIL;
  const out = [slab({ x: x - 9.5, y: y - 9.5, w: 19, d: 19, r: 2 }, DECK_H, 1.4, {}, 3, 0.3)];
  out.push(D([[x - 7, y + 7, DECK_H + 1.4], [x + 7, y - 7, DECK_H + 1.4], [x + 7, y + 7, DECK_H + 1.4]], { size: 0.45 }));
  out.push(cyl(x, y, 7.6, DECK_H + 1.4, 1.2, {}, 32));
  const turns = [9.6, 11.2, 12.8, 14.4, 16].map((z) => k.sideArc(x, y, 6.6, z, P, 20)).join("");
  out.push(S(k.cylinder(x, y, 6.6, DECK_H + 2.6, 10.6, P, 32), { tone: "mid", crease: "none", inner: L(turns, { tone: "faint" }) }));
  out.push(cyl(x, y, 7.6, DECK_H + 13.2, 1.2, {}, 32, 0.3));
  out.push(L(k.ring(x, y, 2.4, DECK_H + 14.4, P, 16), { tone: "lo" }), D([[x, y, DECK_H + 14.4]], { size: 0.55, tone: "hi" }));
  // Two binding posts for the coil's leads.
  for (const side of [-1, 1]) {
    const [px, py] = around(BACK + side * 0.36, 44);
    out.push(cyl(px, py, 1.5, DECK_H, 2.6, {}, 12), D([[px, py, DECK_H + 2.6]], { size: 0.4, tone: "hi" }));
  }
  return out.join("");
}

function pawl() {
  return S(k.extrude(bar(BACK, 14.2, 23.4, 2.8), DECK_H + 2.6, 1.8, P), { tone: "mid" })
    + D([[...around(BACK, 21.4), DECK_H + 4.4]], { size: 0.45 });
}

function spindle() {
  const [x, y] = C0;
  const out = [cyl(x, y, 9, DECK_H, 2, {}, 36)];
  out.push(cyl(x, y, 13, DECK_H + 2, 2.4, { tone: "hi", crease: "lo" }, 48));
  out.push(L(k.knurl(x, y, 13, DECK_H + 2, DECK_H + 4.4, 48, P, 0), { tone: "lo" }));
  out.push(L(k.ring(x, y, 10.4, DECK_H + 4.4, P, 40), { tone: "faint" }));
  out.push(cyl(x, y, 5, DECK_H + 4.4, 0.8, {}, 24));
  return out.join("");
}

function studs() {
  const out = [];
  const order = ANGLES.map((angle, index) => ({ angle, index })).sort((a, b) => T.depth([...around(a.angle, RING), 0]) - T.depth([...around(b.angle, RING), 0]));
  for (const { angle } of order) {
    const [x, y] = around(angle, RING);
    out.push(S(k.extrude(bar(angle, RING + 2.4, RING + 9.6, 3.2), DECK_H, 0.7, P), { tone: "lo", crease: "none" }));
    out.push(D([[...around(angle, RING + 8), DECK_H + 0.7]], { size: 0.4 }));
    out.push(cyl(x, y, 3.6, DECK_H, STUD - DECK_H, { tone: "hi", crease: "lo" }, 22, 0.4));
    const t = [-Math.sin(angle), Math.cos(angle)];
    out.push(L(k.lineOnTop([x - t[0] * 3.3, y - t[1] * 3.3], [x + t[0] * 3.3, y + t[1] * 3.3], STUD, P), { tone: "lo" }));
  }
  return out.join("");
}

function dial() {
  const { x, y, r, top } = DIAL;
  const out = [`<path class="iso-halo" d="${k.cylinder(x, y, r, 0, 0.1, P, 40).fill}" style="filter:blur(5px)"/>`];
  out.push(cyl(x, y, r + 2, 0, 1.6, {}, 64));
  out.push(L(k.ring(x, y, r + 0.4, 1.6, P, 56), { tone: "faint" }));
  out.push(S(k.cylinder(x, y, r, 1.6, top - 1.6, P, 72, 0.8), { tone: "hi", crease: "lo", inner: L(k.sideArc(x, y, r, 5, P, 44) + k.sideArc(x, y, r, top - 3.4, P, 44), { tone: "faint" }) }));
  out.push(L(k.knurl(x, y, r, top - 3.4, top, 92, P, 0), { tone: "lo" }));
  out.push(L(k.ring(x, y, r - 2.2, top, P, 64), { tone: "lo" }));
  const ticks = k.radialTicks(x, y, r - 2.6, LIMIT * 5, 5, top, [1.4, 2.8], P, SWEEP[0], SWEEP[1]);
  out.push(L(ticks.minor, { tone: "lo" }), L(ticks.major, { tone: "mid" }));
  // The limit: a stop pin at the last division.
  const end = SWEEP[0] + SWEEP[1];
  out.push(D([[x + Math.sin(end) * (r - 8), y - Math.cos(end) * (r - 8), top]], { size: 0.9, tone: "hi" }));
  out.push(slab({ x: x + r - 1, y: y - 2.4, w: 5, d: 4.8, r: 1.2 }, 5, 5, {}, 3));
  out.push(cyl(x + r + 6, y, 3.2, 4.4, 6.2, {}, 20), L(k.knurl(x + r + 6, y, 3.2, 4.4, 10.6, 18, P), { tone: "lo" }));
  out.push(L(k.ring(x, y, 1.8, top, P, 16), { tone: "mid" }));
  return out.join("");
}

function link() {
  const to = [DIAL.x - (DIAL.r + 5) * 0.87, DIAL.y + (DIAL.r + 5) * 0.5, 0];
  const from = [...around(Math.atan2(to[1] - C0[1], to[0] - C0[0]), DECK_R + 3), 0];
  return k.wireSvg(k.iso(from, P), k.iso(to, P), { tone: "mid" });
}

/** The pool's terminal strip: one screw terminal for each exit. */
function strip() {
  const plan = { x: 34, y: -58, w: 72, d: 13, r: 1.2 };
  const out = [S(k.slabOf(plan, 0, 6, P, 3, 0.5), { tone: "mid", inner: T.seam(plan, 1.6) })];
  const pitch = plan.w / IPS.length;
  let walls = "";
  for (let n = 1; n < IPS.length; n++) walls += k.lineOnTop([plan.x + pitch * n, plan.y], [plan.x + pitch * n, plan.y + plan.d], 6, P);
  out.push(L(walls, { tone: "faint" }));
  out.push(T.screws(IPS.map((_, n) => [plan.x + pitch * (n + 0.5), plan.y + plan.d / 2]), 6, 1.7));
  return out.join("");
}

export function svg() {
  return [
    bench(),
    strip(),
    deck(),
    coil(),
    `<g data-part="pawl">${pawl()}</g>`,
    spindle(),
    studs(),
    `<g data-part="arm"></g>`,
    cyl(C0[0], C0[1], 4, DECK_H + 6.8, 2.2, {}, 22, 0.4) + D([[C0[0], C0[1], DECK_H + 9]], { size: 0.55, tone: "hi" }),
    link(),
    dial(),
    `<path data-part="needle" class="iso-line" data-tone="lit" data-free="start" style="stroke-width:1.1" d=""/>`,
  ];
}

export const consts = { P, IPS, LIMIT, ANGLES, C0, RING, BACK, DIAL, SWEEP, ARM: DECK_H + 5.2, STUD };

export function live(K, F, C) {
  const { P, IPS, LIMIT, ANGLES, C0, RING, DIAL, SWEEP } = C;
  const arm = F.part("arm"), pawl = F.part("pawl"), needle = F.part("needle");
  const bar = (angle, r0, r1, wide) => {
    const c = Math.cos(angle), s = Math.sin(angle), h = wide / 2;
    return [[r0, -h], [r1, -h], [r1, h], [r0, h]].map(([r, n]) => [C0[0] + c * r - s * n, C0[1] + s * r + c * n]);
  };
  // The wiper is rebuilt at its bearing: a blade from the hub to the stud, and the shoe that rides on the stud.
  const armAt = (angle) => {
    const tip = [C0[0] + Math.cos(angle) * RING, C0[1] + Math.sin(angle) * RING];
    return K.solidSvg(K.extrude(bar(angle, -4.5, RING - 1, 4.6), C.ARM, 1.6, P), { tone: "hi", lit: true, crease: "none" })
      + K.solidSvg(K.cylinder(tip[0], tip[1], 2.7, C.STUD, 3.4, P, 18), { tone: "hi", lit: true });
  };
  const needleAt = (share) => {
    const a = SWEEP[0] + share * SWEEP[1], sx = Math.sin(a), sy = -Math.cos(a);
    return K.lineOnTop([DIAL.x - sx * 3.6, DIAL.y - sy * 3.6], [DIAL.x + sx * (DIAL.r - 5), DIAL.y + sy * (DIAL.r - 5)], DIAL.top + 0.2, P);
  };
  const last = IPS.length - 1;
  let exit = 4, angle = ANGLES[exit], count = 2, shown = count / LIMIT, since = 0, pull = 9, drawn = NaN, read = NaN, told = -1;

  F.stage.setAttribute("role", "slider");
  F.stage.setAttribute("aria-label", "Stepping switch over nine exit addresses: arrow keys move the wiper to another exit");
  F.stage.setAttribute("aria-valuemin", "1");
  F.stage.setAttribute("aria-valuemax", String(IPS.length));

  const rotate = (to) => { exit = to; count = 0; since = 0; pull = 0; };

  function tick(dt, calm) {
    if (!calm) {
      since += dt;
      if (since >= 0.62) {
        since = 0;
        if (count >= LIMIT) rotate(exit === last ? 0 : exit + 1);
        else count += 1;
      }
    }
    pull += dt;
    angle = K.ease(angle, ANGLES[exit], dt, 0.085, calm);
    if (Math.abs(angle - ANGLES[exit]) < 0.002) angle = ANGLES[exit];
    shown = K.ease(shown, count / LIMIT, dt, 0.07, calm);
    if (Math.abs(shown - count / LIMIT) < 0.002) shown = count / LIMIT;
    if (angle !== drawn) { drawn = angle; arm.innerHTML = armAt(angle); }
    if (shown !== read) { read = shown; needle.setAttribute("d", needleAt(shown)); }
    const tug = calm || pull > 0.4 ? 0 : Math.min(1, pull / 0.04) * Math.exp(-Math.max(0, pull - 0.04) / 0.09);
    pawl.setAttribute("transform", K.translateAlong(P, [Math.cos(C.BACK) * -1.6 * tug, Math.sin(C.BACK) * -1.6 * tug, 0]));
    F.say(`${IPS[exit]} · ${count} of ${LIMIT}${count >= LIMIT ? " · blocked" : ""}`);
    if (told !== exit) {
      told = exit;
      F.stage.setAttribute("aria-valuenow", String(exit + 1));
      F.stage.setAttribute("aria-valuetext", `Exit ${exit + 1} of ${IPS.length}, address ${IPS[exit]}`);
    }
    return !calm || angle !== ANGLES[exit] || shown !== count / LIMIT;
  }

  const pick = (to) => { if (to !== exit) rotate(to); F.touch(); };
  F.stage.addEventListener("pointermove", (event) => {
    const [x, y] = K.floorAt(P, F.at(event), C.STUD);
    const r = Math.hypot(x - C0[0], y - C0[1]);
    if (r < 22 || r > 74) return;
    const bearing = Math.atan2(y - C0[1], x - C0[0]);
    let best = -1, least = 0.2;
    ANGLES.forEach((a, index) => {
      const gap = Math.abs(Math.atan2(Math.sin(bearing - a), Math.cos(bearing - a)));
      if (gap < least) { least = gap; best = index; }
    });
    if (best >= 0) pick(best);
  });
  F.stage.addEventListener("keydown", (event) => {
    const to = { ArrowRight: exit === last ? 0 : exit + 1, ArrowUp: exit === last ? 0 : exit + 1, ArrowLeft: exit === 0 ? last : exit - 1, ArrowDown: exit === 0 ? last : exit - 1, Home: 0, End: last }[event.key];
    if (to === undefined) return;
    event.preventDefault();
    pick(to);
  });
  F.loop(tick);
}

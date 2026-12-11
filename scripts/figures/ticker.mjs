// Ticker: the Echo server as a tape machine. A key is a request body
// ({"ticker": "AAPL"}); pressing it puts a mark on the tape, and the tape
// carries it past three guide heads (Recover, Logger, CORS, in the order the
// article registers them) to the printing head, the handler, which stamps the
// answer on the tape before it winds onto the take-up reel.
import { k, tools, group } from "./lib.mjs";

export const name = "ticker";
export const width = 600;
export const height = 380;
export const label =
  "A tape machine on a bench. Three keys at the front are marked AMZN, AAPL and TSLA. A paper tape runs from a supply reel on the left, between three guide heads with pinch rollers, through a printing head with a type wheel and a hammer, and onto a take-up reel on the right. Pressing a key sends a mark along the tape through the three heads; at the printing head the ticker symbol is stamped on the tape.";

const SYMBOLS = ["AMZN", "AAPL", "TSLA"];
const STAGES = ["recover", "logger", "cors"];
const BENCH = { x: -126, y: -62, w: 252, d: 124, r: 8 };
const CHASSIS = { x: -112, y: -40, w: 224, d: 74, r: 4 };
const TOP = 5;                                   // the chassis deck
const TY = 18, TAPE = [8, 15];                   // the tape's line and its bottom and top edge
const SUPPLY = { x: -78, y: TY - 24, r: 24 };
const TAKEUP = { x: 82, y: TY - 20, r: 20 };
const HEADS = [-34, -6, 22];
const PRINT = 56;
const KEYS = [-40, -14, 12];
const KEY = { w: 20, d: 13, y: 30.5, z: 8.6 };
const START = -70, HOLD = 71.5, GONE = 84, OUT = 61.6;

const P = k.fitProjection([...k.boxCorners(BENCH, -15, 0), [SUPPLY.x, SUPPLY.y - SUPPLY.r, 18], [TAKEUP.x + TAKEUP.r, TAKEUP.y, 18]], width, height, { pad: 22 });
const T = tools(P);
const { S, L, D, slab, cyl, seam } = T;

const spokesAt = (reel, turn) => [0, 1, 2].map((n) => {
  const a = turn + (n * Math.PI * 2) / 3, c = Math.cos(a), s = Math.sin(a);
  return k.lineOnTop([reel.x + c * 7, reel.y + s * 7], [reel.x + c * (reel.r - 2.6), reel.y + s * (reel.r - 2.6)], TAPE[1], P);
}).join("");

function reel(R, part) {
  const out = [cyl(R.x, R.y, 6, TOP, 2, {}, 24)];
  out.push(cyl(R.x, R.y, R.r + 2, TOP + 2, 1, {}, 64));
  const arcs = [10, 12, 13.4].map((z) => k.sideArc(R.x, R.y, R.r, z, P, 40)).join("");
  out.push(S(k.cylinder(R.x, R.y, R.r, TAPE[0], TAPE[1] - TAPE[0], P, 64, 0.5), { tone: "hi", crease: "lo", inner: L(arcs, { tone: "faint" }) }));
  out.push(L([R.r - 2.6, R.r - 6, R.r - 9.4].map((r) => k.ring(R.x, R.y, r, TAPE[1], P, 56)).join(""), { tone: "faint" }));
  out.push(`<path data-part="${part}" class="iso-line" data-tone="lo" d="${spokesAt(R, 0)}"/>`);
  out.push(cyl(R.x, R.y, 7, TAPE[1], 2, {}, 28, 0.4));
  out.push(L(k.ring(R.x, R.y, 3, TAPE[1] + 2, P, 18), { tone: "lo" }), D([[R.x, R.y, TAPE[1] + 2]], { size: 0.6, tone: "hi" }));
  return out.join("");
}

function chassis() {
  const out = [S(k.slabOf(CHASSIS, 0, TOP, P, 6, 1), { tone: "mid", inner: seam(CHASSIS, 1.4, 6) })];
  out.push(L(k.planOutline(k.insetPlan(CHASSIS, 3), TOP, P, 6), { tone: "faint" }));
  out.push(T.screws(k.corners(CHASSIS, 7), TOP, 1.5));
  out.push(T.label({ x: 76, y: 22.5, w: 30, d: 8.5 }, TOP));
  out.push(T.knob(-97, 25, 4.2, TOP, 3.6, [0.7, 0.7]));
  out.push(D([[-86, 21, TOP], [-86, 25, TOP], [-86, 29, TOP]], { size: 0.5, tone: "lo" }));
  return out.join("");
}

function behind() {
  const out = [reel(SUPPLY, "spokes-a")];
  out.push(cyl(-52, TY - 1.8, 1.7, TOP, 11.4, { crease: "none" }, 14), cyl(-52, TY - 1.8, 2.3, TOP, 1.2, {}, 14));
  HEADS.forEach((x, index) => {
    const block = { x: x - 5, y: 7.4, w: 10, d: TY - 7.6, r: 1 };
    out.push(S(k.slabOf(block, TOP, 12, P, 3, 0.5), { tone: "mid", inner: seam(block, TOP + 2.4) }));
    out.push(L(k.planOutline(k.insetPlan(block, 1.8), TOP + 12, P, 2), { tone: "faint" }));
    // One, two or three index marks: the order the tape meets them.
    const marks = Array.from({ length: index + 1 }, (_, n) => [x - index * 1.3 + n * 2.6, 10.6, TOP + 12]);
    out.push(D(marks, { size: 0.5, tone: "hi" }));
    out.push(D([[x, 14.6, TOP + 12]], { size: 0.9, tone: "lo" }));
    const [sx, sy] = k.iso([x, 14.6, TOP + 12], P);
    out.push(`<circle data-part="lamp" class="iso-lit-dot" cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" r="1.5" opacity="0"/>`);
  });
  out.push(cyl(PRINT, 8.4, 9.4, TOP, 1.6, {}, 36));
  out.push(S(k.cylinder(PRINT, 8.4, 8, TOP + 1.6, 10.4, P, 40, 0.5), { tone: "hi", crease: "lo", inner: L(k.sideArc(PRINT, 8.4, 8, TOP + 3.4, P, 24) + k.sideArc(PRINT, 8.4, 8, TOP + 10.2, P, 24), { tone: "faint" }) }));
  out.push(L(k.knurl(PRINT, 8.4, 8, TOP + 3.4, TOP + 10.2, 44, P, 0), { tone: "lo" }));
  out.push(L(k.ring(PRINT, 8.4, 5.6, TOP + 12, P, 28), { tone: "faint" }));
  out.push(cyl(PRINT, 8.4, 2.6, TOP + 12, 2.4, {}, 18), D([[PRINT, 8.4, TOP + 14.4]], { size: 0.5, tone: "hi" }));
  out.push(reel(TAKEUP, "spokes-b"));
  return out.join("");
}

function tape() {
  const face = TY + 0.5;
  const ribbon = S(k.slabOf({ x: SUPPLY.x, y: TY, w: TAKEUP.x - SUPPLY.x, d: 0.5, r: 0 }, TAPE[0], TAPE[1] - TAPE[0], P, 1), { tone: "hi", crease: "none" });
  const marks = [0, 1, 2, 3].map(() => `<rect data-part="mark" class="iso-lit-dot" x="-0.7" y="${-TAPE[1] + 1.4}" width="1.4" height="${TAPE[1] - TAPE[0] - 2.8}" rx="0.5" opacity="0"/>`).join("");
  const prints = [0, 1, 2, 3].map(() => `<text data-part="print" class="iso-tape-text" y="${-TAPE[0] - 1.9}" font-size="4.6" text-anchor="middle" opacity="0"></text>`).join("");
  return ribbon + `<g transform="${k.sideMatrix([0, face], 0, P, "left")}">`
    + `<clipPath id="tk-marks"><rect x="${SUPPLY.x}" y="${-TAPE[1]}" width="${PRINT - 5.4 - SUPPLY.x}" height="${TAPE[1] - TAPE[0]}"/></clipPath>`
    + `<clipPath id="tk-print"><rect x="${OUT}" y="${-TAPE[1]}" width="${TAKEUP.x - OUT}" height="${TAPE[1] - TAPE[0]}"/></clipPath>`
    + `<g clip-path="url(#tk-marks)">${marks}</g><g clip-path="url(#tk-print)">${prints}</g></g>`;
}

function hammer() {
  const out = [slab({ x: PRINT - 5, y: TY + 1.9, w: 10, d: 8, r: 1 }, TOP, 10.6, {}, 3, 0.4)];
  out.push(L(k.planOutline(k.insetPlan({ x: PRINT - 5, y: TY + 1.9, w: 10, d: 8, r: 1 }, 1.8), TOP + 10.6, P, 2), { tone: "faint" }));
  out.push(D([[PRINT - 2.6, TY + 5.9, TOP + 10.6], [PRINT + 2.6, TY + 5.9, TOP + 10.6]], { size: 0.45 }));
  return out.join("");
}

function front() {
  const out = [];
  HEADS.forEach((x) => {
    const y = TY + 0.6 + 3;
    out.push(cyl(x, y, 3.9, TOP, 1.2, {}, 20));
    out.push(cyl(x, y, 3, TOP + 1.2, 10.2, { crease: "lo" }, 24), L(k.knurl(x, y, 3, TOP + 1.2, TOP + 11.4, 20, P), { tone: "faint" }));
    out.push(D([[x, y, TOP + 11.4]], { size: 0.55, tone: "hi" }));
  });
  out.push(group("hammer", hammer(), k.translateAlong(P, [0, 0, 0])));
  out.push(slab({ x: PRINT - 1.3, y: TY + 9.9, w: 2.6, d: 2.2, r: 0.4 }, TOP + 3.4, 2.6, { crease: "none" }, 2));
  out.push(cyl(PRINT, TY + 16.4, 4.4, TOP, 9, {}, 26, 0.4));
  out.push(L([TOP + 2.2, TOP + 4.4, TOP + 6.6].map((z) => k.sideArc(PRINT, TY + 16.4, 4.4, z, P, 16)).join(""), { tone: "faint" }));
  out.push(D([[PRINT - 1.6, TY + 16.4, TOP + 9], [PRINT + 1.6, TY + 16.4, TOP + 9]], { size: 0.5 }));
  const bed = { x: KEYS[0] - 14, y: KEY.y - 3.2, w: KEYS[2] - KEYS[0] + 28, d: KEY.d + 6.4, r: 2 };
  out.push(slab(bed, TOP, 2, {}, 4, 0.4), T.screws([[bed.x + 2.6, bed.y + bed.d / 2], [bed.x + bed.w - 2.6, bed.y + bed.d / 2]], TOP + 2, 1));
  KEYS.forEach((x, index) => {
    const cap = { x: x - KEY.w / 2, y: KEY.y, w: KEY.w, d: KEY.d, r: 2.2 };
    const body = [slab({ x: x - 3.5, y: KEY.y + 3, w: 7, d: 7, r: 1 }, TOP + 2, KEY.z - TOP - 2, { crease: "none" }, 2)];
    body.push(S(k.slabOf(cap, KEY.z, 3, P, 4, 0.7), { tone: "hi", crease: "lo" }));
    body.push(k.faceTextSvg(k.topMatrix([x, KEY.y + KEY.d / 2 + 1.5], KEY.z + 3, P, "x"), SYMBOLS[index], { size: 4, tone: "mid", anchor: "middle" }));
    out.push(group("key", body));
  });
  return out.join("");
}

export function svg() {
  return [T.bench(BENCH), T.ruler({ x: -100, y: 44, w: 200, d: 7 }, 0), chassis(), behind(), tape(), front()];
}

export const consts = { P, SYMBOLS, STAGES, HEADS, PRINT, START, HOLD, GONE, OUT, SUPPLY, TAKEUP, TOP: TAPE[1], KEYS: KEYS.map((x) => [x, KEY.y + KEY.d / 2, KEY.z + 3]) };

export function live(K, F, C) {
  const { P, SYMBOLS, STAGES, HEADS, PRINT, START, HOLD, GONE, OUT, SUPPLY, TAKEUP } = C;
  const marks = F.parts("mark"), prints = F.parts("print"), lamps = F.parts("lamp"), keys = F.parts("key"), hammer = F.part("hammer");
  const spokes = [[F.part("spokes-a"), SUPPLY], [F.part("spokes-b"), TAKEUP]];
  const spokesAt = (reel, turn) => [0, 1, 2].map((n) => {
    const a = turn + (n * Math.PI * 2) / 3, c = Math.cos(a), s = Math.sin(a);
    return K.lineOnTop([reel.x + c * 7, reel.y + s * 7], [reel.x + c * (reel.r - 2.6), reel.y + s * (reel.r - 2.6)], C.TOP, P);
  }).join("");
  const SPEED = 58, HALF = 6.4;
  // Every request rides the tape: where it is now is START plus how far the tape has run since.
  let run = HOLD - START, speed = 0, slot = 1, chosen = -1, next = 1, strike = 9, press = [9, 9, 9], turn = 0, told = -1;
  const requests = [{ symbol: 1, from: 0, slot: 0, printed: true }];
  const where = (request) => START + run - request.from;

  F.stage.setAttribute("role", "slider");
  F.stage.setAttribute("aria-label", "Tape machine with three request keys, AMZN, AAPL and TSLA: arrow keys choose a key, Enter presses it");
  F.stage.setAttribute("aria-valuemin", "1");
  F.stage.setAttribute("aria-valuemax", "3");

  function send(index) {
    const newest = requests[requests.length - 1];
    if (newest && where(newest) < START + 34) return;
    chosen = index;
    press[index] = 0;
    requests.push({ symbol: index, from: run, slot: slot++ % marks.length, printed: false });
  }

  function tick(dt, calm) {
    if (F.touring && F.clock > 1.2) { F.clock -= 3.6; send(next); next = (next + 1) % SYMBOLS.length; }
    if (calm) {
      // Reduced motion: the newest request is shown where it ends, already printed.
      const newest = requests[requests.length - 1];
      requests.length = 0;
      requests.push(newest);
      run = newest.from + HOLD - START;
      newest.printed = true;
      speed = 0; strike = 9; press = [9, 9, 9];
    }
    const pending = requests.some((request) => where(request) < HOLD);
    speed = calm ? 0 : speed + ((pending ? SPEED : 0) - speed) * (1 - Math.exp(-dt / 0.12));
    if (!pending && speed < 0.4) speed = 0;
    const before = run;
    run += speed * dt;
    // Never run past the newest request's resting place.
    const newest = requests[requests.length - 1];
    if (!pending) run = before;
    else if (where(newest) > HOLD) run = newest.from + HOLD - START;
    turn += (run - before);
    strike += dt;
    press = press.map((age) => age + dt);

    while (requests.length > 1 && where(requests[0]) > GONE + HALF) requests.shift();
    const used = new Set();
    for (const request of requests) {
      const at = where(request), mark = marks[request.slot], print = prints[request.slot];
      used.add(request.slot);
      if (!request.printed && at >= PRINT) { request.printed = true; strike = 0; }
      mark.setAttribute("transform", `translate(${at.toFixed(2)} 0)`);
      mark.setAttribute("opacity", request.printed && at > PRINT + 2 ? "0" : "1");
      print.textContent = SYMBOLS[request.symbol];
      print.setAttribute("transform", `translate(${at.toFixed(2)} 0)`);
      const fade = Math.max(0, Math.min(1, (GONE - HALF - (at + HALF) + 8) / 8));
      print.setAttribute("opacity", request.printed ? fade.toFixed(2) : "0");
    }
    marks.forEach((mark, index) => { if (!used.has(index)) { mark.setAttribute("opacity", "0"); prints[index].setAttribute("opacity", "0"); } });

    const live = requests[requests.length - 1], at = where(live);
    HEADS.forEach((x, index) => {
      const near = requests.reduce((most, request) => Math.max(most, request.printed ? 0 : 1 - Math.abs(where(request) - x) / 9), 0);
      lamps[index].setAttribute("opacity", Math.max(0, near).toFixed(2));
    });
    keys.forEach((key, index) => {
      const down = press[index] < 0.42 ? Math.min(1, press[index] / 0.06) * (press[index] < 0.3 ? 1 : 1 - (press[index] - 0.3) / 0.12) : 0;
      key.setAttribute("transform", K.translateAlong(P, [0, 0, -1.5 * down]));
    });
    const hit = strike < 0.3 ? Math.min(1, strike / 0.04) * Math.exp(-Math.max(0, strike - 0.04) / 0.07) : 0;
    hammer.setAttribute("transform", K.translateAlong(P, [0, -1.3 * hit, 0]));
    spokes.forEach(([path, reel]) => path.setAttribute("d", spokesAt(reel, turn / reel.r)));

    const stage = at < (HEADS[0] + HEADS[1]) / 2 ? STAGES[0] : at < (HEADS[1] + HEADS[2]) / 2 ? STAGES[1] : at < (HEADS[2] + PRINT) / 2 ? STAGES[2] : at < OUT + HALF ? "handler" : "response";
    F.say(`{"ticker":"${SYMBOLS[live.symbol]}"} · ${stage}`);
    if (told !== live.symbol) {
      told = live.symbol;
      F.stage.setAttribute("aria-valuenow", String(live.symbol + 1));
      F.stage.setAttribute("aria-valuetext", `Request for ${SYMBOLS[live.symbol]}: through Recover, Logger and CORS to the handler, which prints it`);
    }
    return pending || speed > 0 || strike < 0.3 || press.some((age) => age < 0.42);
  }

  const fire = (index) => { F.touch(); send(index); F.run(); };
  let over = -1;
  const keyAt = (event) => {
    const [px, py] = F.at(event);
    let best = -1, least = 26;
    C.KEYS.forEach((point, index) => {
      const [sx, sy] = K.iso(point, P), gap = Math.hypot(sx - px, sy - py);
      if (gap < least) { least = gap; best = index; }
    });
    return best;
  };
  F.stage.addEventListener("pointermove", (event) => {
    const at = keyAt(event);
    if (at >= 0 && at !== over) fire(at);
    over = at;
  });
  F.stage.addEventListener("pointerdown", (event) => { const at = keyAt(event); fire(at >= 0 ? at : (chosen + 1) % SYMBOLS.length); });
  F.stage.addEventListener("pointerleave", () => { over = -1; });
  F.stage.addEventListener("keydown", (event) => {
    const last = SYMBOLS.length - 1, here = chosen < 0 ? 1 : chosen;
    const to = { ArrowRight: Math.min(last, here + 1), ArrowLeft: Math.max(0, here - 1), Home: 0, End: last, Enter: here, " ": here, 1: 0, 2: 1, 3: 2 }[event.key];
    if (to === undefined) return;
    event.preventDefault();
    fire(to);
  });
  F.loop(tick);
}

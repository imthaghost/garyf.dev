/**
 * Rotation: eight proxy relays stand in a ring on a round deck, around the
 * one server they all reach. Every relay has a lane to the server, drawn as a
 * dim line on the deck. The pointer's bearing around the centre picks the
 * exit: the nearest relay rises, its neighbours rise a little, falling off
 * with angular distance, each on its own spring. The exit's silhouette, its
 * status light and its lane take the bright stroke, so the route the request
 * takes is the one highlight. At rest an exit is already chosen.
 * The slider is how far the exit rises.
 */
const {
  Cam, clamp, facing, fit, prism, proj, rings, rrect, unproj, spring, stepS, ringAt, run, open, seg,
  flatDot, mk, place, pointer, put, register, disposer, solid,
} = HL;

const N = 8, RING = 62, NF = 20, SF = 38, SH = 32, DECK = 92, PB = 5, U = 6.5;
const BASE = [12, 9, 14, 10, 13, 9, 11, 10];
const IPS = ["198.51.100.23", "203.0.113.7", "198.51.100.140", "203.0.113.61",
  "198.51.100.88", "203.0.113.212", "198.51.100.5", "203.0.113.149"];
const REST = 5;

/** Share of the lift at a bearing d (in relay steps) from the pointer: 1 → .3 at one step → .08 beyond. */
const falloff = (d) => (d <= 0 ? 1 : d <= 1 ? 1 - d * 0.7 : d <= 2 ? 0.3 - (d - 1) * 0.22 : 0.08);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let LIFT = value;
  const C = Cam(45, 0.5, 1.78);
  fit(C, [[-DECK, -DECK, -PB], [DECK, DECK, -PB], [DECK, -DECK, -PB], [-DECK, DECK, -PB], [0, 0, SH], [0, -RING, 14 + 34]], 200, 166);
  const P = proj(C), front = facing(C);

  const g = mk("g", {}, svg);
  // The deck: a round plate, built from rings with enough steps to stay round.
  const dOut = rrect(-DECK, -DECK, DECK, DECK, DECK, 14), dIn = rrect(-DECK + 2.4, -DECK + 2.4, DECK - 2.4, DECK - 2.4, DECK - 2.4, 14);
  put(solid(g), prism(P, front, dOut, dIn, -PB, 0));

  // Lanes lie on the deck, so they are painted before every solid.
  const nodes = [];
  for (let k = 0; k < N; k++) {
    const a = (k / N) * Math.PI * 2 - Math.PI / 2;
    const cx = RING * Math.cos(a), cy = RING * Math.sin(a), ux = Math.cos(a), uy = Math.sin(a);
    const r0 = SF / 2 + 3, r1 = RING - NF / 2 - 3;
    const lane = mk("path", { class: "nf lo", d: seg(P(ux * r0, uy * r0, 0), P(ux * r1, uy * r1, 0)) }, g);
    nodes.push({ k, a, cx, cy, lane, h0: BASE[k], sp: spring(BASE[k], { eps: 0.04 }), drawn: NaN });
  }

  // Solids, back to front by x + y: the server is one of them, at the centre.
  const items = [...nodes.map((n) => ({ n, s: n.cx + n.cy })), { n: null, s: 0 }].sort((p, q) => p.s - q.s);
  let server = null;
  for (const it of items) {
    if (!it.n) {
      const [ring, inner] = rings(-SF / 2, -SF / 2, SF / 2, SF / 2, 5, 1.6);
      const el = solid(g);
      put(el, prism(P, front, ring, inner, 0, SH));
      let d = "";
      for (let z = U; z < SH - 3; z += U) d += open(ringAt(P, run(ring, front), z));
      mk("path", { class: "lo nf", d }, el.g);
      const led = flatDot(g, C, 1, "dot off");
      place(led, P(SF / 2 - 5, SF / 2 - 5, SH));
      server = el;
      continue;
    }
    const n = it.n, x0 = n.cx - NF / 2, y0 = n.cy - NF / 2;
    [n.ring, n.inner] = rings(x0, y0, x0 + NF, y0 + NF, 3.5, 1.1);
    n.face = run(n.ring, front);
    n.el = solid(g);
    n.seam = mk("path", { class: "lo nf" }, n.el.g);
    n.led = flatDot(g, C, 0.9, "dot off");
    n.x0 = x0; n.y0 = y0;
  }

  let exit = REST, bearing = null;

  function draw(n) {
    const h = Math.max(4, n.sp.x);
    if (h === n.drawn) return;
    n.drawn = h;
    put(n.el, prism(P, front, n.ring, n.inner, 0, h));
    n.seam.setAttribute("d", h > 2 * U - 1 ? open(ringAt(P, n.face, h / 2)) : "");
    place(n.led, P(n.x0 + NF - 4, n.y0 + NF - 4, h));
  }

  function mark() {
    for (const n of nodes) {
      const on = n.k === exit;
      n.el.sil.classList.toggle("hi", on);
      n.lane.setAttribute("class", on ? "nf hi" : "nf lo");
      n.led.setAttribute("class", on ? "dot" : "dot off");
    }
  }

  const B = register(stage, (dt) => {
    let m = false;
    for (const n of nodes) { if (stepS(n.sp, dt)) m = true; draw(n); }
    return m;
  });
  bag.add(B.unregister);

  function retarget() {
    const from = bearing === null ? nodes[REST].a : bearing;
    for (const n of nodes) {
      let d = Math.abs(n.a - from) % (Math.PI * 2);
      d = Math.min(d, Math.PI * 2 - d) / ((Math.PI * 2) / N);
      n.sp.t = n.h0 + LIFT * (bearing === null ? (n.k === REST ? 0.7 : 0) : falloff(d));
    }
    if (bearing === null) { exit = REST; read.textContent = "rest"; }
    else {
      exit = ((Math.round(((bearing + Math.PI / 2) / (Math.PI * 2)) * N) % N) + N) % N;
      read.textContent = `exit ${IPS[exit]}`;
    }
    mark();
    B.wake();
  }

  bag.add(pointer(stage, {
    // The bearing is read on the ground plane, which never moves.
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0), r = Math.hypot(x, y);
      bearing = r > SF / 2 && r < DECK + 30 ? Math.atan2(y, x) : null;
      retarget();
    },
    leave: () => { bearing = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();

  return {
    set: (v) => { LIFT = clamp(v, 0, 34); retarget(); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "rotation",
  means: "Eight proxies ring one server: the pointer's bearing picks the exit, which rises and lights its lane to the server.",
  rules: [1, 3, 4, 5],
  range: [12, 22, 32],
  tour: [[278, 103], [200, 198], [122, 103], null],
  mount,
});

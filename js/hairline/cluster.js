/**
 * Cluster: a rack floor of 36 server nodes. Each node is a low chassis with a
 * status light on its lid. At rest the cluster carries uneven load, two hot
 * spots, so the nodes stand at different heights. The pointer is where the
 * requests land: nodes near it take load and rise, falling off with distance,
 * each on its own spring. Loaded nodes take the bright stroke; the node under
 * the pointer (or the hottest at rest) shows the one lit status light.
 * The slider is the fan-out radius, in nodes.
 */
const {
  Cam, clamp, facing, fit, prism, proj, rings, unproj, spring, stepS, ringAt, run, open,
  flatDot, mk, place, pointer, put, register, disposer, solid,
} = HL;

const HIT = 18, N = 6, CELL = 22, FOOT = 17, BASE = 7, HMAX = 50, U = 6.5, EXT = N * CELL, PB = 5;

/** Share of full load at u radii from the pointer: 1 → .31 at 42% → .09 beyond. */
const falloff = (u) =>
  u <= 0 ? 1 : u <= 0.417 ? 1 - (u / 0.417) * 0.6875 : u <= 1 ? 0.3125 - ((u - 0.417) / 0.583) * 0.2185 : 0.094;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.8);
  fit(C, [[-7, -7, -PB], [EXT + 7, EXT + 7, -PB], [EXT + 7, -7, -PB], [-7, EXT + 7, -PB], [0, 0, BASE + HMAX]], 200, 166);
  const P = proj(C), front = facing(C);
  let R = value * CELL, over = null;

  const g = mk("g", {}, svg), nodes = [];
  const [pr, pi] = rings(-7, -7, EXT + 7, EXT + 7, 10, 2.2);
  put(solid(g), prism(P, front, pr, pi, -PB, 0));

  // Diagonal by diagonal from the far corner: appending is painting back to front.
  for (let s = 0; s <= 2 * (N - 1); s++) for (let i = 0; i < N; i++) {
    const j = s - i;
    if (j < 0 || j >= N) continue;
    const u = i / (N - 1), v = j / (N - 1);
    const load = 0.06 + 0.7 * Math.exp(-((u - 0.22) ** 2 + (v - 0.72) ** 2) / 0.09)
      + 0.36 * Math.exp(-((u - 0.85) ** 2 + (v - 0.18) ** 2) / 0.05);
    const h0 = BASE + HMAX * load;
    const x0 = i * CELL + (CELL - FOOT) / 2, y0 = j * CELL + (CELL - FOOT) / 2;
    const [ring, inner] = rings(x0, y0, x0 + FOOT, y0 + FOOT, 3, 1.1);
    const el = solid(g);
    // Rack-unit seams across the faces you can see: a node is a stack of units.
    const seam = mk("path", { class: "lo nf" }, el.g);
    const face = run(ring, front);
    // The status light sits on the lid's near corner, painted just after its chassis.
    const led = flatDot(g, C, 0.85, "dot off");
    nodes.push({ i, j, h0, ring, inner, x0, y0, el, led, seam, face, sp: spring(h0, { eps: 0.04 }), drawn: NaN, cls: "" });
  }

  const hottest = nodes.reduce((a, b) => (b.h0 > a.h0 ? b : a));
  const byCell = new Map(nodes.map((n) => [n.i + "," + n.j, n]));
  let lit = hottest;

  function draw(n) {
    const h = Math.max(BASE * 0.6, n.sp.x);
    const cls = n === lit ? "dot" : h > BASE + HMAX * 0.5 ? "dot m" : "dot off";
    if (cls !== n.cls) { n.cls = cls; n.led.setAttribute("class", cls); }
    if (h === n.drawn) return;
    n.drawn = h;
    put(n.el, prism(P, front, n.ring, n.inner, 0, h));
    let d = "";
    for (let z = U; z < h - 2.5; z += U) d += open(ringAt(P, n.face, z));
    n.seam.setAttribute("d", d);
    n.el.sil.classList.toggle("hi", h > BASE + HMAX * 0.55);
    place(n.led, P(n.x0 + FOOT - 3.6, n.y0 + FOOT - 3.6, h));
  }

  const B = register(stage, (dt) => {
    let m = false;
    for (const n of nodes) { if (stepS(n.sp, dt)) m = true; draw(n); }
    return m;
  });
  bag.add(B.unregister);

  function retarget() {
    for (const n of nodes) {
      if (!over) { n.sp.t = n.h0; continue; }
      const dx = (n.i + 0.5) * CELL - over[0], dy = (n.j + 0.5) * CELL - over[1];
      n.sp.t = BASE + HMAX * falloff(Math.hypot(dx, dy) / R);
    }
    const inside = over && over[0] >= 0 && over[1] >= 0 && over[0] < EXT && over[1] < EXT;
    if (inside) {
      const i = clamp(Math.floor(over[0] / CELL), 0, N - 1), j = clamp(Math.floor(over[1] / CELL), 0, N - 1);
      lit = byCell.get(i + "," + j);
      read.textContent = `node ${i + 1}·${j + 1}`;
    } else {
      lit = hottest;
      read.textContent = over ? "idle" : "rest";
    }
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => { over = unproj(C, p[0], p[1], HIT); retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());

  return {
    set: (v) => { R = v * CELL; if (over) retarget(); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "cluster",
  means: "A floor of server nodes: requests land under the pointer and the load spreads to the nodes around it.",
  rules: [1, 3, 5, 9],
  range: [1.6, 2.6, 3.8],
  tour: [[150, 150], [262, 168], [196, 214], null],
  mount,
});

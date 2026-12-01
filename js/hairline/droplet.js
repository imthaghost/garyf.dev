/**
 * Droplet: one VPS, a low deck with a vent grille and a power light on its
 * front, carrying six app containers, two of them stacked. The container
 * under the pointer lifts off the deck as if being deployed and takes the
 * bright stroke; its neighbours rise a little after it, staggered by
 * distance. The read-out names the app. The slider is the lift height.
 */
const {
  Cam, clamp, facing, fit, open, prism, proj, rings, ringAt, run, seg, unproj,
  tween, tset, tval, tdone, mk, place, pointer, put, register, disposer, solid,
} = HL;

const L = 42, W = 18, H = 15, DX0 = -5, DY0 = -5, DX1 = 130, DY1 = 98, DZ = -9;
// x, y, level, long along y?, app
const APPS = [
  [4, 4, 0, false, "postgres"],
  [4, 4, 1, false, "redis"],
  [54, 6, 0, false, "netdata"],
  [104, 4, 0, true, "worker"],
  [8, 50, 0, false, "api"],
  [56, 58, 0, false, "web"],
];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let lift = value;
  const C = Cam(45, 0.5, 1.78);
  fit(C, [[DX0, DY0, DZ], [DX1, DY1, DZ], [DX1, DY0, DZ], [DX0, DY1, DZ], [4, 4, 2 * H + 36]], 200, 170);
  const P = proj(C), front = facing(C);

  const g = mk("g", {}, svg);
  // The deck: a rounded slab, a seam round its front, a vent grille and a power light.
  const [dr, di] = rings(DX0, DY0, DX1, DY1, 6, 2);
  put(solid(g), prism(P, front, dr, di, DZ, 0));
  mk("path", { class: "lo nf", d: open(ringAt(P, run(dr, front), DZ / 2)) }, g);
  let vents = "";
  for (let x = 98; x <= 124; x += 3.2) vents += seg(P(x, DY1, DZ + 1.6), P(x, DY1, DZ / 2 - 1));
  mk("path", { class: "lo nf", d: vents }, g);
  const led = mk("circle", { r: 1.5, class: "dot" }, g);
  place(led, P(4, DY1, DZ / 2 - 2.4));

  const boxes = APPS.map(([x, y, lv, rot, name], i) => {
    const x1 = x + (rot ? W : L), y1 = y + (rot ? L : W);
    const [ring, inner] = rings(x, y, x1, y1, 2.4, 1.2);
    return { i, x, y, x1, y1, lv, rot, name, ring, inner, cx: (x + x1) / 2, cy: (y + y1) / 2, tw: tween(0), drawn: NaN };
  });
  // Back to front: by the footprint's centre, then by level.
  const order = boxes.slice().sort((a, b) => a.cx + a.cy - (b.cx + b.cy) || a.lv - b.lv);
  for (const b of order) {
    // Where the container sits, dashed on the deck while it is lifted: painted before it.
    b.spot = mk("path", { class: "dash nf" }, g);
    b.el = solid(g);
    b.ribs = mk("path", { class: "lo nf" }, b.el.g);
    b.below = b.lv ? boxes.find((o) => o.lv === 0 && o.x === b.x && o.y === b.y) : null;
  }

  /** Box b's base height, given each box's own lift. */
  const base = (b, now) => (b.below ? base(b.below, now) + H + tval(b.below.tw, now) : 0);

  function draw(b, now) {
    const zb = base(b, now), up = tval(b.tw, now), z0 = zb + up;
    if (z0 === b.drawn) return;
    b.drawn = z0;
    b.spot.setAttribute("d", up > 1.5 ? open(ringAt(P, b.ring, zb).concat([ringAt(P, b.ring, zb)[0]])) : "");
    const z1 = z0 + H;
    put(b.el, prism(P, front, b.ring, b.inner, z0, z1));
    // Corrugation down the long face you can see, and a door seam on the end.
    let d = "";
    if (!b.rot) {
      for (let x = b.x + 4; x <= b.x1 - 4; x += 3.6) d += seg(P(x, b.y1, z0 + 2), P(x, b.y1, z1 - 2));
      d += seg(P(b.x1, b.cy, z0 + 2), P(b.x1, b.cy, z1 - 2));
    } else {
      for (let y = b.y + 4; y <= b.y1 - 4; y += 3.6) d += seg(P(b.x1, y, z0 + 2), P(b.x1, y, z1 - 2));
      d += seg(P(b.cx, b.y1, z0 + 2), P(b.cx, b.y1, z1 - 2));
    }
    b.ribs.setAttribute("d", d);
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const b of order) { draw(b, now); if (!tdone(b.tw, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  /** The box under a screen point, tested on every box's rest pose; the one painted last wins. */
  function hit([sx, sy]) {
    let best = -1;
    order.forEach((b, k) => {
      const z0 = b.lv * H;
      for (let t = 0; t <= 1; t += 0.25) {
        const [x, y] = unproj(C, sx, sy, z0 + t * H);
        if (x >= b.x - 1 && x <= b.x1 + 1 && y >= b.y - 1 && y <= b.y1 + 1) { best = k; break; }
      }
    });
    return best < 0 ? null : order[best];
  }

  let act = null;
  function choose(a, force) {
    if (a === act && !force) return;
    const now = performance.now(), from = a || act;
    act = a;
    for (const b of boxes) {
      const d = from ? Math.hypot(b.cx - from.cx, b.cy - from.cy) : 0;
      const t = !a ? 0 : b === a ? lift : b.below === a ? 0 : lift * 0.16 * clamp(1 - d / 70, 0, 1);
      tset(b.tw, t, now, b === from ? 0 : 40 + d * 0.6);
      b.el.sil.classList.toggle("hi", b === a);
    }
    led.setAttribute("class", a ? "dot off" : "dot");
    read.textContent = a ? a.name : "rest";
    B.wake();
  }

  bag.add(pointer(stage, { move: (p) => choose(hit(p)), leave: () => choose(null) }));
  bag.add(() => svg.replaceChildren());

  return {
    set: (v) => { lift = v; if (act) choose(act, true); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "droplet",
  means: "One server carrying its apps as containers: the one under the pointer lifts off the deck, as if being deployed.",
  rules: [1, 2, 4, 9],
  range: [12, 22, 32],
  tour: [[142, 172], [195, 117], [255, 173], null],
  mount,
});

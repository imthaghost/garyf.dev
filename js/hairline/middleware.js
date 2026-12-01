/**
 * Middleware: an Echo server as a stack of four plates a request falls
 * through, top to bottom: recover, logger, cors, and the handler at the base.
 * Each plate carries what it would really have: recover a catch tray, logger
 * ruled lines, cors two open ports, the handler a raised endpoint. At rest the
 * stack stands a little fanned, plates apart. The pointer's height over the
 * stack picks a layer; the stack opens there, the plate floating in the gap,
 * staggered out from it. The slider is the gap, in world units.
 */
const {
  Cam, circ, clamp, facing, fit, open, poly, prism, proj, ringAt, rings, rrect, run, seg,
  tdone, tset, tval, tween, disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const L = 84, RG = 6, STAG = 45, GMAX = 38;
const NAMES = ["handler", "cors", "logger", "recover"];
const TH = [11, 5, 5, 4];
// each plate keeps its own offset: the stack fans to the side, bottom to top
const OFF = [-5.5, -1.5, 2, 5.5];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let gap = clamp(value, 0, GMAX);

  const base = [];
  for (let i = 0, z = 0; i < 4; i++) { base.push(z); z += TH[i] + RG; }
  const top = base[3] + TH[3];

  const C = Cam(45, 0.5, 2.15);
  const e = 8;
  fit(C, [[-e, -e, 0], [L + e, L + e, 0], [L + e, -e, 0], [-e, L + e, 0], [-e, -e, top + GMAX], [L + e, L + e, top + GMAX]], 200, 160);
  const P = proj(C), front = facing(C);

  const g = mk("g", {}, svg);
  const plates = NAMES.map((name, i) => {
    const s = OFF[i], x0 = s, y0 = -s, cx = x0 + L / 2, cy = y0 + L / 2;
    const [ring, inner] = rings(x0, y0, x0 + L, y0 + L, 9, 1.8);
    const grp = mk("g", {}, g);
    const el = solid(grp);
    const p = { i, name, x0, y0, cx, cy, ring, inner, el, lift: tween(0), drawn: NaN };
    if (name === "handler") {
      // the endpoint: a short round boss with a dot on it
      [p.bring, p.binner] = rings(x0 + L - 33, y0 + L - 33, x0 + L - 13, y0 + L - 13, 10, 1.4);
      p.boss = solid(grp);
      p.bdot = flatDot(grp, C, 1.1, "dot off");
    } else if (name === "cors") {
      // two open ports, one each side
      const c = circ(5.5, 14);
      p.ports = [[x0 + L - 14, y0 + L - 38], [x0 + L - 38, y0 + L - 14]].map(([px, py]) => ({ ring: c.map((q) => ({ ...q, u: q.u + px, v: q.v + py })), el: mk("path", { class: "nf" }, grp) }));
    } else if (name === "logger") {
      p.lines = mk("path", { class: "nf lo" }, grp);
    } else {
      // the catch tray: an inset well on the lid, with the one light
      p.tray = rrect(x0 + 13, y0 + 13, x0 + L - 13, y0 + L - 13, 6, 5);
      p.trayEl = mk("path", { class: "nf lo" }, grp);
      p.led = flatDot(grp, C, 1.3, "dot");
    }
    return p;
  });

  function draw(p, lift) {
    if (lift === p.drawn) return;
    p.drawn = lift;
    const z0 = base[p.i] + lift, zt = z0 + TH[p.i];
    put(p.el, prism(P, front, p.ring, p.inner, z0, zt));
    if (p.boss) { put(p.boss, prism(P, front, p.bring, p.binner, zt, zt + 3.5)); place(p.bdot, P(p.x0 + L - 23, p.y0 + L - 23, zt + 3.5)); }
    if (p.ports) p.ports.forEach((o) => o.el.setAttribute("d", poly(ringAt(P, o.ring, zt))));
    if (p.lines) {
      let d = "";
      for (const v of [L - 30, L - 22, L - 14]) d += seg(P(p.x0 + L - 46 + (v === L - 14 ? 14 : 0), p.y0 + v, zt), P(p.x0 + L - 12, p.y0 + v, zt));
      p.lines.setAttribute("d", d);
    }
    if (p.trayEl) { p.trayEl.setAttribute("d", poly(ringAt(P, p.tray, zt))); place(p.led, P(p.x0 + L - 20, p.y0 + L - 20, zt)); }
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const p of plates) { draw(p, tval(p.lift, now)); if (!tdone(p.lift, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  // Hit bands: the rest pose's screen box, cut into four bands by height.
  // They never move, so a plate rising out from under the pointer cannot flip the choice.
  const pts = [];
  for (const p of plates) for (const z of [base[p.i], base[p.i] + TH[p.i]]) for (const [x, y] of [[p.x0, p.y0], [p.x0 + L, p.y0], [p.x0, p.y0 + L], [p.x0 + L, p.y0 + L]]) pts.push(P(x, y, z));
  const xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1]);
  const bx0 = Math.min(...xs), bx1 = Math.max(...xs), by0 = Math.min(...ys), by1 = Math.max(...ys);
  function hit([x, y]) {
    if (x < bx0 || x > bx1 || y < by0 || y > by1) return -1;
    return 3 - clamp(Math.floor(((y - by0) / (by1 - by0)) * 4), 0, 3);
  }

  let act = -1;
  function lifts(a) { return plates.map((p) => (a < 0 ? 0 : p.i > a ? gap : p.i === a ? gap / 2 : 0)); }
  function setActive(a, force) {
    if (a === act && !force) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    const t = lifts(a);
    plates.forEach((p) => {
      tset(p.lift, t[p.i], now, Math.abs(p.i - from) * STAG);
      p.el.sil.classList.toggle("hi", p.i === a);
    });
    plates[3].led.setAttribute("class", a < 0 ? "dot" : "dot off");
    read.textContent = a < 0 ? "rest" : NAMES[a];
    B.wake();
  }

  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  B.wake();

  return {
    set: (v) => { gap = clamp(v, 0, GMAX); if (act >= 0) setActive(act, true); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "middleware",
  means: "An Echo server as a stack of middleware a request falls through: the pointer opens the stack at the layer it is over.",
  rules: [1, 2, 6, 10],
  range: [14, 26, 38],
  tour: [[200, 95], [200, 175], [200, 230], null],
  mount,
});

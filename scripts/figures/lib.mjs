// Shared drawing helpers for the site's figures: thin wrappers over the kit
// that carry the projection, plus the few parts every figure has.
import * as k from "./kit/iso-kit.mjs";

export { k };

export function tools(P) {
  const at = (point) => k.iso(point, P);
  const S = (paths, style = {}) => k.solidSvg(paths, { tone: "mid", ...style });
  const L = (d, style) => k.lineSvg(d, style);
  const D = (points, style) => k.dotsSvg(points.map(at), style);
  const slab = (plan, z, h, style = {}, steps = 3, bevel = 0) => S(k.slabOf({ r: 0.6, ...plan }, z, h, P, steps, bevel), style);
  const cyl = (x, y, r, z, h, style = {}, steps = 28, bevel = 0) => S(k.cylinder(x, y, r, z, h, P, steps, bevel), style);
  /** A closed (or open) polyline through world points: outlines on any face. */
  const poly = (points, closed = true) => k.pathOf(points.map(at), closed);
  /** A closed rectangle on the vertical face y = const (the face that looks along +y). */
  const onY = (y, x0, x1, z0, z1) => poly([[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]]);
  /** The same on the face x = const. */
  const onX = (x, y0, y1, z0, z1) => poly([[x, y0, z0], [x, y1, z0], [x, y1, z1], [x, y0, z1]]);
  const depth = (point) => k.depthOf(point, P);
  const byDepth = (points) => [...points].sort((a, b) => depth([a[0], a[1], a[2] ?? 0]) - depth([b[0], b[1], b[2] ?? 0]));
  const seam = (plan, z, steps = 3) => L(k.sideSeam({ r: 0.6, ...plan }, z, P, steps), { tone: "faint" });

  /** A plate on four feet with a halo, a groove and corner screws: the bench everything stands on. */
  function bench(plate, thick = 10, foot = 5) {
    const out = [`<path class="iso-halo" d="${k.haloOf(plate, -thick - foot, thick, P)}"/>`];
    for (const [x, y] of byDepth(k.corners(plate, 20))) {
      out.push(cyl(x, y, 7, -thick - foot, 1.6, { tone: "lo" }));
      out.push(cyl(x, y, 5.4, -thick - foot + 1.6, foot - 1.6));
    }
    out.push(S(k.slabOf(plate, -thick, thick, P, 8, 1.4), { tone: "mid", inner: L(k.sideSeam(plate, -thick / 2, P, 8), { tone: "faint" }) }));
    out.push(L(k.planOutline(k.insetPlan(plate, 5), 0, P), { tone: "faint" }));
    out.push(screws(k.corners(plate, 11), 0, 2.2));
    return out.join("");
  }

  /** Screw heads on a top face: a ring and a centre dot each. */
  function screws(points, z, r = 1.6) {
    return L(points.map(([x, y]) => k.ring(x, y, r, z, P, 14)).join(""), { tone: "lo" }) + D(points.map(([x, y]) => [x, y, z]), { size: 0.5 });
  }

  /** A maker's plate: thin slab, inset outline, three rule lines for the engraving, two screws. */
  function label(plan, z) {
    const top = z + 0.8;
    const out = [slab({ r: 1, ...plan }, z, 0.8, { tone: "lo", crease: "none" })];
    out.push(L(k.planOutline(k.insetPlan({ r: 1, ...plan }, 1.4), top, P, 3), { tone: "faint" }));
    const x0 = plan.x + 5, span = plan.w - 10, rows = [0.34, 0.54, 0.74];
    rows.forEach((share, index) => {
      out.push(L(k.lineOnTop([x0, plan.y + plan.d * share], [x0 + span * [1, 0.7, 0.45][index], plan.y + plan.d * share], top, P), { tone: "lo", free: true }));
    });
    out.push(D([[plan.x + 2.4, plan.y + plan.d / 2, top], [plan.x + plan.w - 2.4, plan.y + plan.d / 2, top]], { size: 0.45 }));
    return out.join("");
  }

  /** A ruler strip along x with ticks hanging from its far edge. */
  function ruler(plan, z, step = 4, every = 5) {
    const out = [slab({ r: 0.8, ...plan }, z, 0.6, { tone: "lo", crease: "none" })];
    const ticks = k.topTicks(plan.x + 4, plan.x + plan.w - 4, step, every, plan.y + 0.05, z + 0.6, [2, 3.6], P);
    out.push(L(ticks.minor, { tone: "lo" }), L(ticks.major, { tone: "mid" }));
    out.push(D([[plan.x + 1.8, plan.y + plan.d - 1.6, z + 0.6], [plan.x + plan.w - 1.8, plan.y + plan.d - 1.6, z + 0.6]], { size: 0.45 }));
    return out.join("");
  }

  /** A knurled knob with a pointer line. */
  function knob(x, y, r, z, h, toward = [1, 0]) {
    return cyl(x, y, r, z, h, {}, 32)
      + L(k.knurl(x, y, r, z, z + h, Math.round(r * 6), P), { tone: "lo" })
      + L(k.lineOnTop([x, y], [x + toward[0] * r, y + toward[1] * r], z + h, P), { tone: "hi" })
      + D([[x, y, z + h]], { size: 0.5, tone: "hi" });
  }

  return { P, at, S, L, D, slab, cyl, poly, onY, onX, depth, byDepth, seam, bench, screws, label, ruler, knob };
}

export const group = (name, body, transform) => `<g data-part="${name}"${transform ? ` transform="${transform}"` : ""}>${Array.isArray(body) ? body.join("") : body}</g>`;

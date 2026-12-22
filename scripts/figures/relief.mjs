// A layered relief model cut from the site's own elevation data (data/terrain):
// the heights are sliced into contour rings, one ring per sheet of the model.
import { readFileSync } from "node:fs";
import vm from "node:vm";

export function loadTerrain(id) {
  const window = {};
  vm.runInNewContext(readFileSync(new URL(`../../data/terrain/${id}.js`, import.meta.url), "utf8"), { window });
  const t = window.TERRAIN[id], bytes = Buffer.from(t.heights, "base64"), n = t.size;
  const metres = Float64Array.from({ length: n * n }, (_, i) => t.min + (bytes.readUInt16LE(i * 2) / 65535) * (t.max - t.min));
  return { ...t, metres };
}

/** Bilinear height at grid position u, v (0..1). */
export function sampler(grid, n) {
  return (u, v) => {
    const x = Math.min(n - 1.001, Math.max(0, u * (n - 1))), y = Math.min(n - 1.001, Math.max(0, v * (n - 1)));
    const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, at = j * n + i;
    return (grid[at] * (1 - fx) + grid[at + 1] * fx) * (1 - fy) + (grid[at + n] * (1 - fx) + grid[at + n + 1] * fx) * fy;
  };
}

export function blur(grid, n, passes) {
  let from = grid;
  for (let pass = 0; pass < passes; pass++) {
    const to = new Float64Array(n * n);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      let sum = 0, weight = 0;
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        const x = i + di, y = j + dj;
        if (x < 0 || y < 0 || x >= n || y >= n) continue;
        const w = (di ? 1 : 2) * (dj ? 1 : 2);
        sum += from[y * n + x] * w; weight += w;
      }
      to[j * n + i] = sum / weight;
    }
    from = to;
  }
  return from;
}

const area = (ring) => ring.reduce((sum, [x, y], i) => { const [a, b] = ring[(i + 1) % ring.length]; return sum + x * b - a * y; }, 0) / 2;

function simplify(points, tolerance) {
  if (points.length < 3) return points;
  const [ax, ay] = points[0], [bx, by] = points[points.length - 1], length = Math.hypot(bx - ax, by - ay);
  let worst = 0, at = 0;
  for (let i = 1; i < points.length - 1; i++) {
    const [x, y] = points[i];
    const off = length < 1e-9 ? Math.hypot(x - ax, y - ay) : Math.abs((bx - ax) * (ay - y) - (ax - x) * (by - ay)) / length;
    if (off > worst) { worst = off; at = i; }
  }
  if (worst <= tolerance) return [points[0], points[points.length - 1]];
  return [...simplify(points.slice(0, at + 1), tolerance).slice(0, -1), ...simplify(points.slice(at), tolerance)];
}

/** Outer rings of { height >= level } inside a plan, clipped square at its edges. Holes and crumbs are dropped. */
export function contour(heightAt, plan, level, { cell = 1.2, tolerance = 0.18, crumb = 14 } = {}) {
  const nx = Math.round(plan.w / cell), ny = Math.round(plan.d / cell), sx = plan.w / nx, sy = plan.d / ny;
  // One extra ring of low cells outside the plan closes every contour along its edge.
  const value = (i, j) => (i < 0 || j < 0 || i > nx || j > ny ? -1e6 : heightAt(plan.x + i * sx, plan.y + j * sy) - level);
  const next = new Map(), where = new Map();
  const cross = (i, j, k, l) => {
    const a = value(i, j), b = value(k, l), t = a / (a - b), key = i < k || j < l ? `${i},${j},${k},${l}` : `${k},${l},${i},${j}`;
    const clamp = (x, low, high) => Math.min(high, Math.max(low, x));
    where.set(key, [plan.x + clamp(i + (k - i) * t, 0, nx) * sx, plan.y + clamp(j + (l - j) * t, 0, ny) * sy]);
    return key;
  };
  for (let j = -1; j <= ny; j++) for (let i = -1; i <= nx; i++) {
    const c = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], inside = c.map(([x, y]) => value(x, y) >= 0);
    const outs = [], ins = [];
    for (let e = 0; e < 4; e++) {
      const f = (e + 1) % 4;
      if (inside[e] === inside[f]) continue;
      (inside[e] ? outs : ins).push(cross(...c[e], ...c[f]));
    }
    // A saddle keeps the high ground apart: each way out pairs with the way in just before it.
    if (outs.length === 1) next.set(outs[0], ins[0]);
    else if (outs.length === 2) {
      const first = inside[0];
      next.set(outs[0], first ? ins[1] : ins[0]);
      next.set(outs[1], first ? ins[0] : ins[1]);
    }
  }
  const rings = [];
  while (next.size) {
    const start = next.keys().next().value, ring = [];
    let key = start;
    while (next.has(key)) { ring.push(where.get(key)); const to = next.get(key); next.delete(key); key = to; }
    rings.push(ring);
  }
  const outer = Math.sign(rings.reduce((most, ring) => (Math.abs(area(ring)) > Math.abs(most) ? area(ring) : most), 0));
  return rings.filter((ring) => Math.sign(area(ring)) === outer && Math.abs(area(ring)) > crumb).map((ring) => {
    // Split at the point farthest from the first, so both halves simplify cleanly.
    let far = 0, best = 0;
    ring.forEach(([x, y], i) => { const gap = Math.hypot(x - ring[0][0], y - ring[0][1]); if (gap > best) { best = gap; far = i; } });
    return [...simplify(ring.slice(0, far + 1), tolerance).slice(0, -1), ...simplify([...ring.slice(far), ring[0]], tolerance).slice(0, -1)];
  });
}

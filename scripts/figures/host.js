// The page side of every figure. build.mjs puts this after the kit inside
// lib/figures/kit.js, so it can see the kit's functions. A figure module calls
// stage(el, svg) to mount its drawing into an element and gets back the
// plumbing they all share: one frame loop that stops when the figure is
// settled or off screen, an idle tour that yields to the reader, the read-out,
// and the pointer in drawing units. F.destroy() stops all of it.
export function stage(el, html) {
  const figure = el.closest(".figure");
  const out = figure.querySelector("output");
  el.classList.add("iso");
  el.innerHTML = html;
  el.tabIndex = 0;
  const svg = el.querySelector("svg");
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const box = svg.viewBox.baseVal;
  let frame = 0, last = 0, visible = false, tick = null, resume = 0, watcher = null;
  const F = {
    stage: el,
    svg,
    touring: !still.matches,
    clock: 0,
    part: (name) => svg.querySelector(`[data-part="${name}"]`),
    parts: (name) => [...svg.querySelectorAll(`[data-part="${name}"]`)],
    say(text) { if (out && out.textContent !== text) out.textContent = text; },
    calm: () => still.matches,
    /** The pointer in viewBox units. */
    at(event) {
      const r = svg.getBoundingClientRect();
      return [((event.clientX - r.left) / r.width) * box.width, ((event.clientY - r.top) / r.height) * box.height];
    },
    /** The reader took over: stop the tour, come back to it after a while. */
    touch() {
      F.touring = false;
      clearTimeout(resume);
      resume = setTimeout(() => { F.touring = !still.matches; F.clock = 0; F.run(); }, 3600);
      F.run();
    },
    run() { if (!frame && visible && tick) { last = 0; frame = requestAnimationFrame(step); } },
    /** tick(dt, calm) moves the model and writes the drawing; it returns true while anything is still moving. */
    loop(fn) {
      tick = fn;
      watcher = new IntersectionObserver((entries) => {
        visible = entries[entries.length - 1].isIntersecting;
        if (visible) F.run();
      }, { rootMargin: "120px 0px" });
      watcher.observe(el);
      tick(0, true);
      figure.classList.add("ready");
    },
    destroy() {
      watcher?.disconnect();
      clearTimeout(resume);
      cancelAnimationFrame(frame);
      tick = null;
    },
  };
  function step(now) {
    const dt = last ? Math.min((now - last) / 1000, 1 / 30) : 1 / 60;
    last = now;
    if (F.touring) F.clock += dt;
    const moving = tick(dt, still.matches);
    frame = visible && (moving || F.touring) ? requestAnimationFrame(step) : 0;
  }
  return F;
}

/** The floor point (at height z) under a drawing point: the inverse of iso(). */
export function floorAt(P, [sx, sy], z = 0) {
  const o = iso([0, 0, z], P), ax = axisVector(P, [1, 0, 0]), ay = axisVector(P, [0, 1, 0]);
  const det = ax[0] * ay[1] - ax[1] * ay[0], dx = sx - o[0], dy = sy - o[1];
  return [(dx * ay[1] - dy * ay[0]) / det, (ax[0] * dy - ax[1] * dx) / det];
}

/** Exponential follow toward a target, snapping when close. */
export function ease(value, target, dt, seconds, calm) {
  if (calm) return target;
  const next = value + (target - value) * (1 - Math.exp(-dt / seconds));
  return Math.abs(target - next) < 0.02 ? target : next;
}

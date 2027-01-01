export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Calls draw(t) every frame while t runs from 0 to 1, and returns the function that stops it. */
export function tween(ms: number, draw: (t: number) => void) {
  const start = performance.now();
  let frame = requestAnimationFrame(function step(now) {
    const t = Math.min(1, Math.max(0, (now - start) / ms));
    draw(t);
    if (t < 1) frame = requestAnimationFrame(step);
  });
  return () => cancelAnimationFrame(frame);
}

export const easeOut = (t: number) => 1 - (1 - t) ** 4;

const GLYPHS = 'abcdefghijklmnopqrstuvwxyz0123456789';

/** Settles a code left to right out of random characters. */
export function scramble(el: Element, final: string, done?: () => void) {
  return tween(final.length * 35, (t) => {
    const settled = Math.floor(t * final.length);
    el.textContent = [...final].map((c, i) => (i < settled || c === '-' ? c : GLYPHS[(Math.random() * GLYPHS.length) | 0])).join('');
    if (t === 1) done?.();
  });
}

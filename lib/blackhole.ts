// Blackhole: an accretion disk seen almost edge on, its far side bent over the top of
// the hole, drawn as short streaks on a canvas. It rests as a still frame; while a card
// plays, the disk turns and a file (the blue bits) spirals in from the left and is gone.
type Streak = { r: number; a: number; len: number; o: number };
type Bit = { r: number; a: number; s: number; fall: number };

export function blackhole(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d')!;
  const TAU = Math.PI * 2, TILT = 0.24, LEAN = -0.14;
  let seed = 7;
  const rand = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  const disk = Array.from({ length: 560 }, () => ({ r: 1.5 + 3.3 * Math.pow(rand(), 1.6), a: rand() * TAU, len: 0.1 + rand() * 0.34, o: 0.45 + rand() * 0.55 }));
  const halo = Array.from({ length: 190 }, () => ({ r: 1.1 + 0.44 * Math.pow(rand(), 1.5), a: rand() * TAU, len: 0.12 + rand() * 0.3, o: 0.4 + rand() * 0.6 }));
  let w = 0, h = 0, R = 26, turn = 0, speed = 0, hot = false, until = 0, last = 0, raf = 0;
  let bits: Bit[] = [];

  const draw = () => {
    const cx = w / 2, cy = h / 2 - 10;
    const warm = (t: number, alpha: number) => `hsl(${16 + t * 20} 92% ${72 - t * 22}% / ${alpha})`;
    const streak = (p: Streak, front: boolean) => {
      const a = p.a + turn * 2.4 * Math.pow(p.r, -1.5);
      if ((Math.sin(a) > 0) !== front) return;
      const t = (p.r - 1.5) / 3.3;
      ctx.strokeStyle = warm(t, (0.28 + 0.72 * Math.pow(1 - t, 1.3)) * p.o * (0.75 - 0.25 * Math.cos(a)));
      ctx.beginPath();
      ctx.ellipse(cx, cy, p.r * R, p.r * R * TILT, LEAN, a - p.len / p.r, a);
      ctx.stroke();
    };
    const bit = (b: Bit, front: boolean) => {
      if ((Math.sin(b.a) > 0) !== front) return;
      const x = Math.cos(b.a) * b.r * R, y = Math.sin(b.a) * b.r * R * TILT;
      ctx.globalAlpha = Math.min(1, (b.r - 1) * 1.6);
      ctx.fillRect(cx + x * Math.cos(LEAN) - y * Math.sin(LEAN) - b.s / 2, cy + x * Math.sin(LEAN) + y * Math.cos(LEAN) - b.s / 2, b.s, b.s);
      ctx.globalAlpha = 1;
    };
    ctx.clearRect(0, 0, w, h);
    ctx.lineCap = 'round';
    ctx.lineWidth = 1.2;
    ctx.fillStyle = '#7cc6ff';
    disk.forEach((p) => streak(p, false));
    bits.forEach((b) => bit(b, false));
    // The far side of the disk, lensed into a ring around the hole
    halo.forEach((p) => {
      const a = p.a + turn * 0.9;
      ctx.strokeStyle = warm((p.r - 1.1) / 0.6, Math.min(1, p.o * (0.55 + 0.6 * Math.abs(Math.sin(a)))));
      ctx.beginPath();
      ctx.arc(cx, cy, p.r * R, a - p.len, a);
      ctx.stroke();
    });
    ctx.fillStyle = '#000000';
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#7cc6ff';
    disk.forEach((p) => streak(p, true));
    bits.forEach((b) => bit(b, true));
  };

  const frame = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const on = hot || now < until;
    speed += ((on ? 1 : 0) - speed) * Math.min(1, dt * 3);
    turn += dt * speed;
    bits.forEach((b) => { b.a += dt * 3.4 * Math.pow(b.r, -1.5); b.r -= dt * b.fall; });
    bits = bits.filter((b) => b.r > 1.05);
    draw();
    raf = on || speed > 0.02 || bits.length ? requestAnimationFrame(frame) : 0;
  };
  const wake = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } };

  const size = () => {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    w = canvas.clientWidth; h = canvas.clientHeight;
    R = Math.min(32, h / 5.6);
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw();
  };
  size();
  const resize = new ResizeObserver(size);
  resize.observe(canvas);

  return {
    send() {
      bits = Array.from({ length: 38 }, () => ({ r: 6.2 + Math.random() * 1.6, a: Math.PI + (Math.random() - 0.5) * 0.5, s: 1.5 + Math.random() * 1.5, fall: 1.7 + Math.random() * 0.7 }));
      until = performance.now() + 3600;
      wake();
    },
    hold(state: boolean) { hot = state; if (state) wake(); },
    destroy() { cancelAnimationFrame(raf); resize.disconnect(); },
  };
}

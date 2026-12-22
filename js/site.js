// Site motion: reveal on scroll and counting figures. One easing curve lives
// in CSS; nothing here loops. The drawings have their own host in js/figures.
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Arrival: the page headline is split into words that rise one after another, and the
  // hero drawing is assembled, its parts dropping into place in the order they are painted
  // (bench first, lid last). The parts move on `translate`, which leaves the transforms
  // the drawing sets on itself alone.
  const headline = document.querySelector('.enter h1');
  if (headline && !reduce && !headline.children.length) {
    const words = headline.textContent.trim().split(/\s+/);
    headline.textContent = '';
    words.forEach((word, i) => {
      const clip = document.createElement('span'), inner = document.createElement('span');
      clip.className = 'w';
      inner.style.setProperty('--i', i);
      inner.textContent = word;
      clip.appendChild(inner);
      headline.append(clip, i < words.length - 1 ? ' ' : '');
    });
    headline.classList.add('split');
  }
  document.addEventListener('DOMContentLoaded', () => {
    const figure = document.querySelector('.hero .figure'), svg = figure && figure.querySelector('svg');
    if (!svg || reduce) return;
    const parts = [...svg.children].filter((el) => el.tagName !== 'defs');
    parts.forEach((el, i) => el.style.setProperty('--i', (i / parts.length).toFixed(3)));
    figure.classList.add('build');
    setTimeout(() => figure.classList.remove('build'), 2200);
  });

  // Reveal: sections fade and rise once as they enter the viewport
  const revealables = document.querySelectorAll('.reveal');
  if (reduce || !('IntersectionObserver' in window)) {
    revealables.forEach((el) => el.classList.add('in'));
  } else {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        e.target.classList.add('in');
        e.target.querySelectorAll('[data-count]').forEach(count);
        io.unobserve(e.target);
      });
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.15 });
    revealables.forEach((el) => io.observe(el));
  }

  // Count: a figure tweens from 0 to its value when it first comes into view
  function count(el) {
    const to = Number(el.dataset.count);
    const fmt = (v) => (el.dataset.prefix || '') + Math.round(v).toLocaleString('en-US') + (el.dataset.suffix || '');
    if (reduce) { el.textContent = fmt(to); return; }
    const t0 = performance.now(), dur = 1100;
    const ease = (t) => 1 - Math.pow(1 - t, 4);
    const step = (now) => {
      const t = Math.min(1, (now - t0) / dur);
      el.textContent = fmt(to * ease(t));
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  if (reduce) document.querySelectorAll('[data-count]').forEach(count);

  // Contributions: a year of GitHub activity, one cell per day, drawn from
  // data/contributions.js. Cells arrive as a left-to-right wave on reveal.
  const graph = document.getElementById('contrib');
  const data = window.CONTRIBUTIONS;
  if (graph && data) {
    const counts = data.weeks.flat().map((d) => d[1]).filter((n) => n > 0).sort((a, b) => a - b);
    const q = (p) => counts[Math.min(counts.length - 1, Math.floor(p * counts.length))] || 1;
    const cuts = [q(0.25), q(0.5), q(0.75)];
    const level = (n) => (n === 0 ? 0 : n <= cuts[0] ? 1 : n <= cuts[1] ? 2 : n <= cuts[2] ? 3 : 4);
    const fmtDate = (s) => new Date(s + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    const months = document.getElementById('contrib-months');
    const readOut = document.getElementById('contrib-read');
    const idle = readOut.textContent;
    const weeks = data.weeks.length;
    let lastMonth = -1;

    data.weeks.forEach((week, c) => {
      const col = document.createElement('div');
      col.className = 'contrib-week';
      col.style.setProperty('--c', c);
      if (c < weeks - 22) col.classList.add('older');
      week.forEach(([date, n, l]) => {
        const cell = document.createElement('span');
        cell.className = 'contrib-day';
        cell.dataset.l = l ?? level(n); // GitHub's own shade when the data has it
        cell.dataset.d = date;
        cell.dataset.n = n;
        col.appendChild(cell);
      });
      graph.appendChild(col);

      // A month label sits over the first week that starts in that month
      const m = new Date(week[0][0] + 'T00:00:00').getMonth();
      const label = document.createElement('span');
      const next = data.weeks[c + 1] && new Date(data.weeks[c + 1][0][0] + 'T00:00:00').getMonth();
      if (m !== lastMonth && c < weeks - 2 && !(c === 0 && next !== m)) {
        label.textContent = new Date(week[0][0] + 'T00:00:00').toLocaleDateString('en-US', { month: 'short' });
        lastMonth = m;
      }
      if (c < weeks - 22) label.classList.add('older');
      months.appendChild(label);
    });

    document.getElementById('contrib-total').textContent = data.total.toLocaleString('en-US');
    graph.addEventListener('pointerover', (e) => {
      const d = e.target.closest('.contrib-day');
      if (!d) return;
      const n = Number(d.dataset.n);
      readOut.textContent = `${n === 0 ? 'No' : n} contribution${n === 1 ? '' : 's'} · ${fmtDate(d.dataset.d)}`;
    });
    graph.addEventListener('pointerleave', () => { readOut.textContent = idle; });
  }

  // Photo deck: a loose pile of prints. Hover spreads them like a hand of
  // cards; clicking the top print tucks it to the back, clicking any other
  // brings it to the top. On touch, a tap shuffles.
  const deck = document.getElementById('deck');
  if (deck) {
    const prints = [...deck.querySelectorAll('.print')];
    const n = prints.length;
    const deckRead = document.getElementById('deck-read');
    const tilt = [-4, 5, -7, 3, 7, -2]; // each print keeps its own lean
    let order = prints.map((_, i) => i); // order[0] is the top print
    let spread = false;

    const layout = () => {
      order.forEach((i, depth) => {
        const p = prints[i];
        let x, y, r;
        if (spread) {
          const slot = i - (n - 1) / 2; // stable fan position by identity
          x = slot * Math.min(66, (deck.clientWidth - prints[0].offsetWidth) / (n - 1)); // the fan stays in its column
          y = Math.abs(slot) * 6; r = slot * 3;
        } else {
          x = depth * 5; y = depth * -4; r = tilt[i] * (depth === 0 ? 0.4 : 1);
        }
        p.style.setProperty('--x', x + 'px');
        p.style.setProperty('--y', y + 'px');
        p.style.setProperty('--r', r + 'deg');
        p.style.zIndex = spread ? 10 + n - Math.round(Math.abs(i - (n - 1) / 2) * 2) : n - depth;
        p.classList.toggle('top', depth === 0);
      });
      deckRead.textContent = `${order[0] + 1} / ${n}`;
    };

    const toTop = (i) => { order = [i, ...order.filter((k) => k !== i)]; layout(); };
    const tuck = (i) => {
      const p = prints[i];
      if (reduce) { order = [...order.slice(1), i]; layout(); return; }
      p.classList.add('tuck');
      setTimeout(() => { order = [...order.slice(1), i]; p.classList.remove('tuck'); layout(); }, 240);
    };

    prints.forEach((p, i) => p.addEventListener('click', () => {
      if (spread) { spread = false; toTop(i); return; }
      order[0] === i ? tuck(i) : toTop(i);
    }));
    deck.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { spread = true; layout(); } });
    deck.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') { spread = false; layout(); } });
    if (!matchMedia('(hover: hover)').matches) {
      deck.closest('.deck-wrap').querySelector('.deck-hint').textContent = 'Tap to shuffle';
    }
    layout();
  }

  // PGP fingerprint: hex characters cycle and lock in left to right, like a
  // decrypt, then the check draws. Hovering the key runs it again.
  document.querySelectorAll('[data-decrypt]').forEach((el) => {
    const final = el.dataset.decrypt;
    const chip = el.closest('.pgp');
    const hex = '0123456789ABCDEF';
    let timer = null;
    const run = () => {
      if (reduce || timer) return;
      let frame = 0;
      chip.classList.add('locking');
      el.classList.add('scrambling');
      timer = setInterval(() => {
        frame++;
        let out = '', locked = 0;
        for (let i = 0; i < final.length; i++) {
          const c = final[i];
          if (c === ' ' || frame > 4 + i * 1.5) { out += c; locked++; }
          else out += hex[(Math.random() * 16) | 0];
        }
        el.textContent = out;
        if (locked > final.length * 0.6) el.classList.remove('scrambling');
        if (locked === final.length) {
          clearInterval(timer); timer = null;
          requestAnimationFrame(() => chip.classList.remove('locking'));
        }
      }, 40);
    };
    setTimeout(run, 500);
    chip.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') run(); });
  });

  // Blackhole: an accretion disk seen almost edge on, its far side bent over the top of
  // the hole, drawn as short streaks on a canvas. It rests as a still frame; while a card
  // plays, the disk turns and a file (the blue bits) spirals in from the left and is gone.
  function blackhole(canvas) {
    const ctx = canvas.getContext('2d');
    const TAU = Math.PI * 2, TILT = 0.24, LEAN = -0.14;
    let seed = 7;
    const rand = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
    const disk = Array.from({ length: 560 }, () => ({ r: 1.5 + 3.3 * Math.pow(rand(), 1.6), a: rand() * TAU, len: 0.1 + rand() * 0.34, o: 0.45 + rand() * 0.55 }));
    const halo = Array.from({ length: 190 }, () => ({ r: 1.1 + 0.44 * Math.pow(rand(), 1.5), a: rand() * TAU, len: 0.12 + rand() * 0.3, o: 0.4 + rand() * 0.6 }));
    let w = 0, h = 0, R = 26, turn = 0, speed = 0, hot = false, until = 0, last = 0, raf = 0, bits = [];

    const draw = () => {
      const cx = w / 2, cy = h / 2 - 10;
      const warm = (t, alpha) => `hsl(${16 + t * 20} 92% ${72 - t * 22}% / ${alpha})`;
      const streak = (p, front) => {
        const a = p.a + turn * 2.4 * Math.pow(p.r, -1.5);
        if ((Math.sin(a) > 0) !== front) return;
        const t = (p.r - 1.5) / 3.3;
        ctx.strokeStyle = warm(t, (0.28 + 0.72 * Math.pow(1 - t, 1.3)) * p.o * (0.75 - 0.25 * Math.cos(a)));
        ctx.beginPath();
        ctx.ellipse(cx, cy, p.r * R, p.r * R * TILT, LEAN, a - p.len / p.r, a);
        ctx.stroke();
      };
      const bit = (b, front) => {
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

    const frame = (now) => {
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
    if ('ResizeObserver' in window) new ResizeObserver(size).observe(canvas);

    return {
      send() {
        bits = Array.from({ length: 38 }, () => ({ r: 6.2 + Math.random() * 1.6, a: Math.PI + (Math.random() - 0.5) * 0.5, s: 1.5 + Math.random() * 1.5, fall: 1.7 + Math.random() * 0.7 }));
        until = performance.now() + 3600;
        wake();
      },
      hold(state) { hot = state; if (state) wake(); },
    };
  }
  const holeCanvas = document.querySelector('.work-hole canvas');
  const hole = holeCanvas && holeCanvas.getContext ? blackhole(holeCanvas) : null;

  // Work cards: each drawing plays once when its card arrives, and again under the pointer.
  // The route draws up Rysy while the altitude climbs, a file falls into the black hole as
  // its code settles out of random characters, and goclone copies a page part by part.
  const cards = [...document.querySelectorAll('[data-work]')];
  if (cards.length && !reduce) {
    const plays = {
      route(card) {
        const art = card.querySelector('.work-art'), out = card.querySelector('output');
        const from = Number(out.dataset.from), to = Number(out.dataset.to);
        art.classList.add('reset');
        art.getBoundingClientRect(); // the reset lands before the route draws again
        art.classList.remove('reset');
        const t0 = performance.now(), id = (card.run = (card.run || 0) + 1);
        const step = (now) => {
          if (id !== card.run) return;
          const t = Math.min(1, (now - t0) / 1400), eased = 1 - Math.pow(1 - t, 4);
          out.textContent = Math.round(from + (to - from) * eased).toLocaleString('en-US') + ' m';
          if (t < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      },
      code(card) {
        const el = card.querySelector('[data-scramble]'), final = el.dataset.scramble;
        if (hole) hole.send();
        const glyphs = 'abcdefghijklmnopqrstuvwxyz0123456789';
        const t0 = performance.now(), id = (card.run = (card.run || 0) + 1);
        const step = (now) => {
          if (id !== card.run) return;
          const done = Math.floor((now - t0) / 35);
          el.textContent = [...final].map((c, i) => (i < done || c === '-' ? c : glyphs[(Math.random() * glyphs.length) | 0])).join('');
          if (done < final.length) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      },
      clone(card) {
        const art = card.querySelector('.work-art'), out = card.querySelector('output');
        const parts = Number(out.dataset.parts);
        art.classList.add('reset');
        art.getBoundingClientRect();
        art.classList.remove('reset');
        const t0 = performance.now(), id = (card.run = (card.run || 0) + 1);
        const step = (now) => {
          if (id !== card.run) return;
          const t = Math.min(1, (now - t0) / 1100);
          out.textContent = `${Math.round(parts * t)} / ${parts} files`;
          if (t < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      },
    };
    cards.forEach((card) => {
      const play = plays[card.dataset.work];
      card.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') play(card); });
      card.addEventListener('focus', () => play(card));
      if (card.dataset.work === 'code' && hole) {
        card.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') hole.hold(true); });
        card.addEventListener('pointerleave', () => hole.hold(false));
      }
    });
    if ('IntersectionObserver' in window) {
      const seen = new IntersectionObserver((entries) => {
        entries.forEach((e) => {
          if (!e.isIntersecting) return;
          seen.unobserve(e.target);
          plays[e.target.dataset.work](e.target);
        });
      }, { threshold: 0.5 });
      cards.forEach((card) => seen.observe(card));
    }
  }
})();

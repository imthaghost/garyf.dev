// Site motion: reveal on scroll, counting figures, and the host for the hero's
// Hairline figure. One easing curve lives in CSS; nothing here loops.
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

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
          x = slot * 66; y = Math.abs(slot) * 6; r = slot * 3;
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

  // Hairline host: mounts the page's one figure into its [data-stage], plays
  // its tour once the figure is visible, and gives way when a real pointer arrives
  window.hairline = (figure) => {
    const stage = document.querySelector('.figure [data-stage]');
    const readEl = stage && stage.closest('.figure').querySelector('output');
    if (!stage || !window.HL) return;
    HL.inject(document);
    stage.setAttribute('data-hairline', figure.name);
    stage.setAttribute('role', 'img');
    stage.setAttribute('aria-label', figure.means);
    const svg = HL.mk('svg', { viewBox: '0 0 400 320', 'aria-hidden': 'true' }, stage);
    const read = {
      _t: 'rest',
      get textContent() { return this._t; },
      set textContent(v) { this._t = String(v ?? ''); readEl.textContent = this._t; },
    };
    figure.mount({ stage, svg, read }, figure.range[1]);
    stage.closest('.figure')?.classList.add('ready');

    if (reduce || !figure.tour) return;
    let playing = null;
    const start = () => { if (!playing) playing = HL.tour(stage, figure.tour, () => {}); };
    const stop = () => { if (playing) { playing.stop(); playing = null; } };
    const io = new IntersectionObserver(([e]) => (e.isIntersecting ? setTimeout(start, 900) : stop()));
    io.observe(stage);
    stage.addEventListener('pointerenter', (e) => { if (e.isTrusted) stop(); });
  };
})();

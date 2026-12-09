// Projects page: the Blackhole terminal types its command once when it scrolls into view,
// then prints the output line by line. Nothing loops; "replay" runs it again.
(() => {
  const term = document.querySelector('[data-term]');
  if (!term) return;
  const lines = [...term.querySelectorAll('.term-line')];
  const state = term.querySelector('[data-term-state]');
  const replay = term.querySelector('[data-term-replay]');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const glyphs = 'abcdefghijklmnopqrstuvwxyz0123456789';
  let run = 0;

  // The code settles left to right out of random characters.
  function scramble(el, id) {
    const final = el.dataset.scramble;
    const t0 = performance.now();
    return new Promise((resolve) => {
      const step = (now) => {
        if (id !== run) return resolve();
        const done = Math.floor((now - t0) / 35);
        el.textContent = [...final].map((c, i) => (i < done || c === '-' ? c : glyphs[Math.floor(Math.random() * glyphs.length)])).join('');
        if (done < final.length) requestAnimationFrame(step);
        else resolve();
      };
      requestAnimationFrame(step);
    });
  }

  async function play() {
    const id = ++run;
    term.classList.add('playing');
    lines.forEach((line) => line.classList.remove('on'));
    state.textContent = 'sending';
    for (const line of lines) {
      if (id !== run) return;
      if (line.dataset.type) {
        const text = line.dataset.type;
        line.textContent = '';
        line.classList.add('on', 'typing');
        for (let i = 1; i <= text.length; i++) {
          if (id !== run) return;
          line.textContent = text.slice(0, i);
          await wait(i < 3 ? 120 : 38);
        }
        line.classList.remove('typing');
      } else {
        await wait(Number(line.dataset.wait) || 400);
        if (id !== run) return;
        line.classList.add('on');
        const code = line.querySelector('[data-scramble]');
        if (code) await scramble(code, id);
      }
    }
    state.textContent = 'sent';
  }

  if (reduce || !('IntersectionObserver' in window)) {
    state.textContent = 'sent';
    replay.hidden = true;
    return;
  }
  replay.addEventListener('click', play);
  const io = new IntersectionObserver((entries) => {
    if (!entries[0].isIntersecting) return;
    io.disconnect();
    play();
  }, { threshold: 0.4 });
  io.observe(term);
})();

'use client';

import { useEffect, useRef } from 'react';
import { calm, scramble } from '@/lib/motion';

/**
 * The Blackhole terminal: types its command once when it scrolls into view, then prints the
 * output line by line. Nothing loops; "replay" runs it again. The finished session is what
 * the server renders.
 */
export function Terminal() {
  const ref = useRef<HTMLElement>(null);
  const replay = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const term = ref.current!;
    const button = replay.current!;
    const lines = [...term.querySelectorAll<HTMLElement>('.term-line')];
    const state = term.querySelector('[data-term-state]')!;
    if (calm()) {
      state.textContent = 'sent';
      button.hidden = true;
      return;
    }

    const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
    let run = 0;
    let stopCode: (() => void) | undefined;

    async function play() {
      const id = ++run;
      stopCode?.();
      term.classList.add('playing');
      lines.forEach((line) => line.classList.remove('on', 'typing'));
      state.textContent = 'sending';
      for (const line of lines) {
        const text = line.dataset.type;
        if (text) {
          line.textContent = '';
          line.classList.add('on', 'typing');
          for (let i = 1; i <= text.length; i++) {
            line.textContent = text.slice(0, i);
            await wait(i < 3 ? 120 : 38);
            if (id !== run) return;
          }
          line.classList.remove('typing');
        } else {
          await wait(Number(line.dataset.wait));
          if (id !== run) return;
          line.classList.add('on');
          const code = line.querySelector<HTMLElement>('[data-scramble]');
          if (code) await new Promise<void>((resolve) => { stopCode = scramble(code, code.dataset.scramble!, resolve); });
          if (id !== run) return;
        }
      }
      state.textContent = 'sent';
    }

    button.addEventListener('click', play);
    const io = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      io.disconnect();
      play();
    }, { threshold: 0.4 });
    io.observe(term);
    return () => {
      run++;
      stopCode?.();
      io.disconnect();
      button.removeEventListener('click', play);
    };
  }, []);

  return (
    <figure className="term" ref={ref}>
      <div className="term-bar mono"><span>blackhole · send a file</span><output data-term-state>idle</output></div>
      <pre className="term-body" aria-label="Sending a file with the Blackhole command line">
        <code>
          <span className="term-line" data-type="$ blackhole send ./report.pdf">$ blackhole send ./report.pdf</span>
          <span className="term-line term-out" data-wait="500">→ code: <b data-scramble="7-clockwork-crossover">7-clockwork-crossover</b></span>
          <span className="term-line term-note" data-wait="700"># they paste the code at blackhole.rs/app</span>
          <span className="term-line term-out" data-wait="900">→ key exchange ok · streaming direct</span>
          <span className="term-line term-out" data-wait="900">→ sent, nothing kept</span>
        </code>
      </pre>
      <figcaption className="figure-meta mono"><span>one guess per code</span><button className="term-replay" type="button" ref={replay}>replay</button></figcaption>
    </figure>
  );
}

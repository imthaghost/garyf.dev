'use client';

import { useEffect, useRef } from 'react';
import { calm } from '@/lib/motion';

const KEY = '608C C648 35F1 7A58';
const HEX = '0123456789ABCDEF';

/** PGP fingerprint: hex characters cycle and lock in left to right, then the check draws. Hovering runs it again. */
export function Pgp() {
  const ref = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    if (calm()) return;
    const chip = ref.current!;
    const el = chip.querySelector('.pgp-fp')!;
    let timer = 0;

    const run = () => {
      if (timer) return;
      let frame = 0;
      chip.classList.add('locking');
      el.classList.add('scrambling');
      timer = window.setInterval(() => {
        frame++;
        let out = '', locked = 0;
        for (let i = 0; i < KEY.length; i++) {
          if (KEY[i] === ' ' || frame > 4 + i * 1.5) { out += KEY[i]; locked++; }
          else out += HEX[(Math.random() * 16) | 0];
        }
        el.textContent = out;
        if (locked > KEY.length * 0.6) el.classList.remove('scrambling');
        if (locked === KEY.length) {
          clearInterval(timer);
          timer = 0;
          requestAnimationFrame(() => chip.classList.remove('locking'));
        }
      }, 40);
    };

    const arrival = setTimeout(run, 500);
    const onEnter = (e: PointerEvent) => { if (e.pointerType === 'mouse') run(); };
    chip.addEventListener('pointerenter', onEnter);
    return () => {
      clearTimeout(arrival);
      clearInterval(timer);
      chip.removeEventListener('pointerenter', onEnter);
    };
  }, []);

  return (
    <a ref={ref} className="pgp" href="https://github.com/imthaghost.gpg" title="PGP fingerprint 9B46 3288 E273 8E7C 0CE7 B84E 608C C648 35F1 7A58" aria-label="PGP public key, fingerprint ending 608C C648 35F1 7A58">
      <span className="pgp-tag">pgp</span>
      <span className="pgp-fp">{KEY}</span>
      <svg className="pgp-check" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 6 9 17l-5-5" /></svg>
    </a>
  );
}

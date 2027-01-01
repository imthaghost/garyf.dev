'use client';

import Link from 'next/link';
import { useEffect, useRef, type ReactNode } from 'react';
import { blackhole } from '@/lib/blackhole';
import { calm, easeOut, scramble, tween } from '@/lib/motion';

type Play = (card: HTMLElement) => () => void;

// Starts the card's CSS drawing over.
function redraw(card: HTMLElement) {
  const art = card.querySelector('.work-art')!;
  art.classList.add('reset');
  art.getBoundingClientRect(); // the reset lands before the drawing starts again
  art.classList.remove('reset');
}

const PLAYS = {
  // The route draws up Rysy while the altitude climbs.
  route(card) {
    const out = card.querySelector('output')!;
    redraw(card);
    return tween(1400, (t) => { out.textContent = `${Math.round(1395 + (2499 - 1395) * easeOut(t)).toLocaleString('en-US')} m`; });
  },
  // A code settles out of random characters. The file falling in is the canvas, below.
  code(card) {
    const out = card.querySelector('output')!;
    return scramble(out, '7-clockwork-crossover');
  },
  // goclone copies a page part by part.
  clone(card) {
    const out = card.querySelector('output')!;
    redraw(card);
    return tween(1100, (t) => { out.textContent = `${Math.round(10 * t)} / 10 files`; });
  },
} satisfies Record<string, Play>;

/** A project card. Its drawing plays once when the card arrives, and again under the pointer or on focus. */
export function WorkCard({ href, kind, children }: { href: string; kind: keyof typeof PLAYS; children: ReactNode }) {
  const ref = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    const card = ref.current!;
    const canvas = card.querySelector('canvas');
    const hole = canvas && blackhole(canvas);
    if (calm()) return () => hole?.destroy();

    let stop: (() => void) | undefined;
    const play = () => {
      stop?.();
      hole?.send();
      stop = PLAYS[kind](card);
    };
    const onEnter = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      hole?.hold(true);
      play();
    };
    const onLeave = () => hole?.hold(false);
    card.addEventListener('pointerenter', onEnter);
    card.addEventListener('pointerleave', onLeave);
    card.addEventListener('focus', play);
    const io = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      io.disconnect();
      play();
    }, { threshold: 0.5 });
    io.observe(card);

    return () => {
      stop?.();
      hole?.destroy();
      io.disconnect();
      card.removeEventListener('pointerenter', onEnter);
      card.removeEventListener('pointerleave', onLeave);
      card.removeEventListener('focus', play);
    };
  }, [kind]);

  return <Link ref={ref} className="work-card" href={href}>{children}</Link>;
}

'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { calm } from '@/lib/motion';

const PHOTOS = [
  ['trail-signpost', 'Gary and his white husky under a trail signpost on a foggy, snowy mountain pass'],
  ['husky-from-above', 'A white husky with blue eyes looking up from a brick path covered in autumn leaves'],
  ['shoulder-carry', 'Gary walking down a forest path carrying the husky across his shoulders'],
  ['pizza', 'Gary in a hooded coat eating a slice of pizza under a pergola'],
  ['autumn-path', 'The white husky sitting on grass beside a path under red and yellow autumn trees'],
  ['husky-hug', 'Gary smiling and holding the husky in his arms beside a car'],
];
const TILT = [-4, 5, -7, 3, 7, -2]; // each print keeps its own lean
const N = PHOTOS.length;

/**
 * A loose pile of prints. Hover spreads them like a hand of cards; clicking the top print
 * tucks it to the back, clicking any other brings it to the top. On touch, a tap shuffles.
 */
export function PhotoDeck() {
  const deck = useRef<HTMLDivElement>(null);
  const [order, setOrder] = useState(() => PHOTOS.map((_, i) => i)); // order[0] is the top print
  const [gap, setGap] = useState(0); // distance between prints while spread, 0 while piled
  const [tucking, setTucking] = useState<number | null>(null);
  const [touch, setTouch] = useState(false);

  useEffect(() => setTouch(!matchMedia('(hover: hover)').matches), []);

  // The print slides out first, then goes to the back of the pile.
  useEffect(() => {
    if (tucking === null) return;
    const timer = setTimeout(() => {
      setOrder((now) => [...now.filter((i) => i !== tucking), tucking]);
      setTucking(null);
    }, calm() ? 0 : 240);
    return () => clearTimeout(timer);
  }, [tucking]);

  const spread = () => {
    const width = deck.current!.clientWidth;
    const print = deck.current!.querySelector<HTMLElement>('.print')!.offsetWidth;
    setGap(Math.min(66, (width - print) / (N - 1))); // the fan stays in its column
  };

  const pick = (i: number) => {
    if (!gap && order[0] === i) return setTucking(i);
    setGap(0);
    setOrder([i, ...order.filter((k) => k !== i)]);
  };

  const place = (i: number) => {
    const depth = order.indexOf(i);
    const slot = i - (N - 1) / 2; // stable fan position by identity
    const [x, y, r] = gap
      ? [slot * gap, Math.abs(slot) * 6, slot * 3]
      : [depth * 5, depth * -4, TILT[i] * (depth === 0 ? 0.4 : 1)];
    return {
      '--x': `${x}px`,
      '--y': `${y}px`,
      '--r': `${r}deg`,
      zIndex: gap ? 10 + N - Math.round(Math.abs(slot) * 2) : N - depth,
    } as CSSProperties;
  };

  return (
    <div className="deck-wrap">
      <div
        className="deck"
        ref={deck}
        onPointerEnter={(e) => { if (e.pointerType === 'mouse') spread(); }}
        onPointerLeave={(e) => { if (e.pointerType === 'mouse') setGap(0); }}
      >
        {PHOTOS.map(([file, label], i) => (
          <button
            key={file}
            className={`print${order[0] === i ? ' top' : ''}${tucking === i ? ' tuck' : ''}`}
            type="button"
            aria-label={label}
            style={place(i)}
            onClick={() => pick(i)}
          >
            <img src={`/images/photos/${file}.jpg`} width={720} height={960} alt="" loading="lazy" decoding="async" draggable={false} />
          </button>
        ))}
      </div>
      <p className="deck-meta mono"><span className="deck-hint">{touch ? 'Tap to shuffle' : 'Hover to spread · click to shuffle'}</span><output>{order[0] + 1} / {N}</output></p>
    </div>
  );
}

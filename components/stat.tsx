'use client';

import { useEffect, useRef, useState } from 'react';
import { calm, easeOut, tween } from '@/lib/motion';

type Props = { value: number; prefix?: string; suffix?: string; label: string };

/** A figure that counts up to its value when it first comes into view. */
export function Stat({ value, prefix = '', suffix = '', label }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(value);

  useEffect(() => {
    if (calm()) return;
    let stop: (() => void) | undefined;
    const io = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      io.disconnect();
      stop = tween(1100, (t) => setShown(Math.round(value * easeOut(t))));
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.15 });
    io.observe(ref.current!);
    return () => { io.disconnect(); stop?.(); };
  }, [value]);

  return (
    <div className="stat" ref={ref}>
      <p className="stat-value">{`${prefix}${shown.toLocaleString('en-US')}${suffix}`}</p>
      <p className="stat-label">{label}</p>
    </div>
  );
}

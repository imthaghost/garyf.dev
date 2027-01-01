'use client';

import { useState, type PointerEvent, type ReactNode } from 'react';

const IDLE = 'Hover a day';

/** The heading and read-out around the grid: says what the day under the pointer holds. */
export function ContributionGraph({ total, children }: { total: string; children: ReactNode }) {
  const [read, setRead] = useState(IDLE);

  const onOver = (e: PointerEvent) => {
    const day = (e.target as Element).closest<HTMLElement>('.contrib-day');
    if (!day) {
      if (!(e.target as Element).closest('.contrib-grid')) setRead(IDLE);
      return;
    }
    const n = Number(day.dataset.n);
    const date = new Date(`${day.dataset.d}T00:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
    setRead(`${n === 0 ? 'No' : n} contribution${n === 1 ? '' : 's'} · ${date}`);
  };

  return (
    <div onPointerOver={onOver} onPointerLeave={() => setRead(IDLE)}>
      <div className="contrib-head">
        <h2 className="section-title"><span>{total}</span> contributions in the last year</h2>
        <output className="mono">{read}</output>
      </div>
      {children}
    </div>
  );
}

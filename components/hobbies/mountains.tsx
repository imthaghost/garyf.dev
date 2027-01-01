'use client';

import { useEffect, useRef, useState } from 'react';
import peaks from '@/data/mountains.json';

type Peak = (typeof peaks)[number];
type Terrain = {
  min: number;
  max: number;
  summit: number[];
  route: number[][];
  camps: { label: string; altitude?: number; u: number; v: number }[];
  heights: string;
};

const metres = (n: number) => `${n.toLocaleString('en-US')} m`;

const loaded = new Map<string, Promise<Terrain>>();
function loadTerrain(id: string) {
  let terrain = loaded.get(id);
  if (!terrain) {
    terrain = fetch(`/terrain/${id}.json`).then((res) => {
      if (!res.ok) throw new Error(`terrain ${id}: ${res.status}`);
      return res.json();
    });
    terrain.catch(() => loaded.delete(id)); // picking the peak again tries again
    loaded.set(id, terrain);
  }
  return terrain;
}

/** Lists the peaks in data/mountains.json and draws the selected one in 3D. */
export function Mountains() {
  const stage = useRef<HTMLDivElement>(null);
  const [peak, setPeak] = useState<Peak>();
  const [status, setStatus] = useState<'loading' | 'ready' | 'missing' | 'no-webgl'>('loading');
  const [altitude, setAltitude] = useState<number | null>(null);
  const shown = peak ?? peaks[0];

  // The address can name a peak: /hobbies#rysy
  useEffect(() => {
    setPeak(peaks.find((p) => p.id === location.hash.slice(1)) ?? peaks[0]);
  }, []);

  useEffect(() => {
    if (!peak) return;
    const host = stage.current!;
    let gone = false;
    let terrain: { destroy(): void } | null = null;
    setAltitude(null);

    (async () => {
      try {
        const [{ createTerrain }, data] = await Promise.all([import('@/lib/mountain/terrain.js'), loadTerrain(peak.id)]);
        if (gone) return; // another peak was picked while this one loaded
        // Heights arrive as base64 of little-endian 16-bit values.
        const bytes = Uint8Array.from(atob(data.heights), (c) => c.charCodeAt(0));
        // A WebGL canvas cannot be reused once its renderer is disposed, so start from a fresh one.
        host.replaceChildren(document.createElement('canvas'));
        const camps = data.camps.map((camp) => {
          const label = camp.altitude ? `${camp.label} ${camp.altitude.toLocaleString('en-US')}` : camp.label;
          const pin = document.createElement('span');
          pin.className = 'camp';
          pin.dataset.camp = '';
          const chip = document.createElement('span');
          chip.append(document.createElement('i'), label);
          pin.append(chip);
          host.append(pin);
          return { u: camp.u, v: camp.v, label };
        });
        terrain = createTerrain(host, {
          heightData: new Uint16Array(bytes.buffer),
          range: { min: data.min, max: data.max },
          summit: data.summit,
          route: data.route,
          camps,
          onAltitude: setAltitude,
        });
        setStatus(terrain ? 'ready' : 'no-webgl');
        if (location.hash.slice(1) !== peak.id) history.replaceState(null, '', `#${peak.id}`);
      } catch (error) {
        if (gone) return;
        console.error(error);
        setStatus('missing');
      }
    })();

    return () => {
      gone = true;
      terrain?.destroy();
    };
  }, [peak]);

  return (
    <>
      <figure className={`mountain${status === 'loading' ? '' : ' ready'}${status === 'no-webgl' ? ' no-webgl' : ''}`} id="mountain">
        <div className="mountain-stage" ref={stage} />
        <div className="mountain-title">
          <p className="mountain-name">{shown.name}</p>
          <p className="mono">{[metres(shown.elevation), shown.range, shown.base].filter(Boolean).join(' · ')}</p>
        </div>
        <figcaption className="figure-meta mono">
          <span>move over the mountain to read the altitude</span>
          <output>{status === 'missing' ? 'terrain missing' : metres(altitude ?? shown.elevation)}</output>
        </figcaption>
      </figure>

      <h3 className="sr-only">Peaks</h3>
      <ul className="peaks">
        {peaks.map((p) => (
          <li key={p.id}>
            <button type="button" aria-pressed={p === peak} onClick={() => setPeak(p)}>
              <span className="mono">{metres(p.elevation)}</span>
              <span className="org">{p.name}</span>
              <span className="what">{[p.route, p.date].filter(Boolean).join(' · ')}</span>
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}

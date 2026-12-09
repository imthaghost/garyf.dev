// Hobbies page: lists the peaks in data/mountains.js and draws the selected one.
// Each peak's terrain is a script, data/terrain/<id>.js, loaded the first time it is shown.
(() => {
  const figure = document.getElementById('mountain');
  const peaks = window.MOUNTAINS || [];
  if (!figure) return;

  const stage = figure.querySelector('[data-mountain-stage]');
  const nameEl = figure.querySelector('[data-mountain-name]');
  const placeEl = figure.querySelector('[data-mountain-place]');
  const readEl = figure.querySelector('[data-mountain-read]');
  const list = document.querySelector('[data-peaks]');
  const metres = (n) => `${Number(n).toLocaleString('en-US')} m`;

  const loading = {};
  const loadTerrain = (id) =>
    (loading[id] ||= new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = `data/terrain/${id}.js`;
      script.onload = () => {
        const data = window.TERRAIN?.[id];
        if (!data) return reject(new Error(id));
        // Heights arrive as base64 of little-endian 16-bit values.
        const bytes = Uint8Array.from(atob(data.heights), (c) => c.charCodeAt(0));
        resolve({ ...data, heightData: new Uint16Array(bytes.buffer) });
      };
      script.onerror = () => reject(new Error(id));
      document.head.append(script);
    }));

  let terrain = null;
  let current = null;

  async function show(peak) {
    if (current === peak.id) return;
    current = peak.id;
    list.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.id === peak.id)));
    nameEl.textContent = peak.name;
    placeEl.textContent = [metres(peak.elevation), peak.range, peak.base].filter(Boolean).join(' · ');
    readEl.textContent = metres(peak.elevation);

    let data;
    try {
      data = await loadTerrain(peak.id);
    } catch {
      readEl.textContent = 'terrain missing';
      figure.classList.add('ready');
      return;
    }
    if (current !== peak.id) return; // another peak was picked while this one loaded

    // A WebGL canvas cannot be reused once its renderer is disposed, so start from a fresh one.
    terrain?.destroy();
    stage.replaceChildren(document.createElement('canvas'));
    const camps = data.camps.map((camp) => {
      const text = camp.altitude ? `${camp.label} ${Number(camp.altitude).toLocaleString('en-US')}` : camp.label;
      const pin = document.createElement('span');
      pin.className = 'camp';
      pin.dataset.camp = '';
      const chip = document.createElement('span');
      chip.append(document.createElement('i'), text);
      pin.append(chip);
      stage.append(pin);
      return { u: camp.u, v: camp.v, label: text };
    });

    terrain = window.createMountain(stage, {
      heightData: data.heightData,
      range: { min: data.min, max: data.max },
      summit: data.summit,
      route: data.route,
      camps,
      onAltitude: (value) => (readEl.textContent = metres(value ?? peak.elevation)),
    });
    figure.classList.toggle('no-webgl', !terrain);
    figure.classList.add('ready');
    if (location.hash.slice(1) !== peak.id) history.replaceState(null, '', `#${peak.id}`);
  }

  list.replaceChildren(
    ...peaks.map((peak) => {
      const item = document.createElement('li');
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.id = peak.id;
      button.setAttribute('aria-pressed', 'false');
      const cell = (className, text) => {
        const span = document.createElement('span');
        span.className = className;
        span.textContent = text;
        return span;
      };
      button.append(cell('mono', metres(peak.elevation)), cell('org', peak.name), cell('what', [peak.route, peak.date].filter(Boolean).join(' · ')));
      button.addEventListener('click', () => show(peak));
      item.append(button);
      return item;
    }),
  );
  if (peaks.length) show(peaks.find((p) => p.id === location.hash.slice(1)) ?? peaks[0]);
  else figure.classList.add('ready');
})();

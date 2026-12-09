// Builds the 3D hero terrain for a real peak from open elevation data.
//
//   node scripts/make-terrain.mjs <name>        (name is a key in scripts/peaks.json)
//
// Each peak in peaks.json has:
//   lat, lon      the summit
//   sizeKm        width of the square of terrain to show (default 9)
//   viewFrom      compass bearing of the camera as seen from the summit (0 = from the north)
//   route         trail waypoints [{ lat, lon, label? }], start to summit; labelled ones become camps
//   gpx           (instead of route) path to a GPX track; put the labels in `camps: [{ lat, lon, label }]`
//
// It writes data/terrain/<name>.js (heights, route and camps).
// Then list the peak in data/mountains.js so it shows on the hobbies page.
// Needs Node 18 or newer, and nothing else.
// Elevation: Mapzen Terrain Tiles on AWS Open Data, about 25 m per pixel at this zoom.
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import zlib from 'node:zlib';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const name = process.argv[2];
const peaks = JSON.parse(await fs.readFile(path.join(root, 'scripts/peaks.json'), 'utf8'));
if (name === 'all') {
  // Rebuild every peak, one process each.
  const { execFileSync } = await import('node:child_process');
  for (const key of Object.keys(peaks)) execFileSync(process.execPath, [fileURLToPath(import.meta.url), key], { stdio: 'inherit' });
  process.exit(0);
}
const peak = peaks[name];
if (!peak) {
  console.error(`Unknown peak "${name}". Available: ${Object.keys(peaks).join(', ')}`);
  process.exit(1);
}

const N = 301; // must match SEG + 1 in js/mountain/terrain.js
const WORLD = 10; // terrain width in scene units
const ZOOM = 12;
const SUMMIT = { x: 0.6, z: -0.4 }; // where the summit sits in the scene, slightly off centre
const DEFAULT_BEARING = 139; // where the scene camera sits when the grid is north-up

const { sizeKm = 9, viewFrom = DEFAULT_BEARING } = peak;
let { lat: lat0, lon: lon0 } = peak;
const kmPerUnit = sizeKm / WORLD;
const turn = ((viewFrom - DEFAULT_BEARING) * Math.PI) / 180;
const KM_LAT = 111.32;
const KM_LON = 111.32 * Math.cos((lat0 * Math.PI) / 180);

// Scene position (x right, z toward the camera) <-> latitude/longitude
const toGeo = (wx, wz) => {
  const e = (wx - SUMMIT.x) * kmPerUnit;
  const n = -(wz - SUMMIT.z) * kmPerUnit;
  const east = e * Math.cos(turn) + n * Math.sin(turn);
  const north = -e * Math.sin(turn) + n * Math.cos(turn);
  return { lat: lat0 + north / KM_LAT, lon: lon0 + east / KM_LON };
};
const toGrid = ({ lat, lon }) => {
  const east = (lon - lon0) * KM_LON;
  const north = (lat - lat0) * KM_LAT;
  const e = east * Math.cos(turn) - north * Math.sin(turn);
  const n = east * Math.sin(turn) + north * Math.cos(turn);
  const wx = SUMMIT.x + e / kmPerUnit;
  const wz = SUMMIT.z - n / kmPerUnit;
  return [wx / WORLD + 0.5, wz / WORLD + 0.5];
};

// Minimal PNG reader for the elevation tiles (8-bit RGB or RGBA, not interlaced).
// Returns tightly packed RGB bytes.
function decodePng(png) {
  let width = 0;
  let height = 0;
  let channels = 3;
  const idat = [];
  for (let at = 8; at < png.length; ) {
    const length = png.readUInt32BE(at);
    const type = png.toString('latin1', at + 4, at + 8);
    const body = png.subarray(at + 8, at + 8 + length);
    if (type === 'IHDR') {
      width = body.readUInt32BE(0);
      height = body.readUInt32BE(4);
      const colorType = body[9];
      if (body[8] !== 8 || (colorType !== 2 && colorType !== 6) || body[12] !== 0) throw new Error('Unsupported PNG format in elevation tile');
      channels = colorType === 6 ? 4 : 3;
    } else if (type === 'IDAT') idat.push(body);
    at += 12 + length;
  }
  const raw = zlib.inflateSync(Buffer.concat(idat));
  const stride = width * channels;
  const pixels = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)];
    const line = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    for (let x = 0; x < stride; x++) {
      const left = x >= channels ? pixels[y * stride + x - channels] : 0;
      const up = y ? pixels[(y - 1) * stride + x] : 0;
      const upLeft = y && x >= channels ? pixels[(y - 1) * stride + x - channels] : 0;
      let predicted = 0;
      if (filter === 1) predicted = left;
      else if (filter === 2) predicted = up;
      else if (filter === 3) predicted = (left + up) >> 1;
      else if (filter === 4) {
        const p = left + up - upLeft;
        const a = Math.abs(p - left);
        const b = Math.abs(p - up);
        const c = Math.abs(p - upLeft);
        predicted = a <= b && a <= c ? left : b <= c ? up : upLeft;
      }
      pixels[y * stride + x] = (line[x] + predicted) & 255;
    }
  }
  if (channels === 3) return { data: pixels, size: width };
  const rgb = Buffer.alloc(width * height * 3);
  for (let i = 0; i < width * height; i++) pixels.copy(rgb, i * 3, i * 4, i * 4 + 3);
  return { data: rgb, size: width };
}

/* Elevation tiles */
const tiles = new Map();
const tileXY = (lat, lon) => {
  const n = 2 ** ZOOM;
  const rad = (lat * Math.PI) / 180;
  return [((lon + 180) / 360) * n, ((1 - Math.log(Math.tan(rad) + 1 / Math.cos(rad)) / Math.PI) / 2) * n];
};
async function loadTile(tx, ty) {
  const key = `${tx}/${ty}`;
  if (!tiles.has(key)) {
    const url = `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${ZOOM}/${tx}/${ty}.png`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Elevation tile ${key} failed: ${res.status}`);
    tiles.set(key, decodePng(Buffer.from(await res.arrayBuffer())));
  }
  return tiles.get(key);
}
const pixel = (px, py) => {
  const tile = tiles.get(`${Math.floor(px / 256)}/${Math.floor(py / 256)}`);
  const i = ((py % 256) * tile.size + (px % 256)) * 3;
  return tile.data[i] * 256 + tile.data[i + 1] + tile.data[i + 2] / 256 - 32768;
};
const elevation = (lat, lon) => {
  const [fx, fy] = tileXY(lat, lon).map((v) => v * 256 - 0.5);
  const x0 = Math.floor(fx);
  const y0 = Math.floor(fy);
  const dx = fx - x0;
  const dy = fy - y0;
  return (
    pixel(x0, y0) * (1 - dx) * (1 - dy) + pixel(x0 + 1, y0) * dx * (1 - dy) + pixel(x0, y0 + 1) * (1 - dx) * dy + pixel(x0 + 1, y0 + 1) * dx * dy
  );
};

// Fetch every tile the (possibly rotated) square touches.
const corners = [[-5, -5], [5, -5], [-5, 5], [5, 5]].map(([x, z]) => tileXY(...Object.values(toGeo(x, z))));
const xs = corners.map((c) => c[0]);
const ys = corners.map((c) => c[1]);
for (let tx = Math.floor(Math.min(...xs) - 0.1); tx <= Math.floor(Math.max(...xs) + 0.1); tx++) {
  for (let ty = Math.floor(Math.min(...ys) - 0.1); ty <= Math.floor(Math.max(...ys) + 0.1); ty++) await loadTile(tx, ty);
}

// Hand-entered summit coordinates are rarely exact, so move to the highest point within 250 m.
// Set "snap": false on a peak to keep the coordinates as given.
let snapped = 0;
if (peak.snap !== false) {
  let best = { h: elevation(lat0, lon0), lat: lat0, lon: lon0 };
  for (let north = -0.25; north <= 0.25; north += 0.0125) {
    for (let east = -0.25; east <= 0.25; east += 0.0125) {
      const lat = lat0 + north / KM_LAT;
      const lon = lon0 + east / KM_LON;
      const h = elevation(lat, lon);
      if (h > best.h) best = { h, lat, lon };
    }
  }
  snapped = Math.round(Math.hypot((best.lat - lat0) * KM_LAT, (best.lon - lon0) * KM_LON) * 1000);
  lat0 = best.lat;
  lon0 = best.lon;
}

/* Height grid */
const metres = new Float32Array(N * N);
let min = Infinity;
let max = -Infinity;
for (let row = 0; row < N; row++) {
  for (let col = 0; col < N; col++) {
    const { lat, lon } = toGeo((col / (N - 1) - 0.5) * WORLD, (row / (N - 1) - 0.5) * WORLD);
    const h = elevation(lat, lon);
    metres[row * N + col] = h;
    if (h < min) min = h;
    if (h > max) max = h;
  }
}
const heights = new Uint16Array(N * N);
for (let i = 0; i < heights.length; i++) heights[i] = Math.round(((metres[i] - min) / (max - min)) * 65535);

/* Route and camps */
let waypoints = peak.route ?? [];
if (peak.gpx) {
  const gpx = await fs.readFile(path.resolve(root, peak.gpx), 'utf8');
  waypoints = [...gpx.matchAll(/<trkpt[^>]*?lat="([-\d.]+)"[^>]*?lon="([-\d.]+)"|<trkpt[^>]*?lon="([-\d.]+)"[^>]*?lat="([-\d.]+)"/g)].map((m) => ({
    lat: Number(m[1] ?? m[4]),
    lon: Number(m[2] ?? m[3]),
  }));
  // A GPS track has far more points than the curve needs.
  const step = Math.max(1, Math.floor(waypoints.length / 60));
  waypoints = waypoints.filter((_, i) => i % step === 0 || i === waypoints.length - 1);
}
const round = (v) => Math.round(v * 1e4) / 1e4;
const route = waypoints.map((p) => toGrid(p).map(round));
const camps = (peak.camps ?? waypoints.filter((p) => p.label)).map((p) => {
  const [u, v] = toGrid(p).map(round);
  return { label: p.label, altitude: p.altitude ?? Math.round(elevation(p.lat, p.lon)), u, v };
});
const summitMetres = Math.round(elevation(lat0, lon0));

// One plain script per peak, so the page needs no fetch and works from a file:// URL too.
const meta = { size: N, sizeKm, min: Math.round(min), max: Math.round(max), summit: toGrid({ lat: lat0, lon: lon0 }).map(round), route, camps };
await fs.mkdir(path.join(root, 'data/terrain'), { recursive: true });
await fs.writeFile(
  path.join(root, `data/terrain/${name}.js`),
  `// Built by scripts/make-terrain.mjs. Do not edit by hand.\n(window.TERRAIN ||= {})[${JSON.stringify(name)}] = ${JSON.stringify(meta)};\n` +
    `window.TERRAIN[${JSON.stringify(name)}].heights = "${Buffer.from(heights.buffer).toString('base64')}";\n`,
);

console.log(`${name}: ${sizeKm} km square, ${Math.round(min)}-${Math.round(max)} m, summit reads ${summitMetres} m in the data (moved ${snapped} m to the high point)`);
waypoints.forEach((p, i) => (p.label || waypoints.length <= 20) && console.log(`  ${String(i).padStart(2)} ${Math.round(elevation(p.lat, p.lon))} m  ${p.label ?? ''}`));

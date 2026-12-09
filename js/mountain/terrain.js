// The mountain on the hobbies page: real elevation data drawn as a contour map in 3D,
// with the route to the summit and labels pinned along it.
//
// A plain script, so the page also works opened straight from disk: it reads three.js from
// window.THREE (js/vendors/three.min.js) and exposes window.createMountain(host, options).
//
// The data for each peak is built by scripts/make-terrain.mjs. Options:
//   heightData      Uint16Array, the elevation grid scaled to 0..65535
//   range           { min, max } in metres, so the cursor can read real altitude
//   summit, route   grid positions (0..1) of the summit and of the trail waypoints
//   camps           [{ u, v, label }] labels pinned to the closest point of the route
//   onAltitude      called with metres under the cursor, or null when it leaves
//
// Without heightData it falls back to an invented mountain grown from `seed`.
(() => {
const {
  AdditiveBlending, BufferAttribute, BufferGeometry, CatmullRomCurve3, DoubleSide, Line2, LineGeometry,
  LineMaterial, Mesh, MeshBasicMaterial, NormalBlending, PerspectiveCamera, PlaneGeometry, Points, Raycaster,
  RingGeometry, Scene, ShaderMaterial, SphereGeometry, SRGBColorSpace, Vector2, Vector3, WebGLRenderer,
} = window.THREE;

const SIZE = 10; // world width of the terrain
const HEIGHT = 2.7; // world height of the summit
const SEG = 300; // grid resolution
const N = SEG + 1;
const ROUTE_POINTS = 420;
const SNOW = 520;

// Camera presets: position and target relative to the summit, plus a screen-space offset.
const CAMERAS = {
  hero: { pos: [6.4, 4.4, 8.6], target: [-0.6, 0.9, 0.2], frame: [0.16, 0.1] },
  detail: { pos: [6.8, 4.8, 7.8], target: [0, 1, 0], frame: [0.14, 0.04] },
  figure: { pos: [6.8, 4.8, 7.8], target: [0, 1, 0], frame: [0, -0.06] },
};

const ease = {
  inOut2: (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2),
  out2: (t) => 1 - (1 - t) * (1 - t),
};
const clamp01 = (v) => Math.min(1, Math.max(0, v));

/* ---------------------------------------------------------------- noise */
const GRAD = [[1, 1], [-1, 1], [1, -1], [-1, -1], [1, 0], [-1, 0], [0, 1], [0, -1]];
const F2 = 0.5 * (Math.sqrt(3) - 1);
const G2 = (3 - Math.sqrt(3)) / 6;

function createNoise(seed) {
  const perm = new Uint8Array(512);
  const p = new Uint8Array(256);
  for (let i = 0; i < 256; i++) p[i] = i;
  let r = seed * 9301 + 49297;
  for (let i = 255; i > 0; i--) {
    r = (r * 9301 + 49297) % 233280;
    const j = Math.floor((r / 233280) * (i + 1));
    const tmp = p[i];
    p[i] = p[j];
    p[j] = tmp;
  }
  for (let i = 0; i < 512; i++) perm[i] = p[i & 255];

  const corner = (hash, x, y) => {
    const t = 0.5 - x * x - y * y;
    if (t < 0) return 0;
    const g = GRAD[hash % 8];
    return t * t * t * t * (g[0] * x + g[1] * y);
  };
  const simplex = (x, y) => {
    const s = (x + y) * F2;
    const i = Math.floor(x + s);
    const j = Math.floor(y + s);
    const t = (i + j) * G2;
    const x0 = x - (i - t);
    const y0 = y - (j - t);
    const i1 = +(x0 > y0);
    const j1 = x0 > y0 ? 0 : 1;
    const ii = i & 255;
    const jj = j & 255;
    return (
      70 *
      (corner(perm[ii + perm[jj]], x0, y0) +
        corner(perm[ii + i1 + perm[jj + j1]], x0 - i1 + G2, y0 - j1 + G2) +
        corner(perm[ii + 1 + perm[jj + 1]], x0 - 1 + 2 * G2, y0 - 1 + 2 * G2))
    );
  };
  return {
    fbm(x, y, octaves = 5) {
      let sum = 0;
      let amp = 0.5;
      let freq = 1;
      for (let o = 0; o < octaves; o++) {
        sum += amp * simplex(x * freq, y * freq);
        freq *= 2.03;
        amp *= 0.5;
      }
      return sum;
    },
    ridged(x, y, octaves = 5) {
      let sum = 0;
      let amp = 0.5;
      let freq = 1;
      let prev = 1;
      for (let o = 0; o < octaves; o++) {
        let n = 1 - Math.abs(simplex(x * freq, y * freq));
        n *= n * prev;
        prev = Math.min(1, n * 2);
        sum += n * amp;
        freq *= 2.1;
        amp *= 0.5;
      }
      return sum;
    },
  };
}

/* -------------------------------------------------------------- shaders */
const terrainVertex = /* glsl */ `
attribute float aHeight;
uniform vec3 uCursor;
uniform float uCursorOn;
uniform vec3 uRipple;
uniform float uRippleAge;
varying float vHeight;
varying vec3 vWorld;
varying vec3 vNormal;
void main() {
  vHeight = aHeight;
  vec4 world = modelMatrix * vec4(position, 1.0);
  float cd = distance(world.xz, uCursor.xz);
  world.y += 0.045 * exp(-cd * cd / 0.18) * uCursorOn;
  float rd = distance(world.xz, uRipple.xz);
  float front = uRippleAge * 2.6;
  float fade = exp(-uRippleAge * 1.6) * step(0.0, uRippleAge);
  world.y += 0.04 * sin((rd - front) * 9.0) * exp(-pow((rd - front) / 0.35, 2.0)) * fade;
  vWorld = world.xyz;
  vNormal = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * world;
}`;

const terrainFragment = /* glsl */ `
uniform vec3 uPaper;
uniform vec3 uInk;
uniform vec3 uAccent;
uniform float uLines;
uniform float uReveal;
uniform vec3 uCursor;
uniform float uCursorOn;
uniform vec3 uRipple;
uniform float uRippleAge;
uniform vec3 uCamPos;
uniform float uFogNear;
uniform float uFogFar;
uniform float uEdge;
uniform float uTime;
varying float vHeight;
varying vec3 vWorld;
varying vec3 vNormal;
void main() {
  float t = vHeight * uLines;
  float px = max(fwidth(t), 0.0001);
  float dist = abs(fract(t - 0.5) - 0.5) / px;
  float major = 1.0 - step(0.5, mod(floor(t + 0.5), 5.0));
  float width = mix(0.42, 0.85, major);
  float line = 1.0 - smoothstep(width - 0.6, width + 0.6, dist);
  float reveal = 1.0 - smoothstep(uReveal - 0.035, uReveal, vHeight);
  float front = exp(-pow((vHeight - uReveal) / 0.012, 2.0)) * step(uReveal, 1.05);
  vec3 n = normalize(vNormal);
  float shade = clamp(dot(n, normalize(vec3(-0.55, 0.85, 0.35))), 0.0, 1.0);
  float slope = 1.0 - n.y;
  vec3 ground = mix(uPaper, mix(uPaper, uInk, 0.09), (1.0 - shade) * 0.85 + slope * 0.25);
  vec3 color = mix(uPaper, ground, reveal);
  float cd = distance(vWorld.xz, uCursor.xz);
  float near = (1.0 - smoothstep(0.0, 1.1, cd)) * uCursorOn;
  float breathe = 0.34 + sin(uTime * 2.4) * 0.018;
  float ring = exp(-pow((cd - breathe) / 0.014, 2.0)) * uCursorOn;
  float pin = (1.0 - smoothstep(0.03, 0.045, cd)) * uCursorOn;
  float rd = distance(vWorld.xz, uRipple.xz);
  float rippleFront = uRippleAge * 2.6;
  float ripple = exp(-pow((rd - rippleFront) / 0.03, 2.0)) * exp(-uRippleAge * 1.8) * step(0.0, uRippleAge);
  float wake = (1.0 - smoothstep(0.0, 0.5, abs(rd - rippleFront))) * exp(-uRippleAge * 1.8) * step(0.0, uRippleAge);
  vec3 lineColor = mix(uInk, uAccent, clamp(near + wake, 0.0, 1.0));
  float low = smoothstep(0.015, 0.09, vHeight);
  float strength = (mix(0.26, 0.6, major) + near * 0.4 + wake * 0.35) * low;
  color = mix(color, lineColor, clamp(line * strength * reveal, 0.0, 1.0));
  color = mix(color, uAccent, clamp(front * 0.9 + ring * 0.85 + pin + ripple * 0.7, 0.0, 1.0));
  float fog = smoothstep(uFogNear, uFogFar, length(vWorld - uCamPos));
  color = mix(color, uPaper, fog * 0.85);
  float edge = 1.0 - smoothstep(uEdge * 0.62, uEdge * 0.96, length(vWorld.xz));
  gl_FragColor = vec4(color, edge);
}`;

const snowVertex = /* glsl */ `
attribute float aSeed;
uniform float uTime;
uniform float uPixel;
uniform vec3 uCenter;
varying float vAlpha;
void main() {
  vec3 p = position;
  float fall = mod(p.y - uTime * (0.12 + aSeed * 0.16), 4.2);
  p.y = fall + 0.2;
  p.x += sin(uTime * 0.6 + aSeed * 40.0) * 0.18 + uTime * 0.05;
  p.x = mod(p.x + 4.0, 8.0) - 4.0;
  p.z += cos(uTime * 0.5 + aSeed * 23.0) * 0.14;
  vec4 mv = modelViewMatrix * vec4(p + vec3(uCenter.x, 0.0, uCenter.z), 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = uPixel * (0.6 + aSeed * 1.4) * (6.0 / -mv.z);
  vAlpha = smoothstep(0.0, 0.5, fall) * (1.0 - smoothstep(3.4, 4.2, fall));
}`;

const snowFragment = /* glsl */ `
uniform vec3 uInk;
uniform float uOpacity;
varying float vAlpha;
void main() {
  float d = length(gl_PointCoord - 0.5);
  float a = (1.0 - smoothstep(0.2, 0.5, d)) * vAlpha * uOpacity;
  if (a < 0.01) discard;
  gl_FragColor = vec4(uInk, a);
}`;

/* --------------------------------------------------------------- helpers */
// Resolves any CSS colour (including var(--token)) to a 0..1 RGB vector.
function cssColor(host, value) {
  const probe = document.createElement('span');
  probe.style.color = value;
  host.appendChild(probe);
  const resolved = getComputedStyle(probe).color;
  host.removeChild(probe);
  const m = resolved.match(/rgba?\(([^)]+)\)/);
  if (!m) return new Vector3(1, 1, 1);
  const [r, g, b] = m[1].split(/[ ,/]+/).filter(Boolean).map(parseFloat);
  return new Vector3(r / 255, g / 255, b / 255);
}

const damp = (a, b, lambda, dt) => a + (b - a) * (1 - Math.exp(-lambda * dt));
const dampVec = (v, target, lambda, dt) => {
  const k = 1 - Math.exp(-lambda * dt);
  v.x += (target.x - v.x) * k;
  v.y += (target.y - v.y) * k;
  v.z += (target.z - v.z) * k;
};

/* ------------------------------------------------------------------ main */
function createTerrain(host, options = {}) {
  const {
    mode = 'figure',
    seed = 7,
    approach = 44,
    wiggle = 0.3,
    reach = 2.7,
    peakX = 0.06,
    peakZ = -0.04,
    sharpness = 1.6,
    lines = 34,
    camps = [],
    paper = 'var(--bg)',
    ink = 'var(--text)',
    rope = 'var(--accent)',
    intro = true,
    scrollLift = true,
    heightData = null,
    summit: summitAt = null,
    route: routeAt = null,
    range = null,
    onAltitude = null,
  } = options;
  const real = heightData && heightData.length === N * N;

  const canvas = host.querySelector('canvas');
  const labels = [...host.querySelectorAll('[data-camp]')];
  if (!canvas) return null;

  let renderer;
  try {
    renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch {
    return null; // No WebGL: the hero still works, just without the mountain.
  }
  renderer.setClearColor(0, 0);

  const animate = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const scene = new Scene();
  const camera = new PerspectiveCamera(30, 1, 0.1, 80);

  /* Height field */
  const noise = createNoise(seed);
  const heights = new Float32Array(N * N);
  let min = Infinity;
  let max = -Infinity;
  let peakIndex = 0;
  for (let z = 0; z < N && !real; z++) {
    for (let x = 0; x < N; x++) {
      const u = x / SEG - 0.5;
      const v = z / SEG - 0.5;
      const dx = u - peakX;
      const dz = v - peakZ;
      const d = Math.sqrt(dx * dx + dz * dz * 1.25);
      const cone = Math.max(0, 1 - d / 0.43) ** sharpness;
      const ridges = noise.ridged(u * 3.1 + seed * 0.37, v * 3.1 - seed * 0.21);
      const detail = noise.fbm(u * 8 + 11, v * 8 - 7, 3);
      const h = cone * (0.66 + 0.44 * ridges) + 0.09 * ridges * (1 - cone) * (1 - cone) + 0.02 * detail * cone;
      heights[z * N + x] = h;
      if (h < min) min = h;
      if (h > max) {
        max = h;
        peakIndex = z * N + x;
      }
    }
  }
  if (real) {
    // Real elevation, already scaled to 0..65535 between the lowest and highest point.
    for (let i = 0; i < heights.length; i++) heights[i] = heightData[i] / 65535;
    // Elevation data is slightly smoothed, so snap the summit to the highest cell nearby.
    const cx = Math.round((summitAt?.[0] ?? 0.5) * SEG);
    const cz = Math.round((summitAt?.[1] ?? 0.5) * SEG);
    let best = -1;
    for (let z = Math.max(0, cz - 4); z <= Math.min(SEG, cz + 4); z++) {
      for (let x = Math.max(0, cx - 4); x <= Math.min(SEG, cx + 4); x++) {
        if (heights[z * N + x] > best) {
          best = heights[z * N + x];
          peakIndex = z * N + x;
        }
      }
    }
  } else {
    for (let i = 0; i < heights.length; i++) heights[i] = (heights[i] - min) / (max - min);
  }

  const summit = new Vector3(
    ((peakIndex % N) / SEG - 0.5) * SIZE,
    heights[peakIndex] * HEIGHT,
    (Math.floor(peakIndex / N) / SEG - 0.5) * SIZE,
  );
  const heightAt = (wx, wz) => {
    const gx = Math.min(SEG, Math.max(0, (wx / SIZE + 0.5) * SEG));
    const gz = Math.min(SEG, Math.max(0, (wz / SIZE + 0.5) * SEG));
    const x0 = Math.floor(gx);
    const z0 = Math.floor(gz);
    const x1 = Math.min(SEG, x0 + 1);
    const z1 = Math.min(SEG, z0 + 1);
    const fx = gx - x0;
    const fz = gz - z0;
    const a = heights[z0 * N + x0] * (1 - fx) + heights[z0 * N + x1] * fx;
    const b = heights[z1 * N + x0] * (1 - fx) + heights[z1 * N + x1] * fx;
    return a * (1 - fz) + b * fz;
  };

  /* Terrain mesh */
  const geometry = new PlaneGeometry(SIZE, SIZE, SEG, SEG);
  geometry.rotateX(-Math.PI / 2);
  const position = geometry.attributes.position;
  const aHeight = new Float32Array(position.count);
  for (let i = 0; i < position.count; i++) {
    const h = heights[Math.floor(i / N) * N + (i % N)];
    aHeight[i] = h;
    position.setY(i, h * HEIGHT);
  }
  geometry.setAttribute('aHeight', new BufferAttribute(aHeight, 1));
  geometry.computeVertexNormals();

  const uniforms = {
    uPaper: { value: cssColor(host, paper) },
    uInk: { value: cssColor(host, ink) },
    uAccent: { value: cssColor(host, rope) },
    uLines: { value: lines },
    uReveal: { value: 1.2 },
    uCursor: { value: new Vector3(0, -10, 0) },
    uCursorOn: { value: 0 },
    uRipple: { value: new Vector3(0, -10, 0) },
    uRippleAge: { value: -1 },
    uCamPos: { value: new Vector3() },
    uFogNear: { value: 9 },
    uFogFar: { value: 22 },
    uEdge: { value: SIZE * 0.5 },
    uTime: { value: 0 },
  };
  scene.add(
    new Mesh(
      geometry,
      new ShaderMaterial({ uniforms, vertexShader: terrainVertex, fragmentShader: terrainFragment, transparent: true }),
    ),
  );

  /* Route: from a point `reach` away at `approach` degrees, bending up to the summit */
  const angle = (approach * Math.PI) / 180;
  const start = new Vector3(summit.x + Math.cos(angle) * reach, 0, summit.z + Math.sin(angle) * reach);
  const control = [];
  if (real && routeAt?.length > 1) {
    // A real trail: follow its waypoints, ending exactly on the summit.
    routeAt.forEach(([u, v]) => control.push(new Vector3((u - 0.5) * SIZE, 0, (v - 0.5) * SIZE)));
    control[control.length - 1].set(summit.x, 0, summit.z);
  }
  for (let i = 0; i <= 9 && !(real && routeAt?.length > 1); i++) {
    const t = i / 9;
    const k = 1 - (1 - t) ** 1.6;
    const bend = Math.sin(t * Math.PI * 2.2) * wiggle * (1 - t);
    control.push(
      new Vector3(
        start.x + (summit.x - start.x) * k - Math.sin(angle) * bend,
        0,
        start.z + (summit.z - start.z) * k + Math.cos(angle) * bend,
      ),
    );
  }
  const draped = new CatmullRomCurve3(control, false, 'centripetal')
    .getSpacedPoints(ROUTE_POINTS)
    .map((p) => new Vector3(p.x, heightAt(p.x, p.z) * HEIGHT + 0.06, p.z));
  draped[draped.length - 1].set(summit.x, summit.y + 0.06, summit.z);
  const route = new CatmullRomCurve3(draped, false, 'centripetal');
  const routePositions = route.getSpacedPoints(ROUTE_POINTS).flatMap((p) => [p.x, p.y, p.z]);

  const lineMaterials = [];
  const addLine = (linewidth, params = {}) => {
    const lineGeometry = new LineGeometry();
    lineGeometry.setPositions(routePositions);
    const material = new LineMaterial({ linewidth, worldUnits: false, transparent: true, ...params });
    lineMaterials.push(material);
    const line = new Line2(lineGeometry, material);
    line.computeLineDistances();
    line.frustumCulled = false;
    scene.add(line);
    return line;
  };
  // Seen through the mountain (faint), then the visible dashes, glow and solid rope.
  const ghost = addLine(2, { opacity: 0.4, depthTest: false, depthWrite: false });
  ghost.renderOrder = 2;
  const plannedGhost = addLine(1.25, { dashed: true, dashSize: 0.05, gapSize: 0.06, opacity: 0.2, depthTest: false, depthWrite: false });
  plannedGhost.renderOrder = 2;
  const planned = addLine(1.25, { dashed: true, dashSize: 0.05, gapSize: 0.06, opacity: 0.35, depthWrite: false });
  const glow = addLine(9, { opacity: 0.16, depthWrite: false });
  const solid = addLine(2.6, { depthWrite: false });
  solid.renderOrder = glow.renderOrder = planned.renderOrder = 3;

  const state = { progress: 1, planned: 1 };

  const head = new Mesh(new SphereGeometry(0.042, 24, 24), new MeshBasicMaterial({ color: 0xffffff, transparent: true, depthTest: false }));
  const pulse = new Mesh(new RingGeometry(0.07, 0.082, 48), new MeshBasicMaterial({ color: 0xffffff, transparent: true, side: DoubleSide, depthWrite: false }));
  head.renderOrder = pulse.renderOrder = 4;
  scene.add(head, pulse);

  /* Drifting snow */
  const snowGeometry = new BufferGeometry();
  const snowPositions = new Float32Array(SNOW * 3);
  const snowSeeds = new Float32Array(SNOW);
  for (let i = 0; i < SNOW; i++) {
    snowPositions[i * 3] = (Math.random() - 0.5) * 8;
    snowPositions[i * 3 + 1] = Math.random() * 4.2;
    snowPositions[i * 3 + 2] = (Math.random() - 0.5) * 8;
    snowSeeds[i] = Math.random();
  }
  snowGeometry.setAttribute('position', new BufferAttribute(snowPositions, 3));
  snowGeometry.setAttribute('aSeed', new BufferAttribute(snowSeeds, 1));
  const snowUniforms = {
    uTime: uniforms.uTime,
    uInk: uniforms.uInk,
    uCenter: { value: summit.clone() },
    uPixel: { value: 1 },
    uOpacity: { value: 0 },
  };
  const snow = new Points(
    snowGeometry,
    new ShaderMaterial({ uniforms: snowUniforms, vertexShader: snowVertex, fragmentShader: snowFragment, transparent: true, depthWrite: false, blending: AdditiveBlending }),
  );
  snow.frustumCulled = false;
  scene.add(snow);

  const applyColors = () => {
    const a = uniforms.uAccent.value;
    const k = uniforms.uInk.value;
    head.material.color.setRGB(a.x, a.y, a.z, SRGBColorSpace);
    pulse.material.color.copy(head.material.color);
    solid.material.color.setRGB(a.x, a.y, a.z, SRGBColorSpace);
    glow.material.color.copy(solid.material.color);
    ghost.material.color.copy(solid.material.color);
    plannedGhost.material.color.setRGB(k.x, k.y, k.z, SRGBColorSpace);
    planned.material.color.setRGB(k.x, k.y, k.z, SRGBColorSpace);
    const dark = uniforms.uPaper.value.x < 0.5;
    snow.material.blending = dark ? AdditiveBlending : NormalBlending;
    snow.material.needsUpdate = true;
    snowUniforms.uOpacity.value = dark ? 0.55 : 0.28;
  };
  applyColors();

  /* Camera */
  const preset = CAMERAS[mode] ?? CAMERAS.figure;
  const goal = {
    pos: new Vector3(summit.x + preset.pos[0], preset.pos[1], summit.z + preset.pos[2]),
    target: new Vector3(summit.x + preset.target[0], preset.target[1], summit.z + preset.target[2]),
  };
  if (real) {
    // Real summits sit at different heights in their square of terrain; keep each one framed alike.
    const lift = summit.y - HEIGHT * 0.9;
    goal.pos.y += lift;
    goal.target.y += lift;
  }
  const restY = goal.pos.y;
  const current = { pos: new Vector3(), target: new Vector3(), primed: false };
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  const finePointer = window.matchMedia('(pointer: fine)').matches;
  const drift = animate ? (finePointer ? 1 : 0.4) : 0;
  const frame = { x: 0, y: 0 };

  const routeSamples = route.getSpacedPoints(ROUTE_POINTS);
  const campPoints = camps.map((camp) => {
    let t = camp.t ?? 1;
    if (camp.u != null) {
      // Placed by map position: find the closest point on the route.
      const cx = (camp.u - 0.5) * SIZE;
      const cz = (camp.v - 0.5) * SIZE;
      let nearest = Infinity;
      routeSamples.forEach((s, i) => {
        const d = (s.x - cx) ** 2 + (s.z - cz) ** 2;
        if (d < nearest) {
          nearest = d;
          t = i / ROUTE_POINTS;
        }
      });
    }
    const p = route.getPointAt(clamp01(t)).clone();
    p.y -= 0.06;
    return p;
  });

  let width = 0;
  let height = 0;
  const resize = () => {
    width = Math.min(host.clientWidth, 4096);
    height = Math.min(host.clientHeight, 4096);
    if (!width || !height) return;
    const ratio = Math.max(0.25, Math.min(window.devicePixelRatio || 1, 1.75, Math.sqrt(4e6 / Math.max(1, width * height))));
    renderer.setPixelRatio(ratio);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.fov = width < 768 ? 42 : 30;
    camera.updateProjectionMatrix();
    lineMaterials.forEach((m) => m.resolution.set(width, height));
    snowUniforms.uPixel.value = ratio * (width < 768 ? 2.2 : 3);
    const narrow = width < 1024;
    frame.x = narrow ? 0 : preset.frame[0];
    frame.y = narrow && mode !== 'figure' ? -0.1 : preset.frame[1];
  };

  /* Pointer: find where the cursor ray hits the terrain */
  const raycaster = new Raycaster();
  const ndc = new Vector2();
  const probe = new Vector3();
  const hitTest = (clientX, clientY) => {
    const rect = canvas.getBoundingClientRect();
    ndc.set(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
    const { origin, direction } = raycaster.ray;
    let last = 0;
    for (let t = 0.5; t < 40; t += 0.08) {
      probe.copy(direction).multiplyScalar(t).add(origin);
      if (Math.abs(probe.x) > SIZE / 2 || Math.abs(probe.z) > SIZE / 2) {
        last = t;
        continue;
      }
      if (probe.y <= heightAt(probe.x, probe.z) * HEIGHT) {
        let lo = last;
        let hi = t;
        for (let i = 0; i < 8; i++) {
          const mid = (lo + hi) / 2;
          probe.copy(direction).multiplyScalar(mid).add(origin);
          if (probe.y <= heightAt(probe.x, probe.z) * HEIGHT) hi = mid;
          else lo = mid;
        }
        probe.copy(direction).multiplyScalar(hi).add(origin);
        return Math.hypot(probe.x, probe.z) < SIZE * 0.47 ? probe.clone() : null;
      }
      last = t;
    }
    return null;
  };

  // Report the altitude under the cursor, in steps of 5 m and not on every frame.
  let lastAltitude = null;
  let lastReport = 0;
  const report = (metres) => {
    if (!onAltitude || !range) return;
    if (metres === null) {
      if (lastAltitude !== null) onAltitude((lastAltitude = null));
      return;
    }
    const value = Math.round(metres / 5) * 5;
    const now = performance.now();
    if (value === lastAltitude || now - lastReport < 90) return;
    lastReport = now;
    onAltitude((lastAltitude = value));
  };

  const cursorGoal = new Vector3(0, -10, 0);
  let cursorOn = 0;
  let pendingPointer = null;
  let snapCursor = true;
  const resolvePointer = () => {
    if (!pendingPointer) return;
    const { x, y } = pendingPointer;
    pendingPointer = null;
    const hit = hitTest(x, y);
    if (hit) {
      cursorGoal.copy(hit);
      if (snapCursor) uniforms.uCursor.value.copy(hit);
      snapCursor = false;
      cursorOn = 1;
      if (range) report(range.min + (hit.y / HEIGHT) * (range.max - range.min));
    } else {
      cursorOn = 0;
      report(null);
    }
  };

  let time = 0;
  let last = performance.now();
  let rippleAt = -10;
  let running = false;
  let visible = true;
  let raf = 0;
  let drawn = -1;
  const offset = new Vector3();
  const projected = new Vector3();

  const render = (dt = 0) => {
    if (!current.primed || dt === 0) {
      current.pos.copy(goal.pos);
      current.target.copy(goal.target);
      current.primed = true;
    } else {
      dampVec(current.pos, goal.pos, 9, dt);
      dampVec(current.target, goal.target, 9, dt);
    }
    resolvePointer();
    pointer.x = damp(pointer.x, pointer.tx, 3.5, dt || 1);
    pointer.y = damp(pointer.y, pointer.ty, 3.5, dt || 1);
    uniforms.uCursorOn.value = damp(uniforms.uCursorOn.value, cursorOn, 7, dt || 1);
    dampVec(uniforms.uCursor.value, cursorGoal, 18, dt || 1);
    uniforms.uRippleAge.value = time - rippleAt < 3 ? time - rippleAt : -1;

    // Slow orbit plus a little parallax from the pointer
    const yaw = Math.sin(time * 0.12) * 0.06 * drift + pointer.x * 0.16 * drift;
    offset.copy(current.pos).sub(current.target);
    const cos = Math.cos(yaw);
    const sin = Math.sin(yaw);
    camera.position.set(
      current.target.x + offset.x * cos - offset.z * sin,
      current.pos.y - pointer.y * 0.6 * drift,
      current.target.z + offset.x * sin + offset.z * cos,
    );
    camera.lookAt(current.target);
    if (width && height) camera.setViewOffset(width, height, -frame.x * width, -frame.y * height, width, height);
    uniforms.uCamPos.value.copy(camera.position);
    uniforms.uTime.value = time;

    const progress = clamp01(state.progress);
    const count = Math.round(progress * ROUTE_POINTS);
    if (count !== drawn) {
      solid.geometry.instanceCount = count;
      glow.geometry.instanceCount = count;
      ghost.geometry.instanceCount = count;
      drawn = count;
    }
    solid.visible = glow.visible = ghost.visible = count > 0;
    const plannedOpacity = 0.35 * state.planned;
    planned.material.opacity = plannedOpacity;
    planned.visible = plannedOpacity > 0.005;
    planned.material.dashOffset = -time * 0.04;
    plannedGhost.material.opacity = 0.2 * state.planned;
    plannedGhost.visible = planned.visible;
    plannedGhost.material.dashOffset = planned.material.dashOffset;

    head.position.copy(route.getPointAt(progress)).y += 0.03;
    pulse.position.copy(head.position);
    pulse.lookAt(camera.position);
    const beat = (time * 0.9) % 1;
    pulse.scale.setScalar(1 + beat * 1.6);
    pulse.material.opacity = Math.max(0, 1 - beat) * 0.8;
    head.visible = pulse.visible = uniforms.uReveal.value > 1;
    snow.visible = uniforms.uReveal.value > 0.6;

    labels.forEach((label, i) => {
      const point = campPoints[i];
      if (!point) return;
      projected.copy(point).project(camera);
      const onScreen = projected.z < 1 && Math.abs(projected.x) < 1.1 && Math.abs(projected.y) < 1.1;
      label.style.transform = `translate3d(${((projected.x * 0.5 + 0.5) * width).toFixed(1)}px, ${((-projected.y * 0.5 + 0.5) * height).toFixed(1)}px, 0)`;
      label.style.visibility = onScreen ? '' : 'hidden';
    });

    renderer.render(scene, camera);
  };

  resize();
  const resizeObserver = new ResizeObserver(() => {
    resize();
    if (!running) render();
  });
  resizeObserver.observe(host);

  /* Intro: contours rise from the base, then the route is drawn and the camps appear */
  const reveal = { start: 0, running: false };
  if (animate && intro) {
    uniforms.uReveal.value = 0;
    state.progress = 0;
    state.planned = 0;
    labels.forEach((label) => (label.style.opacity = '0'));
    reveal.running = true;
  }
  const span = (t, from, length) => clamp01((t - from) / length);
  const playIntro = (t) => {
    uniforms.uReveal.value = 1.06 * ease.inOut2(span(t, 0, 2.2));
    state.planned = ease.out2(span(t, 1.2, 0.8));
    state.progress = ease.inOut2(span(t, 1.4, 2.6));
    labels.forEach((label, i) => (label.style.opacity = String(ease.out2(span(t, 2 + i * 0.25, 0.6)))));
    if (t > 4.2) {
      reveal.running = false;
      uniforms.uReveal.value = 1.06;
    }
  };

  /* Events */
  const section = host.closest('section') || host.parentElement || host;
  const onPointerMove = (e) => {
    pointer.tx = e.clientX / window.innerWidth - 0.5;
    pointer.ty = e.clientY / window.innerHeight - 0.5;
    pendingPointer = { x: e.clientX, y: e.clientY };
    if (!running) {
      resolvePointer();
      render();
    }
  };
  const onPointerLeave = () => {
    pendingPointer = null;
    cursorOn = 0;
    snapCursor = true;
    pointer.tx = 0;
    pointer.ty = 0;
    report(null);
  };
  const onPointerDown = (e) => {
    if (e.button !== 0) return;
    const hit = hitTest(e.clientX, e.clientY);
    if (hit) {
      uniforms.uRipple.value.copy(hit);
      rippleAt = time;
    }
  };
  section.addEventListener('pointermove', onPointerMove);
  section.addEventListener('pointerleave', onPointerLeave);
  section.addEventListener('pointerdown', onPointerDown);

  // The camera rises a little as the hero scrolls away.
  const onScroll = () => {
    if (!scrollLift) return;
    const rect = section.getBoundingClientRect();
    const p = clamp01(-rect.top / Math.max(1, rect.height));
    goal.pos.y = restY + p * (mode === 'hero' ? 2.2 : 1.2);
  };

  const tick = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    time += dt;
    last = now;
    if (reveal.running) {
      reveal.start ||= time;
      playIntro(time - reveal.start);
    }
    render(dt);
    raf = requestAnimationFrame(tick);
  };
  const startLoop = () => {
    if (running || !visible || document.hidden || !animate) return;
    running = true;
    last = performance.now();
    raf = requestAnimationFrame(tick);
  };
  const stopLoop = () => {
    running = false;
    cancelAnimationFrame(raf);
  };

  const intersection = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) startLoop();
    else stopLoop();
  });
  intersection.observe(host);
  const onVisibility = () => (document.hidden ? stopLoop() : startLoop());
  document.addEventListener('visibilitychange', onVisibility);
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Follow the site's light/dark switch, which toggles a class on <html>.
  const onScheme = () =>
    requestAnimationFrame(() => {
      uniforms.uPaper.value.copy(cssColor(host, paper));
      uniforms.uInk.value.copy(cssColor(host, ink));
      uniforms.uAccent.value.copy(cssColor(host, rope));
      applyColors();
      if (!running) render();
    });
  const scheme = new MutationObserver(onScheme);
  scheme.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

  if (animate) startLoop();
  else render();

  return {
    destroy() {
      stopLoop();
      intersection.disconnect();
      resizeObserver.disconnect();
      scheme.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('scroll', onScroll);
      section.removeEventListener('pointermove', onPointerMove);
      section.removeEventListener('pointerleave', onPointerLeave);
      section.removeEventListener('pointerdown', onPointerDown);
      scene.traverse((object) => {
        object.geometry?.dispose?.();
        const material = object.material;
        (Array.isArray(material) ? material : material ? [material] : []).forEach((m) => m.dispose());
      });
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}

window.createMountain = createTerrain;
})();

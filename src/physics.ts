// Two galaxies, after Toomre & Toomre (1972): each is a heavy halo, and the stars are weightless tracers that
// feel both. That is what makes tails, bridges and rings, and it is cheap enough for hundreds of thousands of stars.
// Units: kiloparsecs, millions of years, 1e10 solar masses.

export const G = 0.0449850;
export type V3 = [number, number, number];
export interface Halo { mass: number; size: number }
/** `spin` 1 turns the same way as the two galaxies swing past each other, -1 against it. */
export interface Disc { tilt: number; turn: number; spin: 1 | -1; radius: number }
export interface Setup {
  a: Halo & Disc; b: Halo & Disc;
  gap: number;                   // starting separation
  toward: number; across: number;  // starting speed as a share of escape speed: straight in, and sideways
  lift: number;                  // how far out of the plane the intruder starts, degrees
  years: number;                 // how long to follow it
}
export const SOFT = 0.35;

/** Pull per unit distance toward a halo whose rotation curve is flat out to about `size`. */
export const pull = (h: Halo, r2: number) => { const r = Math.sqrt(r2 + SOFT * SOFT); return G * h.mass / (r * r * (r + h.size)); };
export const depth = (h: Halo, r: number) => { const s = Math.sqrt(r * r + SOFT * SOFT); return -(G * h.mass / h.size) * Math.log(1 + h.size / s); };
export const circular = (h: Halo, r: number) => Math.sqrt(pull(h, r * r)) * r;

const sub = (p: V3, q: V3): V3 => [p[0] - q[0], p[1] - q[1], p[2] - q[2]];
const len = (p: V3) => Math.hypot(...p);
export interface Track { a: Float32Array; b: Float32Array; gap: Float32Array; steps: number; va: V3; vb: V3 }

/** The two centres, one entry for every million years. They slow each other down as their halos overlap, and merge. */
export function track(s: Setup): Track {
  const n = Math.round(s.years), a = new Float32Array((n + 1) * 3), b = new Float32Array((n + 1) * 3), gap = new Float32Array(n + 1);
  const M = s.a.mass + s.b.mass, fa = s.b.mass / M, fb = s.a.mass / M, up = s.lift * Math.PI / 180;
  const escape = Math.sqrt(-2 * (depth(s.a, s.gap) + depth(s.b, s.gap)));
  let x: V3 = [s.gap * Math.cos(up), s.gap * Math.sin(up), 0];
  let v: V3 = [-escape * s.toward * Math.cos(up), -escape * s.toward * Math.sin(up), escape * s.across];
  const first = v;
  const force = (p: V3, w: V3): V3 => {
    const r2 = p[0] ** 2 + p[1] ** 2 + p[2] ** 2, r = Math.sqrt(r2 + SOFT * SOFT), k = pull(s.a, r2) + pull(s.b, r2);
    // Chandrasekhar's drag, with the density of the bigger halo at this distance
    const big = s.a.mass >= s.b.mass ? s.a : s.b, small = Math.min(s.a.mass, s.b.mass), rho = big.mass * big.size / (4 * Math.PI * (r2 + 4) * (r + big.size) ** 2), sigma = 0.16, q = 4 * Math.PI * G * G * small * rho * 0.42 / (w[0] ** 2 + w[1] ** 2 + w[2] ** 2 + sigma * sigma) ** 1.5;
    return [-k * p[0] - q * w[0], -k * p[1] - q * w[1], -k * p[2] - q * w[2]];
  };
  const SUB = 8, h = 1 / SUB;
  for (let i = 0; i <= n; i++) {
    for (let c = 0; c < 3; c++) { a[i * 3 + c] = -x[c] * fa; b[i * 3 + c] = x[c] * fb; }
    gap[i] = len(x);
    for (let j = 0; j < SUB; j++) {
      let f = force(x, v);
      v = [v[0] + f[0] * h / 2, v[1] + f[1] * h / 2, v[2] + f[2] * h / 2];
      x = [x[0] + v[0] * h, x[1] + v[1] * h, x[2] + v[2] * h];
      f = force(x, v);
      v = [v[0] + f[0] * h / 2, v[1] + f[1] * h / 2, v[2] + f[2] * h / 2];
    }
  }
  return { a, b, gap, steps: n, va: [-first[0] * fa, -first[1] * fa, -first[2] * fa], vb: [first[0] * fb, first[1] * fb, first[2] * fb] };
}
/** Times of closest approach, and the moment the two centres stop parting. */
export function chapters(t: Track) {
  const meet: number[] = [];
  for (let i = 2; i < t.steps; i++) if (t.gap[i] < t.gap[i - 1] && t.gap[i] <= t.gap[i + 1]) meet.push(i);
  let merged = -1;
  for (let i = t.steps; i >= 0 && t.gap[i] < 3; i--) merged = i;
  return { meet: meet.filter((m) => merged < 0 || m < merged).slice(0, 3), merged };
}

export function rng(seed: number) { let s = seed >>> 0; return () => { s = s + 0x6d2b79f5 >>> 0; let q = Math.imul(s ^ s >>> 15, 1 | s); q = q + Math.imul(q ^ q >>> 7, 61 | q) ^ q; return ((q ^ q >>> 14) >>> 0) / 4294967296; }; }
/** turn a disc lying flat (y up) to its place in space */
export function lay(d: Disc, p: V3): V3 {
  const i = d.tilt * Math.PI / 180, w = d.turn * Math.PI / 180, y = p[1] * Math.cos(i) - p[2] * Math.sin(i), z = p[1] * Math.sin(i) + p[2] * Math.cos(i);
  return [p[0] * Math.cos(w) + z * Math.sin(w), y, -p[0] * Math.sin(w) + z * Math.cos(w)];
}
/** One star on a disc: position and velocity relative to its galaxy. */
export function orbiting(g: Halo & Disc, r: number, angle: number, height = 0, kick: V3 = [0, 0, 0]): [V3, V3] {
  const v = circular(g, r) * g.spin;
  return [lay(g, [r * Math.cos(angle), height, r * Math.sin(angle)]), lay(g, [-v * Math.sin(angle) + kick[0], kick[1], v * Math.cos(angle) + kick[2]])];
}
export const STRIDE = 8;                                        // x y z, warmth, vx vy vz, which galaxy
/** Stars are shuffled between the galaxies, so any first part of the list is still a fair picture. */
export function stars(s: Setup, t: Track, n: number, seed = 71) {
  const out = new Float32Array(n * STRIDE), rnd = rng(seed), share = s.a.mass ** 0.85 / (s.a.mass ** 0.85 + s.b.mass ** 0.85);
  const bell = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd());
  for (let i = 0; i < n; i++) {
    const mine = rnd() < share, g = mine ? s.a : s.b, c = mine ? t.a : t.b, u = mine ? t.va : t.vb;
    let p: V3, v: V3, warm: number;
    if (rnd() < 0.14) {
      // the bulge: round, old, going every which way
      const r = g.radius * 0.055 * Math.min(6, 1 / Math.sqrt(1 / Math.max(1e-3, rnd()) - 0.98)), y = 2 * rnd() - 1, a = rnd() * 2 * Math.PI, k = Math.sqrt(1 - y * y), q = Math.max(r, 0.05), w = circular(g, q) * 0.95;
      p = lay(g, [q * k * Math.cos(a), q * y * 0.75, q * k * Math.sin(a)]);
      let d: V3 = [bell(), bell(), bell()]; const m = (d[0] * p[0] + d[1] * p[1] + d[2] * p[2]) / (q * q); d = [d[0] - m * p[0], d[1] - m * p[1], d[2] - m * p[2]]; const l = len(d) || 1;
      v = [d[0] / l * w, d[1] / l * w, d[2] / l * w]; warm = 1.2 + rnd() * 0.4;
    } else {
      const Rd = g.radius * 0.24; let r: number, a: number;
      do { r = -Rd * Math.log((1 - rnd()) * (1 - rnd())); } while (r > g.radius * (0.92 + 0.12 * rnd()) || r < 0.3);
      const arm = (q: number) => 1 + 0.75 * Math.cos(2 * (q - g.spin * -2.6 * Math.log(r / Rd + 0.35)));
      do a = rnd() * 2 * Math.PI; while (rnd() * 1.75 > arm(a));
      const w = 0.018 * (0.4 + Math.exp(-r / Rd));
      [p, v] = orbiting(g, r, a, bell() * 0.13, [bell() * w, bell() * w * 0.5, bell() * w]);
      const young = arm(a) / 1.75 * Math.min(1, r / (Rd * 1.6));
      warm = 0.95 - 0.55 * Math.min(1, r / g.radius) - 0.42 * young * rnd() + 0.12 * bell(); if (rnd() < 0.008 * young) warm = -1;       // a few clouds where stars are being born
    }
    const o = i * STRIDE;
    for (let k = 0; k < 3; k++) { out[o + k] = p[k] + c[k]; out[o + 4 + k] = v[k] + u[k]; }
    out[o + 3] = warm; out[o + 7] = mine ? 0 : 1;
  }
  return out;
}
/** The same step the graphics card takes, for one star. dt is +1 or -1 million years. */
export function drift(s: Setup, t: Track, p: V3, v: V3, i: number, dt: 1 | -1): [V3, V3] {
  const at = (w: Float32Array, k: number): V3 => [w[k * 3], w[k * 3 + 1], w[k * 3 + 2]];
  const acc = (q: V3, k: number): V3 => { const da = sub(at(t.a, k), q), db = sub(at(t.b, k), q), fa = pull(s.a, da[0] ** 2 + da[1] ** 2 + da[2] ** 2), fb = pull(s.b, db[0] ** 2 + db[1] ** 2 + db[2] ** 2); return [da[0] * fa + db[0] * fb, da[1] * fa + db[1] * fb, da[2] * fa + db[2] * fb]; };
  let f = acc(p, i);
  const w: V3 = [v[0] + f[0] * dt / 2, v[1] + f[1] * dt / 2, v[2] + f[2] * dt / 2], q: V3 = [p[0] + w[0] * dt, p[1] + w[1] * dt, p[2] + w[2] * dt];
  f = acc(q, i + dt);
  return [q, [w[0] + f[0] * dt / 2, w[1] + f[1] * dt / 2, w[2] + f[2] * dt / 2]];
}

const mk = (mass: number, tilt: number, turn: number, spin: 1 | -1, radius: number): Halo & Disc => ({ mass, size: 15 * Math.sqrt(mass / 36), tilt, turn, spin, radius });
export const galaxy = mk;
export const SCENES = {
  antennae: { a: mk(36, 28, 20, 1, 17), b: mk(36, -32, 200, 1, 17), gap: 62, toward: 0.78, across: 0.27, lift: 0, years: 1900 },
  whirlpool: { a: mk(40, 12, 0, 1, 19), b: mk(13, 60, 40, 1, 8), gap: 52, toward: 0.6, across: 0.36, lift: 16, years: 2000 },
  cartwheel: { a: mk(38, 0, 0, 1, 19), b: mk(17, 74, 20, 1, 7), gap: 48, toward: 0.98, across: 0.012, lift: 84, years: 1000 },
  home: { a: mk(34, 18, 30, 1, 16), b: mk(46, 62, -40, 1, 22), gap: 88, toward: 0.8, across: 0.17, lift: 8, years: 1800 },
} satisfies Record<string, Setup>;
export type SceneId = keyof typeof SCENES;

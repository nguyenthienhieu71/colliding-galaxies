import { describe, expect, it } from 'vitest';
import { SCENES, STRIDE, chapters, circular, depth, drift, galaxy, orbiting, pull, stars, track, type Setup, type V3 } from './physics';

const far: Setup = { a: galaxy(36, 0, 0, 1, 17), b: galaxy(1e-6, 0, 0, 1, 5), gap: 4000, toward: 0, across: 0, lift: 0, years: 1500 };
const KMS = 977.8;                                               // kpc per Myr in km/s
describe('one galaxy left alone', () => {
  const t = track(far);
  it('spins at the 200 to 280 km/s real spirals do, and flat', () => { for (const r of [5, 8, 12, 16]) { const v = circular(far.a, r) * KMS; expect(v).toBeGreaterThan(200); expect(v).toBeLessThan(290); } });
  it('keeps a star on its circle for a billion and a half years', () => {
    let [p, v] = orbiting(far.a, 8, 1);
    const c: V3 = [t.a[0], t.a[1], t.a[2]]; p = [p[0] + c[0], p[1] + c[1], p[2] + c[2]];
    for (let i = 0; i < 1499; i++) { [p, v] = drift(far, t, p, v, i, 1); expect(Math.abs(Math.hypot(p[0] - t.a[i * 3 + 3], p[1] - t.a[i * 3 + 4], p[2] - t.a[i * 3 + 5]) - 8)).toBeLessThan(0.1); }
  });
  it('has a force that is the slope of its potential', () => { for (const r of [2, 9, 30]) expect((depth(far.a, r + 1e-4) - depth(far.a, r - 1e-4)) / 2e-4).toBeCloseTo(pull(far.a, r * r) * r, 5); });
});
describe.each(Object.keys(SCENES) as (keyof typeof SCENES)[])('%s', (id) => {
  const s: Setup = SCENES[id], t = track(s), c = chapters(t);
  it('meets while you are watching', () => { expect(c.meet.length + (c.merged > 0 ? 1 : 0)).toBeGreaterThan(0); expect(c.meet[0] ?? c.merged).toBeLessThan(s.years * 0.5); });
  it('keeps the centre of mass still', () => { for (const i of [0, 300, t.steps]) for (let k = 0; k < 3; k++) expect(t.a[i * 3 + k] * s.a.mass + t.b[i * 3 + k] * s.b.mass).toBeCloseTo(0, 2); });
  it('plays backwards to where it began', () => {
    let [p, v] = orbiting(s.a, 9, 2); const p0: V3 = p = [p[0] + t.a[0], p[1] + t.a[1], p[2] + t.a[2]]; v = [v[0] + t.va[0], v[1] + t.va[1], v[2] + t.va[2]];
    const n = Math.min(900, t.steps);
    for (let i = 0; i < n; i++) [p, v] = drift(s, t, p, v, i, 1);
    expect(Math.hypot(p[0] - p0[0], p[1] - p0[1], p[2] - p0[2])).toBeGreaterThan(3);
    for (let i = n; i > 0; i--) [p, v] = drift(s, t, p, v, i, -1);
    expect(Math.hypot(p[0] - p0[0], p[1] - p0[1], p[2] - p0[2])).toBeLessThan(1e-3);
  });
  it('starts every star inside its galaxy', () => {
    const n = 4000, d = stars(s, t, n); let mine = 0;
    for (let i = 0; i < n; i++) { const o = i * STRIDE, w = d[o + 7] ? t.b : t.a, g = d[o + 7] ? s.b : s.a; mine += 1 - d[o + 7]; expect(Math.hypot(d[o] - w[0], d[o + 1] - w[1], d[o + 2] - w[2])).toBeLessThan(g.radius * 1.1); }
    expect(mine).toBeGreaterThan(n * 0.3);
  });
});
it('merges the Antennae but not before they part once', () => { const c = chapters(track(SCENES.antennae)); expect(c.meet.length).toBeGreaterThan(0); expect(c.merged).toBeGreaterThan(c.meet[0] + 150); });
it('throws long tails only when the discs turn with the encounter, as Toomre and Toomre found', () => {
  const flung = (spin: 1 | -1) => {
    const s: Setup = { ...SCENES.antennae, a: { ...SCENES.antennae.a, spin }, b: { ...SCENES.antennae.b, spin } }, t = track(s), n = 500, last = 800, d = stars(s, t, n); let out = 0;
    for (let i = 0; i < n; i++) { const o = i * STRIDE; let p: V3 = [d[o], d[o + 1], d[o + 2]], v: V3 = [d[o + 4], d[o + 5], d[o + 6]]; for (let k = 0; k < last; k++) [p, v] = drift(s, t, p, v, k, 1); const q = last * 3; if (Math.min(Math.hypot(p[0] - t.a[q], p[1] - t.a[q + 1], p[2] - t.a[q + 2]), Math.hypot(p[0] - t.b[q], p[1] - t.b[q + 1], p[2] - t.b[q + 2])) > 30) out++; }
    return out / n;
  };
  const along = flung(1), against = flung(-1);
  expect(along).toBeGreaterThan(0.06); expect(along).toBeGreaterThan(against * 2.5);
});

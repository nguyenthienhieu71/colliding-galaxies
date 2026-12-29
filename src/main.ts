import './style.css';
import { SCENES, chapters, drift, galaxy, lay, orbiting, stars, track, type SceneId, type Setup, type Track, type V3 } from './physics';
import { Stage, type Eye } from './stage';
import { current, heading, num, setLang, t, type Key } from './words';

const $ = <T extends HTMLElement>(s: string) => document.querySelector(s) as T;
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a: V3): V3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const canvas = $<HTMLCanvasElement>('#space'), slider = $<HTMLInputElement>('#time'), form = $<HTMLFormElement>('#build'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const KLY = 3.2616;                                              // a kiloparsec in thousands of light years
type Id = SceneId | 'own';
const ORDER: Id[] = ['home', 'antennae', 'whirlpool', 'cartwheel', 'own'];
const LOOK: Record<Id, [number, number]> = { home: [0.5, 0.62], antennae: [0.2, 1.0], whirlpool: [0.3, 1.0], cartwheel: [0.6, 0.5], own: [0.4, 0.7] };

/* ---------- a collision of your own, kept in the address bar ---------- */
const own = { mass: 60, across: 24, toward: 75, lift: 10, tiltA: 20, tiltB: 50, a: 1 as 1 | -1, b: 1 as 1 | -1 };
type Dial = 'mass' | 'across' | 'toward' | 'lift' | 'tiltA' | 'tiltB';
const dials = [...form.querySelectorAll<HTMLInputElement>('input')];
function read(hash: string) {
  const v = hash.replace(/^#/, '').split(',').map(Number);
  if (v.length !== 8 || !v.every(Number.isFinite)) return false;
  dials.forEach((d, i) => { own[d.name as Dial] = clamp(Math.round(v[i]), +d.min, +d.max); });
  own.a = v[6] < 0 ? -1 : 1; own.b = v[7] < 0 ? -1 : 1;
  return true;
}
const write = () => `#${[...dials.map((d) => own[d.name as Dial]), own.a, own.b].join(',')}`;
const built = (): Setup => ({ a: galaxy(36, own.tiltA, 15, own.a, 17), b: galaxy(36 * own.mass / 100, own.tiltB, 200, own.b, 17 * Math.sqrt(own.mass / 100)), gap: 58, toward: own.toward / 100, across: own.across / 100, lift: own.lift, years: 1600 });

function start() {
  const stage = new Stage(canvas);
  const many = matchMedia('(pointer: coarse)').matches || innerWidth < 700 ? 110000 : 260000;
  let id: Id = 'home', setup: Setup, way: Track, home: Float32Array, marks: ReturnType<typeof chapters>;
  let intro = true, playing = true, dir: 1 | -1 = 1, rate = 1, when = 0, inside = false;
  let yaw = 0, pitch = 0.6, yawTo = 0, pitchTo = 0.6, zoom = 1, zoomTo = 1, dist = 90, peekX = 0, peekY = 0, gaze: V3 = [1, 0, 0], free = false, shift: [number, number] = [0, 0];

  /** the path of one ordinary star, so that somebody can stand beside it */
  function settle() {
    const c: V3 = [way.a[0], way.a[1], way.a[2]]; let [p, v] = orbiting(setup.a, setup.a.radius * 0.5, 2.4, 0.12); p = add(p, c); v = add(v, way.va);
    home = new Float32Array((way.steps + 1) * 3); home.set(p, 0);
    for (let i = 0; i < way.steps; i++) { [p, v] = drift(setup, way, p, v, i, 1); home.set(p, (i + 1) * 3); }
  }
  function load(to: Id, at = 0) {
    id = to; setup = to === 'own' ? built() : SCENES[to]; way = track(setup); marks = chapters(way); settle();
    stage.load(setup, way, stars(setup, way, stage.count ? stage.drawn : many));
    when = at; dir = 1; slider.max = String(way.steps); gaze = unit([way.b[0] - home[0], way.b[1] - home[1], way.b[2] - home[2]]); words();
  }
  function choose(to: Id) { intro = false; document.body.classList.remove('intro'); [yawTo, pitchTo] = LOOK[to]; zoomTo = 1; free = false; playing = true; load(to); if (to !== 'own' && location.hash) history.replaceState(null, '', location.pathname + location.search); }

  function words() {
    document.documentElement.lang = current(); document.title = t('title'); { const [a, b] = heading(), h = document.querySelectorAll('#title span'); h[0].textContent = a; h[1].textContent = b; }
    document.querySelectorAll<HTMLElement>('[data-t]').forEach((e) => { e.textContent = t(e.dataset.t as Key); }); document.querySelectorAll<HTMLElement>('[data-ta]').forEach((e) => e.setAttribute('aria-label', t(e.dataset.ta as Key)));
    $('#lang').setAttribute('aria-label', t('lang'));
    $('#scenes').replaceChildren(...ORDER.map((k) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t(`n.${k}`); b.setAttribute('aria-pressed', String(k === id)); b.onclick = () => choose(k); return b; }));
    $('#name').textContent = t(`n.${id}`); $('#about').textContent = inside ? t('a.inside', { n: num(setup.a.radius * 0.5 * KLY) }) : t(`a.${id}`);
    const spots: [number, Key][] = marks.meet.map((m, i) => [m, `m.${i}` as Key]); if (marks.merged > 0) spots.push([marks.merged, 'm.end']);
    // names that would touch are left out, the tick stays
    let edge = -99; $('#marks').replaceChildren(...spots.map(([m, k]) => { const s = document.createElement('span'), x = m / way.steps * 100; s.style.left = `calc(10px + (100% - 20px) * ${m / way.steps})`; s.textContent = x - edge > (innerWidth < 700 ? 24 : 9) ? t(k) : '\u00a0'; if (s.textContent !== '\u00a0') edge = x; return s; }));
    form.hidden = id !== 'own'; document.body.classList.toggle('building', id === 'own');
    dials.forEach((d) => { const v = own[d.name as Dial]; d.value = String(v); d.style.setProperty('--p', `${(v - +d.min) / (+d.max - +d.min) * 100}%`); (d.previousElementSibling as HTMLOutputElement).value = /tilt|lift/.test(d.name) ? `${v}°` : `${v}%`; });
    form.querySelectorAll<HTMLElement>('[data-spin]').forEach((b) => { const k = b.dataset.spin as 'a' | 'b'; b.textContent = t(`spin.${own[k]}` as Key, { k: k === 'a' ? 1 : 2 }); });
    buttons();
  }
  function buttons() {
    document.body.classList.toggle('paused', !playing); $('#play').setAttribute('aria-label', t(playing ? 'pause' : 'play')); $('#back').setAttribute('aria-pressed', String(dir < 0));
    $('#rate').textContent = `${num(rate, rate < 1 ? 1 : 0)}×`; $('#rate').setAttribute('aria-label', t('rate', { n: `${rate}×` })); $('#inside').setAttribute('aria-pressed', String(inside)); $('#tint').setAttribute('aria-pressed', String(stage.tint));
    $('#f-stars').textContent = num(stage.drawn);
  }
  const step = (on: boolean) => { inside = on; peekX = peekY = 0; zoomTo = zoom = 1; words(); };

  $('#lang').onclick = () => { setLang(current() === 'vi' ? 'en' : 'vi'); words(); };
  $('#watch').onclick = () => choose('home'); $('#stand').onclick = () => { choose('home'); step(true); };
  $('#play').onclick = () => { if (!playing && dir > 0 && when >= way.steps) when = 0; playing = !playing; buttons(); };
  $('#back').onclick = () => { dir = dir > 0 ? -1 : 1; playing = true; buttons(); };
  $('#rate').onclick = () => { rate = rate >= 4 ? 0.5 : rate * 2; buttons(); };
  $('#inside').onclick = () => step(!inside); $('#tint').onclick = () => { stage.tint = !stage.tint; buttons(); };
  slider.oninput = () => { when = +slider.value; };
  let wait = 0;
  const again = () => { words(); clearTimeout(wait); wait = window.setTimeout(() => { playing = true; load('own'); history.replaceState(null, '', write()); }, 160); };
  dials.forEach((d) => { d.oninput = () => { own[d.name as Dial] = +d.value; again(); }; }); form.onsubmit = (e) => e.preventDefault();
  form.querySelectorAll<HTMLElement>('[data-spin]').forEach((b) => { b.onclick = () => { const k = b.dataset.spin as 'a' | 'b'; own[k] = own[k] > 0 ? -1 : 1; again(); }; });
  $('#dice').onclick = () => { dials.forEach((d) => { own[d.name as Dial] = Math.round(+d.min + Math.random() * (+d.max - +d.min)); }); own.toward = Math.min(95, Math.max(45, own.toward)); own.a = Math.random() < 0.7 ? 1 : -1; own.b = Math.random() < 0.7 ? 1 : -1; again(); };
  $('#share').onclick = async () => { history.replaceState(null, '', write()); try { await navigator.clipboard.writeText(location.href); $('#share').textContent = t('copied'); setTimeout(() => { $('#share').textContent = t('share'); }, 1500); } catch { /* the address bar has it */ } };

  const held = new Map<number, [number, number]>();
  canvas.onpointerdown = (e) => { canvas.setPointerCapture(e.pointerId); held.set(e.pointerId, [e.clientX, e.clientY]); };
  canvas.onpointerup = canvas.onpointercancel = (e) => { held.delete(e.pointerId); };
  const turn = (dx: number, dy: number) => { if (inside) { peekX -= dx * 0.0022 * zoom; peekY = clamp(peekY + dy * 0.0022 * zoom, -1.4, 1.4); } else { free = true; yawTo -= dx * 0.005; pitchTo = clamp(pitchTo + dy * 0.005, -1.55, 1.55); } };
  const near = (k: number) => { zoomTo = clamp(zoomTo * k, inside ? 0.35 : 0.12, inside ? 1.3 : 3); };
  canvas.onpointermove = (e) => {
    const was = held.get(e.pointerId); if (!was) return;
    if (held.size === 2) { const o = [...held].find(([k]) => k !== e.pointerId)![1]; near(Math.hypot(was[0] - o[0], was[1] - o[1]) / Math.max(1, Math.hypot(e.clientX - o[0], e.clientY - o[1]))); } else turn(e.clientX - was[0], e.clientY - was[1]);
    held.set(e.pointerId, [e.clientX, e.clientY]);
  };
  canvas.addEventListener('wheel', (e) => { e.preventDefault(); near(Math.exp(e.deltaY * 0.001)); }, { passive: false });
  canvas.onkeydown = (e) => { const k: Record<string, () => void> = { ArrowLeft: () => turn(30, 0), ArrowRight: () => turn(-30, 0), ArrowUp: () => turn(0, 30), ArrowDown: () => turn(0, -30), '+': () => near(0.85), '=': () => near(0.85), '-': () => near(1.18), ' ': () => $('#play').click() }; if (k[e.key]) { e.preventDefault(); k[e.key](); } };

  function eye(dt: number): Eye {
    const i = stage.step, ease = 1 - Math.exp(-dt * 4); zoom += (zoomTo - zoom) * ease;
    // keep the picture in the part of the screen the panel leaves free
    const small = innerWidth <= 900, own = id === 'own' && !intro, aim: [number, number] = own ? (small ? [0, 0.34] : [-0.16, 0.06]) : [0, small && !intro ? 0.1 : 0.05];
    shift = [shift[0] + (aim[0] - shift[0]) * ease, shift[1] + (aim[1] - shift[1]) * ease];
    if (inside) {
      const at: V3 = [home[i * 3], home[i * 3 + 1], home[i * 3 + 2]], pole = lay(setup.a, [0, 1, 0]);
      // look at the visitor, or at the common heart once there is only one
      const seen = unit(add(stage.centre('b'), at, -1)); gaze = unit(add(gaze, seen, 1 - Math.exp(-dt * 2.2)));
      // the ground is tilted against the disc, as it would be almost anywhere
      const s0 = unit(cross(gaze, pole)), t0 = cross(s0, gaze), side = unit(add([s0[0] * 0.88, s0[1] * 0.88, s0[2] * 0.88], t0, 0.475)), top = cross(side, gaze), rise = 0.3, c = Math.cos(peekX), s = Math.sin(peekX), flat: V3 = add([gaze[0] * c, gaze[1] * c, gaze[2] * c], side, s), ahead = unit(add([flat[0] * Math.cos(peekY), flat[1] * Math.cos(peekY), flat[2] * Math.cos(peekY)], top, Math.sin(peekY))), right = unit(cross(ahead, top));
      return { at, right, up: cross(right, ahead), ahead, fov: 1.25 * zoom, inside: true, shift, land: [side, add([top[0] * Math.cos(rise), top[1] * Math.cos(rise), top[2] * Math.cos(rise)], gaze, Math.sin(rise)), add([gaze[0] * Math.cos(rise), gaze[1] * Math.cos(rise), gaze[2] * Math.cos(rise)], top, -Math.sin(rise))] };
    }
    const wide = canvas.clientWidth > canvas.clientHeight;
    if (!held.size) {
      // swing round so the pair lies along the longer side of the screen, until somebody takes over
      const o = i * 3, x = way.b[o] - way.a[o], z = way.b[o + 2] - way.a[o + 2];
      if (free || way.gap[i] < 8) { if (playing && !calm) yawTo += dt * 0.035; }
      else { let q = -Math.atan2(z, x) + (wide ? 0.25 : Math.PI / 2) - yawTo; q -= Math.PI * Math.round(q / Math.PI); yawTo += q * (1 - Math.exp(-dt * 0.9 * Math.max(1, rate))); }
    }
    yaw += (yawTo - yaw) * ease; pitch += (pitchTo - pitch) * ease;
    const slim = clamp(canvas.clientWidth / canvas.clientHeight, 0.45, 1.6), want = Math.max(50, way.gap[i] * 0.85 + 34) * (slim < 1.2 ? 1.2 / slim : 1);
    dist += (want - dist) * (1 - Math.exp(-dt * 1.4));
    const out: V3 = [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)], ahead: V3 = [-out[0], -out[1], -out[2]], right = unit([Math.cos(yaw), 0, -Math.sin(yaw)]), up = cross(right, ahead), d = dist * zoom;
    return { at: [out[0] * d, out[1] * d, out[2] * d], right, up, ahead, fov: 0.95, inside: false, shift };
  }

  let last = performance.now(), slow = 0, seen = 0;
  function frame(now: number) {
    const real = (now - last) / 1000, dt = Math.min(0.05, real); last = now;
    // a machine that cannot keep up gets fewer stars, not a slideshow
    if (real > 0.03 && real < 0.5 && !document.hidden) slow++; else slow = Math.max(0, slow - 0.6);
    if (slow > 40 && stage.drawn > 40000) { stage.thin(0.7); if (stage.scale > 0.7) stage.scale *= 0.85; slow = 0; buttons(); }
    if (playing && !document.hidden) {
      when += dt * 58 * rate * dir;
      if (when >= way.steps) { when = way.steps; if (intro) dir = -1; else { playing = false; buttons(); } }
      if (when <= 0 && dir < 0) { when = 0; dir = 1; if (!intro) playing = false; buttons(); }
    }
    stage.seek(when, 72);
    stage.resize(); stage.draw(eye(dt));
    if (++seen % 4 === 0) {
      const i = stage.step, g = way.gap[i], y = i < 1000 ? t('myr', { n: num(i) }) : t('gyr', { n: num(i / 1000, 2) });
      slider.value = String(Math.round(when)); slider.style.setProperty('--p', `${when / way.steps * 100}%`); slider.setAttribute('aria-valuetext', y);
      $('#f-time').textContent = y; $('#f-gap').textContent = marks.merged > 0 && i >= marks.merged ? t('one') : t('kly', { n: num(g * KLY) });
    }
    requestAnimationFrame(frame);
  }
  addEventListener('hashchange', () => { if (read(location.hash)) choose('own'); });
  addEventListener('resize', words);
  if (read(location.hash)) choose('own'); else { [yawTo, pitchTo] = [yaw, pitch] = LOOK.antennae; load('antennae'); }
  if (calm && intro) { playing = false; when = 420; }
  requestAnimationFrame(frame);
}
try { start(); } catch (e) { console.error(e); document.documentElement.lang = current(); const p = document.createElement('p'); p.className = 'fail'; p.textContent = t('fail'); document.body.append(p); }

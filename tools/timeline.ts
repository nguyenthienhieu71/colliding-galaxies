// Prints how far apart the two centres are over time:   node tools/timeline.ts
import { SCENES, chapters, track, type Setup } from '../src/physics.ts';
for (const [name, s] of Object.entries(SCENES) as [string, Setup][]) {
  const t = track(s), c = chapters(t);
  console.log(name.padEnd(10), `close at ${c.meet.join(', ')}; one galaxy from ${c.merged};`, Array.from({ length: 13 }, (_, i) => Math.round(i / 12 * t.steps)).map((i) => `${i}:${t.gap[i].toFixed(0)}`).join('  '));
}

import {perrierLights, perrierRail} from '../roads/perrierPass';
import {iron, type Kit} from './shared/kit';

/** Handrail of the Évole steps and the ceiling lights of the covered drive below them. */
export function perrierFittings(k: Kit) {
 for (let i = 1; i < perrierRail.length; i++) {
  const [a, b, c] = perrierRail[i - 1],
   [x, y, z] = perrierRail[i],
   n = Math.ceil(Math.hypot(x - a, z - c) / 1.2);
  for (const h of [0.55, 1]) k.bar([a, b + h, c], [x, y + h, z], 0.024, iron, 5);
  for (let j = 0; j <= n; j++) {
   const t = j / n;
   k.post([a + (x - a) * t, b + (y - b) * t + 0.5, c + (z - c) * t], 0.022, 0.022, 1, iron, 5);
  }
 }
 for (const p of perrierLights) k.box(p, [1.1, 0.07, 0.16], 0xfff1d2, 'lamp');
}

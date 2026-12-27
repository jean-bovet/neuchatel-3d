import * as T from 'three';
import type {Kit, P, Place} from './shared/kit';
import {deckLevel} from '../roads/vauseyon';

export const place: Place = {draw: vauseyon};
function vauseyon(k: Kit) {
 for (const road of k.g.roads) {
  if (road.id !== 24515324 && road.id !== 35431629) continue;
  const points = road.id === 24515324 ? [...road.points].reverse() : road.points;
  const path = new T.CatmullRomCurve3(points.map(([x, z]) => new T.Vector3(x, 0, z)));
  const length = path.getLength();
  // Ease the fixed viaduct grade onto the two banks. Stop exactly at
  // the mapped portal, before the underground continuation.
  // The inset ground already falls away at the abutment. Start from the
  // surveyed height there, as the approach does (docs/sources.md).
  const north = Math.max(k.height(points[0][0], points[0][1]), road.id === 24515324 ? 87.23 : 86.95) + 0.115;
  const portal = points.at(-1)!;
  const south = deckLevel(portal[0]);
  const at = (s: number, lateral: number, lift: number): P => {
   const t = s / length,
    p = path.getPointAt(t),
    d = path.getTangentAt(t);
   const y =
    80.7 -
    9.6 * t +
    (north - 80.7) * (1 - T.MathUtils.smoothstep(s, 0, 54)) +
    (south - 71.1) * T.MathUtils.smoothstep(s, length - 24, length);
   return [p.x - d.z * lateral, y + lift, p.z + d.x * lateral];
  };
  const n = Math.ceil(length / 3);
  for (let i = 0; i < n; i++) {
   const a = (i * length) / n,
    b = ((i + 1) * length) / n;
   const A = at(a, -3.61, 0),
    B = at(a, 3.61, 0),
    C = at(b, -3.61, 0),
    D = at(b, 3.61, 0);
   const deck = new T.BufferGeometry();
   deck.setAttribute('position', new T.Float32BufferAttribute([...A, ...B, ...C, ...C, ...B, ...D], 3));
   deck.computeVertexNormals();
   k.pavement.add(deck, [0, 0, 0], 0x61656a, 'asphalt');
   if (i % 3 === 0) k.bar(at(a, 0, 0.025), at(b, 0, 0.025), 0.074, 0xf2efe1);
   for (const side of [-1, 1]) {
    const v = side * 3.51;
    for (const h of [0.36, 0.74]) k.bar(at(a, v, h), at(b, v, h), 0.084, 0xbebdb6);
    k.bar(at(a, v, -0.53), at(b, v, -0.53), 0.57, 0x9c9890, 6);
    k.bar(at(a, v, 0), at(a, v, 0.81), 0.069, 0x77767a);
    k.bar(at(a, v * 0.83, 0.025), at(b, v * 0.83, 0.025), 0.078, 0xeeeade);
   }
   if (i % 10 === 5) {
    const [x, y, z] = at(a, 0, 0),
     h = y - k.height(x, z);
    if (h > 1) k.post([x, y - h / 2, z], 0.92, 1.29, h, 0x999891);
   }
  }
 }
}

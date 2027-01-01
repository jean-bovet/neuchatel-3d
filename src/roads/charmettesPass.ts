import type {Passage} from './passages';

// Where a walker stands on the football pitch of the Terrains des
// Charmettes. The turf is drawn on the surveyed plane by
// ../places/charmettes-place.ts, which loads on approach; the model's
// ground sags up to 1.7 m under its east edges. This file holds only the
// frame and the plane, so that the viewer starts without the drawing.
// See docs/places/charmettes.md.
// Metres along the pitch from its north-west corner (u, towards the
// east-south-east) and across it (v, towards the south-south-west).
export const corner = [-2086, 226.2],
 along = [0.9737, 0.2277];
// The turf inside the fence.
export const turf = [-2.5, -2.2, 93.3, 46.5];
// Five swisstopo heights along the turf, 2 m to 88 m from its west end, fit
// 105.25 m above the lake falling 1.14 cm per metre, within 3 cm.
export const plane = (u: number) => 105.25 - 0.0114 * u;
export const lift = 0.1;

/** The turf, and around it a slope of 4 m down which the eye comes off it. */
export function charmettesDeck(x: number, z: number) {
 const a = x - corner[0],
  b = z - corner[1],
  u = a * along[0] + b * along[1],
  v = b * along[0] - a * along[1];
 const out = Math.max(turf[0] - u, u - turf[2], turf[1] - v, v - turf[3]);
 if (out < 4) return plane(u) + lift - Math.max(0, out);
}

export const passage: Passage = {minimum: [5, charmettesDeck]};

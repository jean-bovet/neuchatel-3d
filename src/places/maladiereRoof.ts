import * as T from 'three';
import type {Kit} from './shared/kit';
import {unitBox} from './shared/batch';

const graphite = 0x283039;
const aluminium = 0xabb3b8;
const red = 0xb02132;

// A6268B, in the same rotated frame as the pitch. The two folds run
// across the field at x = -30 and 40. Heights are relative to 429 m.
export function roof(x: number) {
  return x < -30 ? 23.99 + (x + 30) * 0.013 : x < 40 ? 23.99 + (x + 30) * 0.0861 : 30.02 - (x - 40) * 0.0348;
}

function rim(k: Kit, a: number, b: number, z: number) {
  const x = (a + b) / 2;
  const y = (roof(a) + roof(b)) / 2;
  const angle = Math.atan2(roof(b) - roof(a), b - a);
  const tilt = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 0, 1), angle);
  const length = (b - a) / Math.cos(angle);
  for (const [dy, h, w, color] of [
    [-0.34, 0.76, 0.43, graphite],
    [0.08, 0.16, 0.55, aluminium],
    [-0.66, 0.1, 0.46, red],
  ] as const) {
    k.add(unitBox, [x, y + dy, z], color, 'solid', [length, h, w], tilt);
  }
}

/** Cantilever ribs, light strips and folded rim from swissBUILDINGS3D shell A6268B. */
export function maladiereRoof(k: Kit) {
  for (const side of [-1, 1] as const) {
    const outer = side > 0 ? 56.56 : -58;
    const inner = side > 0 ? 39.29 : -40.75;
    for (const [a, b] of [
      [-77, -30],
      [-30, 40],
      [40, 109.25],
    ] as const) {
      rim(k, a, b, outer);
      rim(k, Math.max(-59.7, a), Math.min(60.4, b), inner);
    }
    for (let x = -75; x < 109; x += 4) {
      const top = roof(x) - 0.4;
      k.box([x, (top + 10) / 2, outer + side * 0.12], [0.16, top - 10, 0.46], aluminium);
      if (x < -59 || x > 60 || (x - 1) % 8 !== 0) continue;
      k.box([x, top - 0.08, inner + side * 6], [0.28, 0.82, 12], aluminium);
      k.box([x, top - 0.54, inner + side * 6], [0.48, 0.13, 12], graphite);
      k.box([x, top - 0.66, inner + side * 0.54], [1.9, 0.22, 0.57], 0xfff2d8, 'lamp');
    }
    for (const x of [side > 0 ? 109.25 : -77, side > 0 ? 60.4 : -59.7]) {
      const inside = Math.abs(x) < 70;
      const length = inside ? 80 : 114.6;
      const west = x === -77;
      const center = west ? 14 : -0.73;
      k.box([x, roof(x) - 0.34, center], [0.5, 0.76, west ? 85 : length], graphite);
      k.box([x, roof(x) + 0.08, center], [0.56, 0.17, west ? 85 : length], aluminium);
      if (west)
        k.at([-78.08, 0, -43.3], 0.061, () => {
          k.box([0, 23.02, 0], [0.5, 0.76, 29.6], graphite);
          k.box([0, 23.44, 0], [0.56, 0.17, 29.6], aluminium);
        });
      if (inside)
        for (let z = -37; z < 39; z += 8) {
          k.box([x + side * 6, roof(x) - 0.65, z], [12, 0.72, 0.31], aluminium);
          k.box([x + side * 0.6, roof(x) - 1.09, z], [0.51, 0.19, 2], 0xfff2d8, 'lamp');
        }
    }
  }
}
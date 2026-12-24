import * as T from 'three';
import {type Kit, cream, stone, iron, glass} from './shared/kit';

// Segmental brick heads over recessed steel casements. Reuse the same
// templates for the lit and unlit bays in the architecture archive.
const head = new T.RingGeometry(0.95, 1.04, 10, 1, Math.PI * 0.33, Math.PI * 0.34);
const fan = new T.CircleGeometry(0.96, 10, Math.PI * 0.33, Math.PI * 0.34);
export function industrialBay(k: Kit, x: number, y: number, w: number, h: number, i: number, j: number, rows: number) {
 const width = w - 0.79,
  height = h - 1.12;
 const gate = j === rows - 2 && i === 1;
 const trim = gate ? 0x42615d : 0xe4d7bb;
 const spring = y + height / 2;
 k.box([x, y, 0.225], [width + 0.34, height + 0.34, 0.14], 0x5b3026);
 k.box([x, y, 0.31], [width, height, 0.06], glass, (i + 3 * j) % 5 ? 'solid' : 'pane');
 // The centre of the circular head lies below the lintel.
 k.add(fan, [x, spring - 1.28, 0.35], glass, 'solid', [width, 1.55, 1]);
 k.add(head, [x, spring - 1.28, 0.37], 0xe69869, 'solid', [width, 1.55, 1]);
 for (const s of [-1, 1]) {
  k.box([x + s * (width / 2 + 0.096), y, 0.395], [0.155, height + 0.05, 0.32], 0xce7553);
  k.box([x + (s * width) / 6, y, 0.363], [0.056, height, 0.078], trim);
  k.box([x, y + (s * height) / 6, 0.37], [width, 0.056, 0.075], trim);
 }
 k.box([x, spring, 0.388], [width, 0.092, 0.11], cream);
 k.box([x, spring + 0.21, 0.44], [0.21, 0.24, 0.32], stone);
 if (gate) {
  k.box([x, y - height * 0.3, 0.4], [width, height * 0.4, 0.16], trim);
  k.box([x, y, 0.45], [0.1, height, 0.12], trim);
 } else k.box([x, y - height / 2 - 0.082, 0.42], [width + 0.53, 0.16, 0.48], stone);
}

export function millRoof(k: Kit, L: number, top: number, rise: number, n: number) {
 const slope = Math.atan2(rise, L);
 for (const [dy, z, h, depth, color] of [
  [-0.44, 0.31, 0.48, 0.58, 0x883e30],
  [-0.23, 0.39, 0.18, 0.97, cream],
  [-0.08, 0.46, 0.14, 1.18, iron],
  [0.016, 0.82, 0.16, 0.24, 0x61746b]
 ]) {
  k.add(new T.BoxGeometry(Math.hypot(L, rise) + 0.16, h, depth).rotateZ(slope), [L / 2, top + rise / 2 + dy, z], color);
 }
 for (let i = 0; i < n * 4; i++) {
  const t = (i + 0.5) / (n * 4);
  k.box([L * t, top + rise * t - 0.45, 0.63], [0.27, 0.31, 0.29], 0xd69665);
 }
 for (const t of n > 4 ? [0.012, 0.988] : [0.025]) {
  const x = L * t,
   y = top + rise * t;
  k.bar([x, y - 0.12, 0.85], [x, y - 0.82, 0.63], 0.095, iron);
  k.post([x, (y + 12) / 2, 0.63], 0.094, 0.094, y - 13.55, iron, 8);
  for (let level = 18; level < y - 1; level += 4) k.box([x, level, 0.58], [0.24, 0.108, 0.4], 0x745246);
 }
}

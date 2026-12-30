import {ExtrudeGeometry, Shape, Vector2} from 'three';
import {cafe} from './shared/craft';
import {terraceDetail} from './marketCraft';
import {cafeFloor as floor, cafeShelters} from './stairCafeLayout';
import {type Kit, cream, iron, oak, stone} from './shared/kit';

const entry = -154.72,
 back = -148.65;
const deck = [
 [-126.9, entry],
 [-122.92, entry],
 [-123.5, back],
 [-127.78, back]
];
export function stairCafeFloor(x: number, z: number) {
 const t = (z - entry) / (back - entry);
 if (t >= 0 && t <= 1 && x >= -126.9 - 0.88 * t && x <= -122.92 - 0.58 * t) return floor;
}

export function stairCafe(k: Kit) {
 const shape = new Shape(deck.map(([x, z]) => new Vector2(x, z)));
 k.add(new ExtrudeGeometry(shape, {depth: 1.27, bevelEnabled: false}).rotateX(Math.PI / 2), [0, floor, 0], 0xb09a7b);
 k.box([-127.3, floor - 0.174, -152.12], [0.47, 0.14, 1.08], stone);
 // A low, thin limestone divider keeps the terrace distinct from the steps.
 k.box([-124.91, floor + 0.21, -154.68], [3.93, 0.42, 0.16], stone);
 k.box([-124.91, floor + 0.435, -154.68], [3.99, 0.07, 0.21], cream);
 // Stagger the limestone joints and keep the paving inside the sloped frontage.
 const slabs = [0xb8ab96, 0xb2a38f, 0xc4b69f, 0xac9e8b];
 for (let row = 0; row < 13; row++) {
  const z = entry + 0.28 + row * 0.448;
  const t = (z - entry) / (back - entry);
  const left = -126.85 - 0.88 * t;
  const right = -122.97 - 0.58 * t;
  for (let edge = left, column = 0; edge < right - 0.04; column++) {
   const next = Math.min(right, edge + (column === 0 && row % 2 ? 0.34 : 0.69));
   k.box([(edge + next) / 2, floor, z], [next - edge - 0.014, 0.024, 0.435], slabs[(row * 3 + column) % 4]);
   edge = next;
  }
 }
 for (const [x, z, r, color, yaw] of cafeShelters) cafe(k, x, z, r, color, floor - k.height(x, z), terraceDetail, yaw);
 k.at([-126.85, floor, -150.12], Math.PI / 2, () => {
  k.box([0, 0.51, 0], [1.48, 1.02, 0.69], oak);
  k.box([0, 1.04, 0], [1.62, 0.085, 0.79], cream);
  k.box([0, 2.23, -0.12], [1.7, 0.14, 0.98], 0x783731);
  for (const x of [-0.71, 0.71]) k.bar([x, 1.08, -0.29], [x, 2.19, -0.29], 0.039, iron);
 });
 k.at([-126.75, floor, -153.24], 0, () => {
  k.box([0, 0.62, 0], [0.41, 0.62, 0.045], oak);
  k.box([0, 0.63, 0.027], [0.35, 0.54, 0.013], 0x293c37);
  for (const y of [0.59, 0.71]) k.box([0, y, 0.04], [0.22, 0.01, 0.01], cream);
  k.bar([0, 0.81, 0], [0, 0.02, -0.24], 0.027, oak, 4);
 });
}

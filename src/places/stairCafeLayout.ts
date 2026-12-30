import type {Vector3} from 'three';

// The west edge follows the mapped street kerb. The eastern edge is fitted to
// the café frontage and railings in the contributor's wide reference view.
export const cafeOutline = [
 [-126.66, -154.82],
 [-121.62, -154.85],
 [-121.68, -150.14],
 [-122.83, -148.67],
 [-123.58, -147.76],
 [-125.5, -146.02],
 [-127.03, -146.12],
 [-130.43, -146.65],
 [-128.79, -149.06],
 [-127.65, -151.84]
];

export const cafeHeight = (z: number) => 28.6917 - 0.065 * z;

export function stairCafeFloor(x: number, z: number) {
 if (x < -131 || x > -121 || z < -155 || z > -146) return;
 let inside = false;
 for (let i = 0, j = cafeOutline.length - 1; i < cafeOutline.length; j = i++) {
  const [a, b] = cafeOutline[j],
   [c, d] = cafeOutline[i];
  if (b > z !== d > z && x < a + ((c - a) * (z - b)) / (d - b)) inside = !inside;
 }
 if (inside) return cafeHeight(z);
}

export const cafeTables = [
 [-125, -153.9, 1.571],
 [-124.8, -148.4, 0.17],
 [-122.8, -153.85, 1.571],
 [-123.95, -151.1, 1.571],
 [-126.6, -151.1, 1.571],
 [-126.8, -148.8, 0.05],
 [-126.8, -146.9, 1.5],
 [-126.48, -152.97, 0.05]
];

export const cafeMotion: {
 step?: (
  member: number,
  time: number,
  actor: {
   point: Vector3;
   heading: Vector3;
   blend: number;
   seat: number;
   travel: number;
   pace: number;
  }
 ) => boolean;
} = {};

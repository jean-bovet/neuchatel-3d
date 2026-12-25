import * as T from 'three';
import {type Kit, type P, type Place, stone, cream, iron} from './shared/kit';
import {farFacades} from './distantFacades';

// Measured square and eaves of ID_204BD7. Rounded hoods and dials are
// reconstructed in elevation. Each face shares the same painted chapter ring.
const centre: P = [-33.027, 0, -140.651],
 height = 36.69;
const faces = [0, 1, 2, 3].map(i => Math.atan2(0.6809, 0.7325) + (i * Math.PI) / 2);
function chapterRing() {
 const canvas = document.createElement('canvas');
 canvas.width = canvas.height = 768;
 const c = canvas.getContext('2d')!;
 c.translate(384, 384);
 for (const [r, color] of [
  [384, '#eed392'],
  [378, '#201e1c'],
  [286, '#edc065'],
  [280, '#8b2b20']
 ] as const) {
  c.fillStyle = color;
  c.beginPath();
  c.arc(0, 0, r, 0, Math.PI * 2);
  c.fill();
 }
 c.font = 'bold 59px Georgia, serif';
 c.textAlign = 'center';
 c.textBaseline = 'middle';
 c.fillStyle = '#ffdd86';
 for (const numeral of ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI']) {
  c.fillText(numeral, 0, -327, 139);
  for (let i = 0; i < 5; i++) {
   c.fillRect(-2, -375, 4, i ? 9 : 15);
   c.rotate(Math.PI / 30);
  }
 }
 const map = new T.CanvasTexture(canvas);
 map.colorSpace = T.SRGBColorSpace;
 return new T.MeshBasicMaterial({map});
}
export function diesseClock() {
 const dial = new T.Group();
 dial.position.set(...centre);
 const rings = new T.InstancedMesh(new T.CircleGeometry(2.42, 64), chapterRing(), 4);
 const hands = new T.InstancedMesh(
  new T.BoxGeometry(1, 1, 1).translate(0, 0.5, 0),
  new T.MeshBasicMaterial({color: 0xffce63}),
  8
 );
 rings.name = 'Tour de Diesse · dials';
 hands.name = 'Tour de Diesse · hands';
 dial.add(rings, hands);
 const frames = faces.map(yaw => new T.Matrix4().makeRotationY(yaw).setPosition(0, height, 0));
 frames.forEach((frame, i) =>
  rings.setMatrixAt(i, frame.clone().multiply(new T.Matrix4().makeTranslation(0, 0, 3.64)))
 );
 return {
  dial,
  setTime(h: number) {
   const minute = new T.Matrix4()
    .makeRotationZ(-2 * Math.PI * (h % 1))
    .scale(new T.Vector3(0.15, 1.85, 0.06))
    .setPosition(0, 0, 3.72);
   const hour = new T.Matrix4()
    .makeRotationZ((-Math.PI * (h % 12)) / 6)
    .scale(new T.Vector3(0.235, 1.32, 0.06))
    .setPosition(0, 0, 3.81);
   frames.forEach((frame, i) => {
    hands.setMatrixAt(i * 2, frame.clone().multiply(minute));
    hands.setMatrixAt(i * 2 + 1, frame.clone().multiply(hour));
   });
   hands.instanceMatrix.needsUpdate = true;
   hands.computeBoundingSphere();
  }
 };
}
export const place: Place = {draw: diesseTower, far: farFacades.cadran, limestone: true};
function diesseTower(k: Kit) {
 for (const yaw of faces)
  k.at(centre, yaw, () => {
   const hood = new T.Shape();
   hood.moveTo(-3.39, 33.4);
   hood.lineTo(3.39, 33.4);
   hood.absarc(0, 37.74, 3.39, 0, Math.PI, false);
   hood.closePath();
   k.add(new T.ExtrudeGeometry(hood, {depth: 0.24, bevelEnabled: false}), [0, 0, 3.35], 0xcda975);
   k.add(new T.TorusGeometry(3.38, 0.154, 7, 32, Math.PI), [0, 37.74, 3.62], iron);
   k.add(new T.TorusGeometry(2.48, 0.126, 7, 48), [0, height, 3.61], cream);
   k.add(new T.SphereGeometry(0.155, 10, 7), [0, height, 3.84], 0xdeaf53);
   for (const y of [28.68, 33.39]) {
    k.box([0, y, 3.47], [7.24, 0.24, 0.49], stone);
    k.box([0, y + 0.17, 3.54], [7.39, 0.132, 0.49], cream);
   }
   for (const s of [-1, 1]) {
    k.arch(s * 1.37, 29.27, 3.45, 1.27, 3.43, false, 0x7e613e);
    k.arch(s * 1.37, 29.31, 3.53, 1, 3.2, false, 0x997749);
    k.box([s * 3.08, 31, 3.44], [0.45, 4.4, 0.29], stone);
    k.box([s * 3.14, 36, 3.56], [0.25, 4.78, 0.24], cream);
   }
   k.box([0, 18.95, 3.39], [6.8, 19.42, 0.074], 0xc9ad80);
   for (const y of [15.6, 21.1, 26.33]) {
    k.box([0, y, 3.42], [0.64, 1.52, 0.27], stone);
    k.box([0, y, 3.58], [0.31, 1.19, 0.08], 0x382d25);
    k.box([0, y - 0.72, 3.57], [0.89, 0.19, 0.39], cream);
   }
   k.post([3.36, 38.72, 3.36], 0.12, 0.028, 2.03, iron, 8);
   k.add(new T.SphereGeometry(0.18, 8, 6), [3.36, 39.22, 3.36], iron);
  });
}

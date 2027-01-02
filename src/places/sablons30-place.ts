import {PlaneGeometry, Shape, ShapeGeometry} from 'three';
import {front} from './shared/craft';
import {type Kit, type Place, type XY, glass, iron} from './shared/kit';
import {withoutSides} from './shared/light';

// Rounded survey corners. The street wall steps forward 23 cm at each stair.
// Estimated openings, colours and levels. See docs/places/sablons30.md.
const east: XY = [208.01, -589.7],
 plaster = 0xf4e6d8,
 stone = 0xc9b292,
 shutter = 0x354e67,
 wood = 0x59382a,
 white = 0xfff8e9;

function draw(k: Kit, lite = false) {
 const panel = new PlaneGeometry();
 const head = new Shape();
 head.moveTo(-0.78, 0);
 head.quadraticCurveTo(0, 0.84, 0.78, 0);
 const arch = new ShapeGeometry(head, 8);

 function window(x: number, y: number, z: number, shut = false, stair = false, inner = 0) {
  const w = stair ? 0.88 : 1.12;
  k.add(panel, [x, y, z], stone, 'solid', [w + 0.32, 2.26, 1]);
  const finish = shut ? 'solid' : k.random() < 0.28 ? 'pane' : 'glass';
  k.add(panel, [x, y, z + 0.02], shut ? shutter : glass, finish, [w, 1.94, 1]);
  if (!stair && !shut)
   for (const s of [-1, 1]) if (s !== inner) k.box([x + s * 0.87, y, z + 0.055], [0.53, 1.95, 0.085], shutter);
  if (lite) return;
  k.fine(d => {
   d.box([x, y - 1.04, z + 0.03], [w + 0.41, 0.15, 0.24], stone);
   d.add(panel, [x, y, z + 0.05], shut ? iron : white, 'solid', [0.055, 1.94, 1]);
   if (!shut) {
    d.add(panel, [x, y + 0.42, z + 0.05], white, 'solid', [w, 0.04, 1]);
    if (!stair && !inner) {
     d.box([x, y - 0.71, z + 0.14], [w, 0.05, 0.055], iron);
     for (let j = -2; j <= 2; j++) d.add(panel, [x + j * 0.19, y - 0.84, z + 0.14], iron, 'solid', [0.025, 0.26, 1]);
    }
   }
  });
 }

 function bay(x: number, closed: number[], inner = 0) {
  for (const [i, y] of [54.34, 57.67, 61.02, 64.34].entries()) window(x, y, 0.12, closed.includes(i), false, inner);
  k.add(panel, [x, 59.33, 0.12], stone, 'solid', [1.41, 1.03, 1]);
  k.box([x, 58.92, 0.13], [1.54, 0.16, 0.21], stone);
  if (!lite)
   k.fine(d => {
    d.add(panel, [x, 59.43, 0.14], 0xe0ceb4, 'solid', [1.18, 0.62, 1]);
    d.add(panel, [x, 52.26, 0.15], stone, 'solid', [1.33, 0.68, 1]);
    d.add(panel, [x, 52.26, 0.17], 0x484747, 'solid', [1.08, 0.44, 1]);
   });
 }

 function wall(length: number) {
  const x = length / 2;
  k.box([x, 58.85, 0], [length, 14.82, 0.18], plaster);
  k.box([x, 52, 0.04], [length, 1.32, 0.18], 0x948e87);
  for (const y of [52.68, 55.96, 66.13]) k.box([x, y, 0.08], [length, 0.16, 0.28], stone);
  for (const u of [0.21, length - 0.21]) k.box([u, 59.45, 0.04], [0.45, 13.35, 0.22], stone);
 }

 front(k, [183.94, -577.66], east, length => {
  wall(length);
  for (const [i, x] of [1.7, 4.12, 11.12, 13.43, 15.74, 22.77, 25.19].entries())
   bay(x, [[1, 3], [0, 2], [], [0], [0], [1], []][i]);
  for (const x of [7.66, 19.19]) {
   // Stop below the hipped roof where it slopes over the projection.
   k.box([x, 58.71, 0.17], [4.55, 14.55, 0.36], plaster);
   for (const s of [-1, 1]) k.box([x + 2.08 * s, 58.73, 0.29], [0.39, 14.46, 0.19], stone);
   for (const y of [56.12, 59.46, 62.87]) window(x, y, 0.38, false, true);
   k.add(arch, [x, 60.66, 0.42], stone);
   k.box([x, 60.65, 0.41], [1.56, 0.1, 0.21], stone);
   k.box([x, 65.2, 0.36], [1.22, 0.76, 0.1], stone);
   k.add(panel, [x, 65.2, 0.43], glass, 'glass', [0.85, 0.44, 1]);
   k.box([x, 53.02, 0.37], [1.68, 3.08, 0.14], stone);
   k.add(panel, [x, 53, 0.46], wood, 'solid', [1.18, 2.73, 1]);
   k.add(panel, [x, 53.6, 0.48], glass, 'glass', [0.82, 1.16, 1]);
   if (!lite)
    k.fine(d => {
     d.box([x, 57.71, 0.39], [1.56, 0.16, 0.24], stone);
     for (const s of [-1, 1]) d.bar([x + s * 0.83, 54.55, 0.42], [x, 54.9, 0.42], 0.065, stone, 4);
    });
  }
 });
 front(k, east, [213.47, -578.81], length => {
  wall(length);
  bay(2.5, []);
  bay(length / 2 - 0.79, [], 1);
  bay(length / 2 + 0.79, [], -1);
  bay(length - 2.5, [0]);
 });
}

export const place: Place = {
 facade: true,
 draw: k => draw(k),
 light: withoutSides(k => draw(k)),
 far: k => draw(k, true)
};

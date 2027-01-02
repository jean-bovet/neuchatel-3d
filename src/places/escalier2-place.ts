import {CircleGeometry, ExtrudeGeometry, PlaneGeometry, Shape} from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {front} from './shared/craft';
import {type Kit, type Place, glass, iron} from './shared/kit';
import {withoutSides} from './shared/light';

// Surveyed street edge and two projecting piers. The door, levels and
// finishes between them are estimates. See docs/places/escalier2.md.
const stone = 0xc9ab79,
 sand = 0xe2bf85,
 blue = 0x317ea4,
 white = 0xf4efe1,
 oak = 0x663521,
 slate = 0x493d39,
 centre = 7.29;

function draw(k: Kit, far = false) {
 const plane = new PlaneGeometry(),
  fan = new CircleGeometry(1, 12, 0, Math.PI),
  gable = new Shape();
 gable.moveTo(-2.62, 0);
 gable.lineTo(0, 1.57);
 gable.lineTo(2.62, 0);
 const sash = mergeGeometries([
  ...[-0.48, 0, 0.48].map(x => new PlaneGeometry(0.05, 1).translate(x, 0, 0)),
  ...[-0.25, 0, 0.25].map(y => new PlaneGeometry(1, 0.018).translate(0, y, 0))
 ]);
 front(k, [-58.82, -141.93], [-75.86, -153.32], length => {
  const mid = length / 2;
  function band(y: number, height: number, depth: number, colour = stone) {
   k.box([mid, y, depth / 2], [length, height, depth], colour);
  }
  band(23, 12, 0.26, sand);
  band(18.47, 4.06, 0.28);
  band(20.5, 0.18, 0.36);
  band(24.74, 0.17, 0.4);
  band(28.72, 0.23, 0.45);
  band(29, 0.34, 0.58);
  band(29.17, 0.1, 0.64, slate);
  for (const x of [5.7, 8.89]) {
   k.box([x, 25, 0.3], [0.68, 8, 0.32], stone);
   if (!far)
    k.fine(d => {
     for (let i = 1; i < 14; i++) d.add(plane, [x, 21 + i * 0.56, 0.47], 0x97754d, 'solid', [0.68, 0.024, 1]);
     d.box([x, 24.72, 0.66], [0.39, 0.57, 0.76], stone);
    });
  }
  function opening(x: number, bottom: number, door = false) {
   const round = door || x === centre,
    w = door ? 1.54 : 1.24,
    h = round ? 2.35 : 2.56,
    y = bottom + h / 2,
    z = round ? 0.46 : 0.34;
   k.box([x, y, 0.25], [w + 0.28, h + (round ? 0 : 0.25), 2 * (z - 0.25)], stone);
   k.add(plane, [x, y, z + 0.02], door ? oak : glass, !door && !far && k.random() > 0.63 ? 'pane' : 'solid', [w, h, 1]);
   if (round) {
    const r = w / 2;
    k.add(fan, [x, bottom + h, z], stone, 'solid', [r + 0.14, r + 0.14, 1]);
    k.add(fan, [x, bottom + h, z + 0.02], door ? 0x392219 : glass, 'solid', [r, r, 1]);
   }
   if (!door) {
    k.box([x, bottom - 0.09, z], [1.66, 0.16, 0.34], stone);
    for (const s of [-1, 1]) k.box([x + s, y, z + 0.07], [0.56, h, 0.09], blue);
   }
   if (far) return;
   k.fine(d => {
    if (door) {
     for (const s of [-1, 1]) {
      d.add(plane, [x + s * 0.37, y + 0.43, z + 0.04], 0x332b27, 'solid', [0.55, 1.1, 1]);
      d.box([x + s * 0.37, y - 0.63, z + 0.04], [0.56, 0.71, 0.05], 0x834832);
     }
     d.box([x, bottom - 0.13, 0.56], [1.91, 0.26, 0.69], stone);
     d.box([x, bottom - 0.43, 0.7], [2.12, 0.42, 1.21], stone);
    } else {
     d.add(sash, [x, y, z + 0.04], white, 'solid', [w, h, 1]);
     for (const s of [-1, 1])
      for (const t of [-1, 1]) d.add(plane, [x + s, y + t * 0.82, z + 0.13], 0x245675, 'solid', [0.52, 0.035, 1]);
    }
   });
  }
  for (const x of [1.47, 4.08, 10.55, 13.29, 16.58, 19.19]) {
   opening(x, 21.64);
   opening(x, 25.57);
  }
  opening(centre, 21.47, true);
  opening(centre, 25.19);
  opening(17.89, 17.77, true);
  k.box([centre, 25.04, 0.84], [4.08, 0.27, 1.51], stone);
  k.add(new ExtrudeGeometry(gable, {depth: 2.56, bevelEnabled: false}), [centre, 29.21, -1.96], sand);
  for (const s of [-1, 1]) k.bar([centre + s * 2.68, 29.18, 0.65], [centre, 30.83, 0.65], 0.12, slate, 4);
  if (far) return;
  k.fine(d => {
   d.box([centre, 26.18, 1.55], [4.03, 0.064, 0.064], iron);
   for (let i = -11; i <= 11; i++) d.box([centre + i * 0.18, 25.66, 1.55], [0.025, 1, 0.025], iron);
   for (const s of [-1, 1]) {
    const x = centre + s * 1.98;
    d.box([x, 26.18, 0.94], [0.06, 0.064, 1.22], iron);
    for (let i = 1; i < 7; i++) d.box([x, 25.66, 1.55 - i * 0.18], [0.025, 1, 0.025], iron);
   }
   // Small enamel plate, timber transom and simplified carved medallion.
   d.box([centre, 23.83, 0.51], [1.65, 0.09, 0.11], oak);
   d.box([centre, 23.98, 0.52], [0.22, 0.18, 0.05], 0x19325b);
   d.add(new CircleGeometry(0.38, 12), [centre, 29.79, 0.64], stone);
   d.box([15.18, 23.24, 0.43], [0.1, 11.56, 0.1], slate);
   for (const x of [1.68, 4.04, 10.63, 13.13, 17.88]) {
    const wide = x > 15,
     w = wide ? 2.43 : 1.67;
    d.box([x, 29.93, -0.94], [w, 1.82, 2.09], wide ? stone : slate);
    d.box([x, 30.9, -0.94], [w + 0.24, 0.17, 2.46], slate);
    d.add(plane, [x, 29.99, 0.14], glass, 'solid', [1.05, 1.34, 1]);
    d.add(sash, [x, 29.99, 0.16], white, 'solid', [1.05, 1.34, 1]);
   }
  });
 });
}

export const place: Place = {
 facade: true,
 draw: k => draw(k),
 light: withoutSides(k => draw(k)),
 far: k => draw(k, true)
};

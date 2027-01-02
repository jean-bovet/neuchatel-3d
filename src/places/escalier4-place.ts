import {CircleGeometry, PlaneGeometry} from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {front} from './shared/craft';
import {type Kit, type Place, type XY, glass, iron} from './shared/kit';
import {withoutSides} from './shared/light';

// Wall ends from swissBUILDINGS3D. All finishes, opening sizes, heights and
// roof details below are estimates from photographs. See docs/places/escalier4.md.
const corner: XY = [-85.04, -150.38],
 stone = 0xc9ab79,
 white = 0xf4efe1,
 oak = 0x754329,
 tile = 0x774538;

function draw(k: Kit, far = false) {
 const panel = new PlaneGeometry(),
  fan = new CircleGeometry(1, 10, 0, Math.PI);
 // Share complete sets of small strips in the desktop archive.
 const sash = mergeGeometries([
  ...[-0.48, 0, 0.48].map(x => new PlaneGeometry(0.043, 1).translate(x, 0, 0)),
  ...[-0.25, 0, 0.25].map(y => new PlaneGeometry(1, 0.016).translate(0, y, 0))
 ]);
 const joints = mergeGeometries(
  Array.from({length: 18}, (_, i) => new PlaneGeometry(0.88, 0.021).translate(0, i * 0.58, 0))
 );
 const hinges = mergeGeometries(
  [-0.33, 0.33].flatMap(y => [-0.74, 0.74].map(x => new PlaneGeometry(0.18, 0.014).translate(x, y, 0)))
 );
 const guard = mergeGeometries(
  Array.from({length: 9}, (_, i) => new PlaneGeometry(0.021, 0.48).translate((i - 4) / 8, 0, 0))
 );
 const spokes = mergeGeometries(
  [-Math.PI / 4, 0, Math.PI / 4].map(a => new PlaneGeometry(0.06, 1).translate(0, 0.5, 0).rotateZ(a))
 );
 // Clear the district's projecting sills (0.404 m). Keep its random window
 // sequence intact for the neighbouring houses. The end bay projects another
 // 0.58 m in the survey, between the two corner strips.
 const face = 0.43;
 function elevation(length: number, pink: boolean, end = false) {
  const top = pink ? 31.44 : 33.36,
   base = pink ? 20.8 : 19.8,
   split = pink ? 25.28 : 25.8,
   z = end ? 1.02 : face,
   mid = length / 2;
  function band(y: number, h: number, depth: number, color = stone) {
   k.box([mid, y, depth / 2], [length, h, depth], color);
  }
  band((top + base) / 2, top - base, z, pink ? 0xf2e6cd : 0xd8c5a5);
  if (pink) band((split + base) / 2, split - base, face + 0.01, 0xe4a69c);
  else band(20.92, 2.24, z + 0.01, 0xc5beb1);
  band(split, 0.15, z + 0.11);
  band(top - 0.22, 0.3, z + 0.13);
  band(top - 0.04, 0.12, z + 0.23, 0x644935);
  const piers = pink ? [] : end ? [0.46, length - 0.46] : [0.46, 4.4, length - 0.46];
  for (const x of piers) {
   k.box([x, 27.56, z], [0.88, 11, 0.14], stone);
   if (!far) k.fine(d => d.add(joints, [x, 22.6, z + 0.075], 0x927851));
  }
  // In the lower openings the fanlight sits above either a double door
  // or the stair window. Flat bars share one template with the upper lights.
  function opening(x: number, bottom: number, w: number, h: number, shutters = false, door = false, arch = false) {
   const y = bottom + h / 2,
    head = bottom + h,
    r = w / 2;
   k.box([x, y, z + 0.035], [w + 0.26, h + (arch ? 0 : 0.26), 0.09], stone);
   k.add(panel, [x, y, z + 0.09], door ? oak : glass, !door && !far && k.random() > 0.65 ? 'pane' : 'solid', [w, h, 1]);
   if (arch) {
    k.add(fan, [x, head, z + 0.08], stone, 'solid', [r + 0.13, r + 0.13, 1]);
    k.add(fan, [x, head, z + 0.095], 0x292425, 'solid', [r, r, 1]);
   }
   if (!door) k.box([x, bottom - 0.07, z + 0.09], [w + 0.43, 0.13, 0.26], stone);
   if (shutters)
    for (const s of [-1, 1]) {
     const u = x + s * (0.74 * w + 0.11);
     k.box([u, y, z + 0.106], [0.46 * w, h, 0.09], pink ? 0xfff4ee : 0x998d8b);
    }
   if (far) return;
   k.fine(d => {
    if (shutters) d.add(hinges, [x, y, z + 0.16], iron, 'solid', [w, h, 1]);
    function line(u: number, v: number, a: number, b: number, c = white) {
     d.add(panel, [x + u, v, z + 0.13], c, 'solid', [a, b, 1]);
    }
    if (door)
     for (const s of [-1, 1]) {
      line((s * w) / 4, y + 0.25, w * 0.36, h * 0.48, 0x302521);
      line((s * w) / 4, y - 0.67, w * 0.36, 0.49, 0x58301d);
     }
    if (door) {
     line(0, y, 0.06, h, 0x44291b);
     d.box([x, bottom - 0.18, z + 0.06], [w + 0.24, 0.36, 0.25], 0xb1a593);
    } else d.add(sash, [x, y, z + 0.13], white, 'solid', [w, h, 1]);
    if (arch) {
     line(0, head, w, 0.08, door ? oak : white);
     d.add(spokes, [x, head, z + 0.13], door ? oak : white, 'solid', [r, r, 1]);
     d.box([x, head + r + 0.04, z + 0.1], [0.25, 0.28, 0.13], stone);
    }
    if (!pink && !door && bottom < 24 && (end || x > 15)) {
     d.box([x, bottom + 0.5, z + 0.25], [w + 0.1, 0.06, 0.08], iron);
     d.add(guard, [x, bottom + 0.24, z + 0.25], iron, 'solid', [w, 1, 1]);
    }
   });
  }
  if (pink) {
   for (const y of [26.08, 28.99]) {
    band(y - 0.15, 0.13, z + 0.14);
    for (const x of [1.14, mid, length - 1.14]) {
     k.box([x, y - 0.42, z + 0.015], [0.14, 0.55, 0.05], stone);
     opening(x, y, 0.81, 1.76, true);
    }
   }
   for (const x of [1.24, 2.96]) opening(x, 23.98, 0.84, 0.32);
   opening(4.44, 21.55, 1.48, 2.36, false, true, true);
   // Enamel number plate.
   if (!far)
    k.fine(d => {
     d.box([5.6, 23.9, 0.48], [0.24, 0.17, 0.05], 0x19325b);
     for (const [u, v, w, h] of [
      [0.03, 0, 0.017, 0.13],
      [-0.035, 0.02, 0.017, 0.08],
      [0, -0.015, 0.1, 0.016]
     ])
      d.add(panel, [5.6 + u, 23.9 + v, 0.51], white, 'solid', [w, h, 1]);
    });
   return;
  }
  band(29.3, 0.11, z + 0.06);
  const bays = end ? [mid] : [2.25, 6.48, 10.14, 13.8, 17.46, 21.12];
  for (const x of bays) {
   for (const y of [26.4, 30.02]) opening(x, y, 1.33, 2.27, true);
   if (end) opening(x, 21.9, 1.86, 2.33, false, false, true);
   else if (x === bays[0] || x === bays[3]) opening(x, x < 4 ? 22.2 : 21.6, 1.75, 2.23, false, true, true);
   else opening(x, 22.53, 1.27, 2.38);
   if (!far)
    k.fine(d => {
     // Small roof lights with curved heads. The uphill one has a pitched cap.
     const pitched = !end && x < 4,
      w = pitched ? 1.35 : 0.95;
     d.box([x, 33.83, -0.91], [w, 0.96, 1.6], tile);
     d.add(panel, [x, 33.93, -0.09], glass, 'solid', [w - 0.2, 0.69, 1]);
     if (pitched) d.box([x, 34.38, -0.91], [1.52, 0.16, 1.85], 0x493a33);
     else {
      d.add(fan, [x, 34.3, -0.11], tile, 'solid', [0.48, 0.28, 1]);
      d.add(fan, [x, 34.27, -0.09], glass, 'solid', [0.38, 0.2, 1]);
     }
    });
  }
 }
 front(k, [-75.81, -153.4], [-80.66, -156.74], l => elevation(l, true));
 front(k, corner, [-106.02, -140.24], l => elevation(l, false));
 front(k, [-82.02, -155.08], corner, l => elevation(l, false, true));
}

export const place: Place = {
 facade: true,
 draw: k => draw(k),
 light: withoutSides(k => draw(k)),
 far: k => draw(k, true)
};

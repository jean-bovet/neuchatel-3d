import {ExtrudeGeometry, PlaneGeometry, Quaternion, Shape, Vector3} from 'three';
import {type Kit, type Place, type XY, glass, iron} from './shared/kit';
import {front} from './shared/craft';
import {unitBox} from './shared/batch';
import {withoutSides} from './shared/light';

// Surveyed wall endpoints in metres east and south. The two halves meet
// at the drainpipe. All finishes, offsets and openings are visual estimates
// from the author's photographs. See docs/places/puryquay.md.
const mole: XY = [65.25, 167.6],
 seam: XY = [81.17, 166.44],
 pury: XY = [97.07, 165.28],
 musee: XY = [110.79, 160.48],
 garden: XY = [127.06, 149.78],
 north: XY = [103.73, 136.16];
const stone = 0xd6b177,
 trim = 0xe4c48a,
 plaster = 0xf2e9ce,
 sash = 0xf4eedf,
 slate = 0x514642;

function balcony(k: Kit, x: number, y: number, width: number, far: boolean) {
 k.box([x, y, 0.82], [width, 0.18, 1.36], trim);
 for (const h of [0.25, 1.09]) k.box([x, y + h, 1.45], [width, 0.07, 0.08], iron);
 for (const s of [-1, 1]) {
  const end = x + s * (width / 2 - 0.04);
  k.box([end, y + 0.6, 1.45], [0.07, 1, 0.07], iron);
  k.box([end, y + 1.09, 0.87], [0.07, 0.07, 1.18], iron);
  k.box([end - s * 0.35, y - 0.24, 0.62], [0.22, 0.36, 0.74], stone);
 }
 if (!far)
  k.fine(d => {
   const count = Math.round(width / 0.17);
   for (let i = 1; i < count; i++) d.box([x + width * (i / count - 0.5), y + 0.65, 1.45], [0.034, 0.9, 0.034], iron);
   for (const s of [-1, 1])
    for (let i = 1; i < 7; i++) d.box([x + s * (width / 2 - 0.04), y + 0.61, 1.45 - i * 0.17], [0.03, 1, 0.03], iron);
  });
}

function draw(k: Kit, far: boolean) {
 // Flat paint and joinery need only their outward face.
 const face = new PlaneGeometry();
 function wall(a: XY, b: XY, bays: number, east: boolean, side: 'lake' | 'pury' | 'other', red = false) {
  front(k, b, a, L => {
   const lake = side === 'lake',
    arcade = !east && side === 'pury',
    top = east ? 17 : 18.55,
    belt = east ? 9.35 : 9.97,
    mid = L / 2,
    paint = east ? 0x8194a6 : 0xb3c8bf;
   // The terrain is about 4.9 m above the lake, well above the basement.
   k.box([mid, (top + 4.4) / 2, 0.04], [L + 0.14, top - 4.4, 0.21], east ? plaster : stone);
   k.box([mid, 5.18, 0.11], [L + 0.24, 1.54, 0.24], 0xc9bfaa);
   for (const y of [belt, top - 0.52]) k.box([mid, y, 0.16], [L + 0.4, 0.24, 0.42], trim);
   k.box([mid, top - 0.16, 0.25], [L + 0.65, 0.32, 0.72], trim);
   k.box([mid, top, 0.42], [L + 0.85, 0.13, 0.51], slate);
   if (east) for (const x of [0.27, L - 0.27]) k.box([x, 11.25, 0.1], [0.79, 10.65, 0.25], stone);
   if (!far)
    k.fine(d => {
     // Rusticated lower storey to the west, coursed quoins to the east.
     for (let y = 6; y < (east ? top - 0.7 : belt); y += 0.54)
      for (const x of east ? [0.27, L - 0.27] : [mid])
       d.add(face, [x, y, east ? 0.23 : 0.15], 0xa38155, 'solid', [east ? 0.79 : L, 0.037, 1]);
    });

   const step = (L - (east ? 4.9 : 3.65)) / (bays - 1);
   for (let i = 0; i < bays; i++) {
    const x = mid + (i - (bays - 1) / 2) * step;
    k.add(face, [x, 5.48, 0.24], iron, 'solid', [east ? 1.04 : 0.8, east ? 0.43 : 0.31, 1]);
    for (const [row, y, h] of east
     ? [
        [0, 7.52, 2.12],
        [1, 11.32, 2.35],
        [2, 14.84, 1.93]
       ]
     : [
        [0, 7.73, 2.48],
        [1, 12.02, 2.55],
        [2, 15.93, 2.04]
       ]) {
     // The street entrance is recessed behind square stone piers. Keep
     // the survey intact and suggest depth with a shaded backing.
     if (arcade && !row && i === bays - 1) {
      k.box([x, 7.28, 0.21], [3.23, 5.16, 0.1], 0x736044);
      k.box([x, 6.84, 0.29], [1.72, 4.24, 0.07], 0x433730);
      for (const s of [-1, 1]) k.box([x + s * 1.39, 7.28, 0.42], [0.42, 5.16, 0.61], trim);
      continue;
     }
     const door = lake && ((row === 1 && Math.abs(i - 2) <= 1) || (!east && row === 2 && i === 2));
     const bottom = door ? (row === 1 ? belt : 14.59) : y - h / 2;
     const height = y + h / 2 - bottom,
      centre = bottom + height / 2,
      w = row === 2 ? 1.24 : 1.38;
     k.box([x, centre, 0.17], [w + 0.36, height + 0.35, 0.17], east ? stone : trim);
     k.add(face, [x, centre, 0.263], glass, !far && k.random() > 0.68 ? 'pane' : 'glass', [w, height, 1]);
     if (!far) {
      k.box([x, bottom - 0.13, 0.27], [w + 0.53, 0.15, 0.34], trim);
      if (row === 1) k.box([x, y + h / 2 + 0.3, 0.26], [w + 0.66, 0.16, 0.39], trim);
      k.fine(d => {
       for (const t of [-0.48, 0, 0.48]) d.add(face, [x + t * w, centre, 0.28], sash, 'solid', [0.06, height, 1]);
       for (const t of [-0.47, 0.21, 0.48]) d.add(face, [x, centre + t * height, 0.28], sash, 'solid', [w, 0.065, 1]);
      });
     }
     for (const s of [-1, 1]) {
      const sx = x + s * (w / 2 + 0.47);
      k.add(face, [sx, centre, 0.195], paint, 'solid', [0.59, height, 1]);
      if (!far)
       k.fine(d => {
        for (const t of [-0.39, 0.39])
         d.add(face, [sx, centre + height * t, 0.203], 0x667574, 'solid', [0.55, 0.04, 1]);
       });
     }
    }
   }
   if (!lake) return;
   if (!east && !red) k.box([0, 11.83, 0.26], [0.11, 13.62, 0.14], 0x745f4d);
   balcony(k, mid, belt, east ? 9.45 : 8.35, far);
   if (!east) {
    balcony(k, mid, 14.59, 3.72, far);
    if (!red) balcony(k, mid, 18.72, 3.08, far);
   }
   // Estimated mansard apron on the west and roof lights on the east.
   // The surveyed hips and ridges remain behind these details.
   const tilt = (angle: number) => new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -angle);
   if (!east) {
    // Close the break in pitch back into the existing roof. Local x
    // in this section runs out towards the lake.
    const section = new Shape();
    section.moveTo(0.55, top);
    section.lineTo(-1.35, 21.47);
    section.lineTo(-4.6, 21.71);
    section.lineTo(-4.6, top);
    section.closePath();
    const apron = new ExtrudeGeometry(section, {depth: L, bevelEnabled: false});
    k.at([L, 0, 0], -Math.PI / 2, () => k.add(apron, [0, 0, 0], red ? 0xa25942 : slate));
    if (!far)
     k.fine(d => {
      for (let i = 1; i < 13; i++)
       d.add(
        face,
        [mid, top + (2.92 * i) / 13, 0.56 - (1.9 * i) / 13],
        red ? 0x8f4937 : 0x433b39,
        'solid',
        [L, 0.028, 1],
        tilt(0.58)
       );
     });
   }
   if (east) {
    // The surveyed pitch rises roughly 4.93 m in 5.3 m.
    const pitch = tilt(Math.atan2(5.3, 4.93));
    for (const x of [3.9, 13.65]) {
     k.add(unitBox, [x, 19.06, -1.36], slate, 'solid', [1.58, 1.66, 0.19], pitch);
     k.add(unitBox, [x, 19.16, -1.27], glass, 'glass', [1.3, 1.38, 0.1], pitch);
    }
    if (!far)
     for (const x of [5.5, 9.5, 13.5, 16.5]) {
      k.add(unitBox, [x, 21.1, -3.56], slate, 'solid', [0.86, 0.92, 0.2], pitch);
      k.add(unitBox, [x, 21.2, -3.47], glass, 'glass', [0.63, 0.73, 0.1], pitch);
     }
   }
   for (const x of east ? [6.25, 8.72, 11.19, 15.94] : red ? [5, 9.25, 13.6] : [1.97, 4.98, mid, 11.08]) {
    const y = top + (east ? 1.88 : 1.22),
     z = east ? -1.54 : -0.93;
    k.box([x, y, z], [1.49, 2.32, 2.14], 0x71645a);
    k.box([x, y + 1.18, z + 0.02], [1.68, 0.15, 2.34], slate);
    k.box([x, y, z + 1.08], [1.22, 1.99, 0.1], sash);
    k.add(face, [x, y, z + 1.14], glass, 'glass', [1.04, 1.79, 1]);
    if (!far) k.add(face, [x, y, z + 1.15], sash, 'solid', [0.055, 1.8, 1]);
   }
  });
 }
 wall(mole, seam, 5, false, 'lake', true);
 wall(seam, pury, 5, false, 'lake');
 wall(pury, [92.58, 149.69], 5, false, 'pury');
 wall(musee, garden, 5, true, 'lake');
 wall(north, musee, 7, true, 'pury');
 // Estimated returns. The remaining walls abut the neighbouring houses.
 wall([64.09, 151.83], mole, 5, false, 'other');
 wall([113.32, 129.84], north, 3, true, 'other');
 wall(garden, [120.7, 140.55], 3, true, 'other');
}

export const place: Place = {
 facade: true,
 draw: k => draw(k, false),
 light: withoutSides(k => draw(k, false)),
 far: k => draw(k, true),
 limestone: true
};

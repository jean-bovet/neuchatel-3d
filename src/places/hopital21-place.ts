import {BufferGeometry, Shape, ShapeGeometry, Vector3} from 'three';
import {type Kit, type P, type Place, glass, iron} from './shared/kit';
import {withoutSides} from './shared/light';

// Faubourg de l'Hôpital 21. Surveyed centre, wall axes, half spans and
// eaves, rounded to centimetres. Local +z looks out to the garden.
// All other dimensions and colours are estimates from the author's own
// photographs, including the partly hidden ends. See docs/places/hopital21.md.
const centre: P = [330.15, 0, -295.85],
 yaw = Math.atan2(13.85, 18.18),
 width = 11.43,
 depth = 7.74,
 courtTop = 16.95,
 gardenTop = 17.34;
const stone = 0xd7b075,
 trim = 0xe6c68c,
 plaster = 0xeee9d9,
 green = 0x305749,
 slate = 0x414852,
 zinc = 0x797e7b;

function facet(k: Kit, colour: number, a: P, b: P, c: P, d?: P) {
 const points = d ? [a, b, c, a, c, d] : [a, b, c];
 const face = new BufferGeometry().setFromPoints(points.map(p => new Vector3(...p)));
 face.computeVertexNormals();
 k.add(face, [0, 0, 0], colour);
}

// One reusable pair of louvred panels per shutter. Scale vertically to fit
// both window heights, keeping the same template throughout the archive.
function louvres() {
 const points: Vector3[] = [];
 for (const centreY of [-0.25, 0.25])
  for (let j = -2; j <= 2; j++) {
   const v = centreY + j * 0.069;
   const a = new Vector3(-0.21, v, 0),
    b = new Vector3(0.21, v, 0),
    c = new Vector3(0.21, v + 0.028, 0),
    d = new Vector3(-0.21, v + 0.028, 0);
   points.push(a, b, c, a, c, d);
  }
 const mesh = new BufferGeometry().setFromPoints(points);
 mesh.computeVertexNormals();
 return mesh;
}

function opening(k: Kit, x: number, z: number, upper: boolean, door: boolean, slats?: BufferGeometry) {
 const bottom = upper ? 13.55 : door ? 8.68 : 9.15,
  spring = upper ? 15.55 : 11.04,
  h = spring - bottom,
  y = bottom + h / 2,
  r = upper ? 0.59 : 0.71;
 if (upper) k.box([x, y, z], [1.46, h + 0.26, 0.12], trim);
 else {
  // Semicircular fanlight and its narrow stone archivolt.
  for (const [radius, offset, colour] of [
   [r + 0.13, 0.04, trim],
   [r, 0.07, glass]
  ]) {
   const arch = new Shape();
   arch.absarc(0, 0, radius, 0, Math.PI, false);
   k.add(new ShapeGeometry(arch, 6), [x, spring, z + offset], colour);
  }
 }
 k.box(
  [x, y, z + 0.08],
  [2 * r, h, 0.07],
  door ? 0x824322 : glass,
  slats && !door && k.random() < 0.26 ? 'pane' : 'solid'
 );
 if (!door) for (const s of [-1, 1]) k.box([x + s * (r + 0.32), y, z + 0.08], [0.55, h, 0.1], green);
 if (!slats) return;
 k.fine(d => {
  d.box([x, y, z + 0.13], [0.055, h, 0.05], iron);
  d.box([x, spring - 0.05, z + 0.13], [2 * r + 0.14, 0.1, 0.08], green);
  for (const s of [-1, 1]) {
   if (!upper) d.bar([x, spring, z + 0.1], [x + s * 0.49, spring + 0.49, z + 0.1], 0.024, iron, 4);
   if (door) d.box([x + s * 0.34, y, z + 0.13], [0.53, h - 0.3, 0.05], 0x96522c);
   else {
    d.box([x, y + (s * h) / 6, z + 0.13], [2 * r, 0.04, 0.04], green);
    const leaf = x + s * (r + 0.32);
    for (let i = 0; i < 2; i++) {
     const centreY = y + ((i - 0.5) * h) / 2;
     d.box([leaf, centreY, z + 0.14], [0.42, h * 0.42, 0.04], 0x406554);
    }
    d.add(slats, [leaf, y, z + 0.17], green, 'solid', [1, h, 1]);
   }
  }
 });
}

function entrance(k: Kit, lite: boolean) {
 // The canopy has a hipped glass top on two iron brackets.
 const left: P = [-3.25, 11.5, 2.5],
  right: P = [3.25, 11.5, 2.5],
  a: P = [-1.76, 11.96, 0.68],
  b: P = [1.76, 11.96, 0.68];
 k.box([0, 11.45, 2.5], [6.55, 0.1, 0.11], iron);
 facet(k, 0x93a5a1, left, right, b, a);
 facet(k, 0x819492, left, a, [-3.25, 11.5, 0.68]);
 facet(k, 0x819492, right, [3.25, 11.5, 0.68], b);
 facet(k, glass, right, left, a, b);
 if (!lite)
  k.fine(d => {
   for (let i = -4; i <= 4; i++) d.bar([i * 0.8, 11.54, 2.5], [i * 0.44, 12, 0.68], 0.034, iron, 4);
   for (const s of [-1, 1]) {
    d.bar([s * 2.9, 10.39, 0.7], [s * 2.9, 11.45, 2.4], 0.05, iron, 5);
    d.box([s * 1.24, 10.45, 0.94], [0.19, 0.34, 0.19], 0xffdfa1, 'lamp');
    d.box([s * 1.24, 10.66, 0.94], [0.28, 0.1, 0.28], iron);
   }
  });
}

function pediment(k: Kit, lite: boolean) {
 k.box([0, 17.82, 0.09], [23, 1.06, 0.4], stone);
 k.box([0, 18.38, 0.1], [23.24, 0.14, 0.58], trim);
 const gable = new Shape();
 gable.moveTo(-4.36, 0);
 gable.lineTo(4.36, 0);
 gable.lineTo(0, 1.86);
 k.add(new ShapeGeometry(gable), [0, 17.38, 0.78], stone);
 k.box([0, 17.88, 0.49], [8.6, 1, 0.54], stone);
 for (const s of [-1, 1]) {
  k.bar([0, 19.26, 0.8], [s * 4.5, 17.36, 0.8], 0.15, trim, 5);
  if (!lite)
   k.fine(d => {
    // Simplified shield and scrolls in relief.
    for (let i = 1; i <= 5; i++) d.post([s * i * 0.36, 18.14 - i * 0.07, 0.82], 0.19, 0.12, 0.47 - i * 0.05, trim, 5);
   });
 }
 k.post([0, 18.11, 0.87], 0.22, 0.42, 0.77, trim, 6);
}

function facade(k: Kit, side: number, slats?: BufferGeometry) {
 const garden = side === 0,
  end = side % 2 !== 0,
  span = end ? depth : width,
  top = garden ? gardenTop : courtTop;
 k.box([0, (top + 3.55) / 2, 0], [2 * span, top - 3.55, 0.16], garden ? stone : plaster);
 k.box([0, 6, 0.06], [2 * span, 5.2, 0.18], 0xc2ac88);
 for (const s of [-1, 1]) k.box([s * (span - 0.39), 12.52, 0.09], [0.9, 8.54, 0.21], stone);
 if (!end) k.box([0, 12.57, 0.32], [8.42, 8.83, 0.7], stone);
 for (const [y, h, reach] of [
  [11, 0.12, 0.16],
  [13, 0.28, 0.34],
  [top - 0.83, 0.93, 0.23],
  [top - 0.19, 0.38, 0.55]
 ]) {
  k.box([0, y, 0], [2 * span + reach, h, reach * 2], stone);
  if (!end) k.box([0, y, 0.61], [8.46 + reach, h, reach], trim);
 }
 // The ends repeat the visible plaster and arches with an estimated four bays.
 for (const x of end ? [-5.2, -1.74, 1.74, 5.2] : [-9.27, -5.88, -2.52, 0, 2.52, 5.88, 9.27]) {
  const z = !end && Math.abs(x) < 4 ? 0.69 : 0.1;
  opening(k, x, z, true, false, slats);
  opening(k, x, z, false, !garden && x === 0, slats);
 }
 if (end) return;
 if (garden) pediment(k, !slats);
 else entrance(k, !slats);
 for (let i = 0; i < 6; i++) {
  const h = 8.68 - i * 0.17;
  k.box([0, (h + 5) / 2, 1.02 + i * 0.34], [garden ? 22.98 : 4.45, h - 5, 0.7], 0xbab1a2);
 }
}

function roof(k: Kit, lite: boolean) {
 // Estimated break of the mansard over the intact surveyed hip. Each
 // ring runs clockwise in plan, starting at the south corner.
 const ring = (w: number, d: number, garden: number, court: number): P[] => [
  [-w, garden, d],
  [w, garden, d],
  [w, court, -d],
  [-w, court, -d]
 ];
 const eave = ring(width + 0.35, depth + 0.35, gardenTop, courtTop),
  bend = ring(8.89, 5.03, 20.48, 20.48),
  ridge = ring(7.2, 0, 22.03, 22.03);
 for (let i = 0; i < 4; i++) {
  const j = (i + 1) % 4;
  for (const [a, b] of [
   [eave, bend],
   [bend, ridge]
  ]) {
   facet(k, slate, a[i], a[j], b[j], b === ridge && i % 2 ? undefined : b[i]);
  }
 }
 // A small hip above the projecting entrance.
 const peak: P = [0, 19.16, -6.24];
 facet(k, 0x505862, [4.4, courtTop, -8.64], [-4.4, courtTop, -8.64], peak);
 facet(k, slate, [4.4, courtTop, -6], [4.4, courtTop, -8.64], peak);
 facet(k, slate, [-4.4, courtTop, -8.64], [-4.4, courtTop, -6], peak);
 // Six low dormers, one high light and a second, partly obscured
 // opening estimated as a small skylight. The central pair sits forward.
 for (const x of [-8.46, -4.77, -0.96, 0.96, 4.77, 8.46, 0]) {
  const high = x === 0,
   y = high ? 20.74 : 17.86,
   z = high ? -4.68 : Math.abs(x) < 2 ? -8.02 : -7.56,
   w = high ? 0.76 : 1.17;
  k.box([x, y, z + 0.95], [w, w * 1.15, 1.9], zinc);
  k.box([x, y, z - 0.03], [w * 0.72, w * 0.95, 0.08], glass);
  k.box([x, y + w * 0.59, z + 0.94], [w + 0.13, 0.09, 2.08], slate);
  if (!lite) k.fine(d => d.box([x, y + 0.18, z - 0.08], [w * 0.75, 0.04, 0.04], zinc));
 }
 k.box([-1.91, 20.91, -3.95], [0.65, 0.27, 0.77], zinc);
 // Three stacks on the court slope and two estimated behind the ridge.
 for (const [x, z, top] of [
  [-5, -4, 22.65],
  [-2.88, -3.86, 23.03],
  [3.56, -4, 23.41],
  [3.86, 2, 22.51],
  [-2, 2, 22.45]
 ]) {
  k.box([x, (top + 19) / 2, z], [0.7, top - 19, 0.91], stone);
  k.box([x, top, z], [0.82, 0.12, 1.02], trim);
  if (!lite)
   k.fine(d => {
    for (const dx of [-0.21, 0, 0.21]) d.box([x + dx, top - 0.23, z - 0.46], [0.11, 0.26, 0.05], iron);
   });
 }
}

function draw(k: Kit, lite = false) {
 const slats = lite ? undefined : louvres();
 k.at(centre, yaw, () => {
  for (let side = 0; side < 4; side++)
   k.at([0, 0, 0], (side * Math.PI) / 2, () => k.at([0, 0, side % 2 ? width : depth], 0, () => facade(k, side, slats)));
  roof(k, lite);
 });
}

export const place: Place = {
 facade: true,
 draw: k => draw(k),
 light: withoutSides(k => draw(k)),
 far: k => draw(k, true),
 limestone: true
};

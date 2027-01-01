import {BufferGeometry, CylinderGeometry, ExtrudeGeometry, PlaneGeometry, Shape, Vector2, Vector3} from 'three';
import {front} from './shared/craft';
import {type Kit, type Place, type XY, glass} from './shared/kit';

// The two ends of the surveyed street front (swissBUILDINGS3D), west then
// east. Every wall of the front lies on this line or a step of about 1.4 m
// off it. See docs/places/sablons35.md.
const west: XY = [189.3, -603.28],
 east: XY = [254.49, -636.28];
const along = [0.8922, -0.4516],
 out = [0.4516, 0.8922];
// Surveyed wall bottom, and the tops of the wings and of the two centres.
const foot = 48.8,
 wingTop = 68.5,
 roofTop = 71.4;
// Floor levels are estimates: five storeys of 2.9 m end at the surveyed wing
// roof and a sixth at the centre roof. The shops take what is left below.
const floor = (n: number) => 54 + (n - 1) * 2.9,
 eaves = roofTop - 0.5;
// Colours are estimates from the author's photographs.
const panel = 0xe6e0d0,
 white = 0xf0ede4,
 joint = 0xb9b2a2,
 granite = 0xa6a199,
 blind = 0xc8bda3,
 silver = 0xaeb4b6,
 mirror = 0x35495a,
 concrete = 0xcbc6b8,
 awning = 0xe3bb4c,
 gravel = 0x9b968a,
 solar = 0x1d2836;
// Measured runs along the front: start, end and step off the line.
// A centre is two full-height panels either side of the balcony recess.
const slabs = [
 {wing: [0, 6.44], left: [6.44, 11.4], recess: [11.4, 18.01], right: [18.01, 23.08], end: [23.08, 28.95]},
 {wing: [43.79, 51.4], left: [51.4, 55.2], recess: [55.2, 61.8], right: [61.8, 66.6], end: [66.6, 73.07]}
];
const link = [28.95, 43.79],
 linkStep = 1.4,
 recessStep = -1.4;
// The other surveyed walls: both ends of each run, then bottom and top. The
// order of the ends gives the outward side. The back is an estimate.
type Wall = [x0: number, z0: number, x1: number, z1: number, top: number, bottom?: number];
const walls: Wall[] = [
 [184.09, -613.62, 189.3, -603.28, wingTop],
 [189.85, -616.55, 184.09, -613.62, wingTop],
 [189.85, -616.55, 195.05, -606.19, roofTop, wingTop],
 [209.89, -613.7, 204.69, -624.06, roofTop, wingTop],
 [228.75, -636.22, 204.69, -624.06, wingTop],
 [228.75, -636.22, 233.91, -625.94, roofTop, wingTop],
 [248.81, -633.43, 243.63, -643.73, roofTop, wingTop],
 [249.31, -646.59, 243.63, -643.73, wingTop],
 [254.49, -636.28, 249.31, -646.59, wingTop],
 // Steps of the street front.
 [199.47, -608.44, 198.84, -609.67, roofTop],
 [204.74, -612.66, 205.39, -611.42, roofTop],
 [215.13, -616.36, 215.76, -615.11, wingTop],
 [228.98, -621.86, 228.31, -623.18, wingTop],
 [238.55, -628.27, 237.96, -629.46, roofTop],
 [243.88, -632.44, 244.5, -631.26, roofTop]
];
// The two rear wings have the same plan, 39.1 m east and 19.77 m north apart.
const rear: [number, number, number, number][] = [
 [184.34, -627.51, 185.91, -624.38],
 [185.91, -624.38, 186.87, -624.06],
 [188.34, -621.19, 187.98, -620.26],
 [187.98, -620.26, 189.57, -617.1],
 [194, -632.55, 184.34, -627.51],
 [199.01, -634.95, 194, -632.55],
 [200.57, -631.8, 199.01, -634.95],
 [200.24, -630.83, 200.57, -631.8],
 [202.68, -627.65, 201.7, -627.96],
 [204.29, -624.53, 202.68, -627.65]
];
// Their side recesses, each with a stack of rounded balconies.
const sides: [number, number, number, number][] = [
 [186.87, -624.06, 188.34, -621.19],
 [201.7, -627.96, 200.24, -630.83]
];
// The ground floor stands forward of the flats, under their first terrace.
const podium = 3;

function draw(k: Kit, lite = false) {
 // One unit half-round, open at the back, bulging towards the street.
 const round = new CylinderGeometry(1, 1, 1, 6, 1, true, -Math.PI / 2, Math.PI),
  // Flat pieces seen from one side only.
  pane = new PlaneGeometry(),
  flatPane = new PlaneGeometry().rotateX(-Math.PI / 2),
  disc = new CylinderGeometry(1, 1, 1, 6, 1, false, -Math.PI / 2, Math.PI);
 // Plan of one balcony: flush at its west end, swelling to a rounded east end.
 const plan = new Shape();
 plan.moveTo(0, 1.4);
 plan.lineTo(0, -0.15);
 plan.splineThru(
  [
   [2, -0.55],
   [3.8, -1.15],
   [5, -1.5],
   [5.8, -1.45],
   [6.35, -1],
   [6.6, -0.2]
  ].map(([x, y]) => new Vector2(x, y))
 );
 plan.lineTo(6.6, 1.4);
 const tray = new ExtrudeGeometry(plan, {depth: 1, bevelEnabled: false, curveSegments: lite ? 1 : 2}).rotateX(
  -Math.PI / 2
 );

 const ground = (x: number, z: number) =>
  k.height(west[0] + along[0] * x + out[0] * z, west[1] + along[1] * x + out[1] * z);

 function skin(x0: number, x1: number, z: number, top: number) {
  const mid = (x0 + x1) / 2,
   len = x1 - x0;
  k.add(pane, [mid, (foot + top) / 2, z + 0.08], panel, 'solid', [len, top - foot, 1]);
  if (lite) return;
  k.fine(d => {
   for (let n = 2; floor(n) < top - 0.5; n++) d.add(pane, [mid, floor(n), z + 0.09], joint, 'solid', [len, 0.04, 1]);
   for (const x of [x0 + 0.02, x1 - 0.02])
    d.box([x, (floor(1) + top) / 2, z + 0.09], [0.04, top - floor(1), 0.02], joint);
  });
 }

 function windows(x: number, z: number, storeys: number, level = 0) {
  for (let n = 1; n <= storeys; n++) {
   if (floor(n) + 0.5 < level) continue;
   const y = floor(n) + 1.6,
    lit = k.random() > 0.6,
    drawn = k.random();
   // Roller blinds: up, half way or down.
   const drop = drawn > 0.72 ? 1.5 : drawn > 0.45 ? 0.7 : 0;
   const shut = drop > 1;
   k.add(pane, [x, y, z + 0.13], shut ? blind : glass, shut ? 'solid' : lit ? 'pane' : 'glass', [1.5, 1.5, 1]);
   if (!lite)
    k.fine(d => {
     d.add(pane, [x, y, z + 0.1], white, 'solid', [1.72, 1.72, 1]);
     if (!shut) d.add(pane, [x, y, z + 0.15], white, 'solid', [0.05, 1.5, 1]);
     if (drop && !shut) d.add(pane, [x, y + 0.75 - drop / 2, z + 0.16], blind, 'solid', [1.5, drop, 1]);
     d.box([x, y - 0.8, z + 0.14], [1.78, 0.06, 0.14], white);
    });
  }
 }

 // A glazed bay over four storeys: straight sides and a bowed front. The
 // surveyed roof gives its width and depth. A railed terrace closes it.
 const bow = (r: number, side: number, front: number) => {
  const shape = new Shape();
  shape.moveTo(-r, 0);
  shape.lineTo(r, 0);
  shape.lineTo(r, side);
  shape.quadraticCurveTo(0, 2 * front - side, -r, side);
  return shape;
 };
 // Plans are drawn with the street at +y, then laid flat and extruded up.
 const upright = (shape: Shape) =>
  new ExtrudeGeometry(shape, {depth: 1, bevelEnabled: false, curveSegments: 4}).rotateX(Math.PI / 2).translate(0, 1, 0);
 // Glass needs no top or bottom: an upright strip along the plan.
 const ribbon = (shape: Shape) => {
  const [start, ...points] = shape.getPoints(4);
  points.push(start);
  const at = (p: Vector2, y: number) => new Vector3(p.x, y, p.y);
  const strip = new BufferGeometry().setFromPoints(
   points.slice(1).flatMap((q, i) => {
    const p = points[i];
    return [at(p, 0), at(p, 1), at(q, 1), at(p, 0), at(q, 1), at(q, 0)];
   })
  );
  strip.computeVertexNormals();
  return strip;
 };
 const glazed = ribbon(bow(2, 1.25, 2)),
  band = upright(bow(2.03, 1.28, 2.03)),
  cap = upright(bow(2.5, 1.9, 2.65)),
  railing = ribbon(bow(2.47, 1.87, 2.62));
 const face = bow(2.03, 1.28, 2.03).getPoints(4).slice(2);
 function bay(x: number, z: number) {
  const y0 = floor(2),
   y1 = floor(6);
  k.add(glazed, [x, y0, z], mirror, 'glass', [1, y1 - y0 - 0.5, 1]);
  k.add(band, [x, y0 - 0.3, z], granite, 'solid', [1, 0.3, 1]);
  k.add(cap, [x, y1 - 0.3, z], concrete, 'solid', [1, 0.36, 1]);
  k.add(railing, [x, y1 + 0.06, z], mirror, 'glass', [1, 0.9, 1]);
  if (lite) return;
  k.fine(d => {
   d.add(railing, [x, y1 + 0.94, z], silver, 'solid', [1.01, 0.07, 1.01]);
   for (let n = 2; n <= 5; n++)
    for (const dy of [-0.12, 0.4, 2.1]) d.add(band, [x, floor(n) + dy, z], silver, 'solid', [1, 0.06, 1]);
   for (const q of face) d.box([x + q.x, (y0 + y1) / 2 - 0.25, z + q.y], [0.07, y1 - y0 - 0.5, 0.07], silver);
   for (const s of [-1, 1]) d.box([x + s * 2.02, (y0 + y1) / 2 - 0.25, z + 0.65], [0.05, y1 - y0 - 0.5, 0.06], silver);
  });
 }

 // The recess between the two panels: five solid balconies, the railed
 // terrace of the set-back floor, and the roof slab that follows them.
 function balconies(x0: number, x1: number) {
  const mid = (x0 + x1) / 2,
   wide = (x1 - x0) / 6.6;
  skin(x0, x1, recessStep, floor(6));
  for (let n = 1; n <= 6; n++) {
   k.add(pane, [mid, floor(n) + 1.25, recessStep + 0.12], glass, k.random() > 0.55 ? 'pane' : 'glass', [4.7, 2.15, 1]);
   k.add(tray, [x0, floor(n) - 0.2, 0], white, 'solid', [wide, n < 6 ? 1.25 : 0.62, 1]);
  }
  k.add(tray, [x0, eaves, 0], white, 'solid', [wide, roofTop - eaves + 0.05, 1]);
  // Striped in the photographs; one plain cloth here.
  k.box([mid + 0.6, eaves - 0.28, 0.45], [3.6, 0.07, 1.7], awning);
  if (lite) return;
  k.fine(d => {
   for (const [x, z] of [
    [2, 0.28],
    [4.7, 1.1]
   ])
    d.post([x0 + x * wide, (floor(1) + eaves) / 2, z], 0.09, 0.09, eaves - floor(1), silver, 8);
   const edge = plan.getPoints(2).slice(1, -1);
   for (const y of [floor(6) + 0.6, floor(6) + 0.78, floor(6) + 0.96, ...[1, 2, 3, 4, 5].map(n => floor(n) + 1.2)])
    for (let i = 1; i < edge.length; i++) {
     const p = edge[i - 1],
      q = edge[i];
     d.bar([x0 + p.x * wide, y, -p.y - 0.06], [x0 + q.x * wide, y, -q.y - 0.06], 0.025, silver, 4);
    }
   for (let n = 1; n <= 6; n++) d.box([mid, floor(n) + 1.25, recessStep + 0.13], [0.06, 2.15, 0.03], white);
  });
 }

 // The set-back top floor, drawn on the surveyed wall: its terrace parapet,
 // the glazing in shade behind, and the edge of the flat roof above.
 function attic(x0: number, x1: number) {
  const mid = (x0 + x1) / 2,
   len = x1 - x0;
  k.add(pane, [mid, (wingTop + eaves) / 2, 0.08], glass, 'glass', [len, eaves - wingTop, 1]);
  k.box([mid, (eaves + roofTop) / 2 + 0.03, 0.28], [len, roofTop - eaves + 0.05, 0.75], white);
  if (lite) return;
  k.fine(d => {
   for (const dy of [0.22, 0.4]) d.box([mid, wingTop + dy, 0.1], [len, 0.035, 0.035], silver);
   for (let x = x0 + 0.1; x < x1; x += 1.6)
    d.box([x, (wingTop + eaves) / 2, 0.09], [0.08, eaves - wingTop, 0.04], white);
  });
 }

 // Granite posts and beam in front of an entrance, up to the second floor.
 function portal(x: number, half: number) {
  const z = podium + 0.35,
   top = floor(2) - 0.25;
  for (const s of [-1, 1]) {
   const base = ground(x + s * half, z);
   k.box([x + s * half, (base + top) / 2, z], [0.62, top - base, 0.62], granite);
   k.box([x + s * half, top - 0.28, z / 2], [0.5, 0.5, z], granite);
  }
  k.box([x, top - 0.28, z], [half * 2 + 0.62, 0.62, 0.62], granite);
 }

 // A wall away from the street: panels, and windows above the garden.
 function plain([x0, z0, x1, z1, top, bottom]: Wall) {
  const level = k.height((x0 + x1) / 2, (z0 + z1) / 2);
  front(k, [x1, z1], [x0, z0], L => {
   const low = bottom ?? Math.max(foot, level - 1.5);
   k.add(pane, [L / 2, (low + top) / 2, 0.07], panel, 'solid', [L + 0.14, top - low, 1]);
   if (!lite) k.fine(d => d.box([L / 2, top + 0.02, 0.04], [L, 0.14, 0.24], white));
   if (L < 2.8 || bottom) return;
   const bays = Math.max(1, Math.round(L / 3.3));
   for (let i = 0; i < bays; i++) windows(((i + 0.5) * L) / bays, 0, top > wingTop ? 6 : 5, level);
  });
 }

 function rounded([x0, z0, x1, z1]: [number, number, number, number]) {
  const level = k.height((x0 + x1) / 2, (z0 + z1) / 2);
  plain([x0, z0, x1, z1, roofTop]);
  front(k, [x1, z1], [x0, z0], L => {
   for (let n = 1; n <= 6; n++) {
    if (floor(n) < level - 0.5) continue;
    k.add(disc, [L / 2, floor(n) + 0.3, 0], white, 'solid', [2.3, 1, 1.9]);
    if (!lite)
     k.fine(d => {
      for (const dy of [0.95, 1.1]) d.add(round, [L / 2, floor(n) + dy, 0], silver, 'solid', [2.28, 0.04, 1.88]);
     });
   }
  });
 }

 for (const wall of walls) plain(wall);
 for (const [dx, dz] of [
  [0, 0],
  [39.1, -19.77]
 ]) {
  for (const [x0, z0, x1, z1] of rear) plain([x0 + dx, z0 + dz, x1 + dx, z1 + dz, roofTop]);
  for (const [x0, z0, x1, z1] of sides) rounded([x0 + dx, z0 + dz, x1 + dx, z1 + dz]);
 }

 front(k, east, west, L => {
  // Flat gravel roofs with the solar panels seen in SWISSIMAGE, simplified.
  const flat = (x0: number, x1: number, z0: number, z1: number, y: number) =>
   k.add(flatPane, [(x0 + x1) / 2, y + 0.09, (z0 + z1) / 2], gravel, 'solid', [x1 - x0, 1, z1 - z0]);
  const cells = (x0: number, x1: number, z0: number, z1: number, y: number) => {
   k.add(flatPane, [(x0 + x1) / 2, y + 0.26, (z0 + z1) / 2], solar, 'solid', [x1 - x0, 1, z1 - z0]);
   if (!lite)
    k.fine(d => {
     for (let x = x0 + 1.05; x < x1 - 0.3; x += 1.05)
      d.add(flatPane, [x, y + 0.3, (z0 + z1) / 2], silver, 'solid', [0.05, 1, z1 - z0]);
    });
  };
  flat(0.1, 6.4, -11.5, -0.1, wingTop);
  flat(23.1, 50, -11.5, 0, wingTop);
  flat(66.7, 73, -11.5, -0.1, wingTop);
  cells(26, 46, -10.9, -9.3, wingTop);
  cells(30, 33, -8, -2, wingTop);
  cells(37, 41, -8, -3, wingTop);
  cells(31, 45, -1.7, -0.2, wingTop);
  for (const x of [6.5, 50.1]) {
   flat(x, x + 16.5, -11.5, 0, roofTop);
   flat(x + 0.8, x + 15.7, -23.7, -12.3, roofTop);
   cells(x + 0.5, x + 16, -1.9, -0.4, roofTop);
   cells(x + 14.4, x + 16, -11, -2.3, roofTop);
   cells(x + 4, x + 9.5, -7, -3.2, roofTop);
   cells(x + 1.2, x + 15.4, -23.3, -21.8, roofTop);
   cells(x + 1.2, x + 2.8, -21.4, -13, roofTop);
   cells(x + 13.7, x + 15.3, -21.4, -13, roofTop);
   cells(x + 4.2, x + 7, -20, -14.5, roofTop);
   cells(x + 9.5, x + 12.3, -20, -14.5, roofTop);
   k.box([x + 8, roofTop + 0.6, -9.2], [2, 1.2, 1.8], concrete);
  }
  for (const slab of slabs) {
   skin(slab.wing[0], slab.wing[1], 0, wingTop);
   skin(slab.left[0], slab.left[1], 0, wingTop);
   skin(slab.right[0], slab.right[1], 0, wingTop);
   skin(slab.end[0], slab.end[1], 0, wingTop);
   for (const [x0, x1] of [slab.wing, slab.end])
    k.box([(x0 + x1) / 2, wingTop + 0.02, 0.06], [x1 - x0, 0.14, 0.32], white);
   // The east slab rises 1.4 m before its wall steps.
   attic(slab === slabs[0] ? slab.left[0] : 50.03, slab.left[1]);
   attic(slab.right[0], slab.right[1]);
   balconies(slab.recess[0], slab.recess[1]);
  }
  // The lower link between the two slabs, with its pair of bays.
  skin(link[0], link[1], linkStep, wingTop);
  k.box([(link[0] + link[1]) / 2, wingTop + 0.02, linkStep + 0.06], [link[1] - link[0], 0.14, 0.32], white);
  for (const x of [30.7, 42.2]) windows(x, linkStep, 5);
  // One column of windows on each stretch of wall between the bays.
  for (const x of [1.7, 9.5, 20.5, 28, 45.6, 53.4, 64.2, 71.9]) windows(x, 0, 5);
  for (const x of [5.55, 25.1, 49.45, 68.7]) {
   bay(x, 0);
   portal(x, 2.3);
  }
  for (const x of [34.5, 38.5]) bay(x, linkStep);
  portal(36.5, 4.2);

  // Ground floor: shop fronts between granite piers, under the terrace wall.
  const spans = Math.round(L / 3.65),
   span = L / spans,
   lip = floor(1) + 0.9,
   head = floor(1) - 0.45;
  k.box([L / 2, (foot + floor(1)) / 2, (podium - 0.3) / 2], [L, floor(1) - foot, podium - 0.3], panel);
  k.box([L / 2, (head + lip) / 2, podium - 0.05], [L, lip - head, 0.3], granite);
  for (let i = 0; i < spans; i++) {
   const x = (i + 0.5) * span,
    base = Math.min(ground(x - span / 2, podium), ground(x + span / 2, podium)) - 0.3;
   k.add(pane, [x, (base + head) / 2, podium - 0.24], glass, i % 3 === 1 ? 'pane' : 'glass', [
    span - 0.5,
    head - base,
    1
   ]);
   if (!lite)
    k.fine(d => {
     for (const s of i === spans - 1 ? [-0.5, 0.5] : [-0.5])
      d.box([x + s * span, (base + head) / 2, podium - 0.1], [0.5, head - base, 0.3], granite);
     for (const t of [-0.25, 0, 0.25])
      d.box([x + t * (span - 0.5), (base + head) / 2, podium - 0.21], [0.06, head - base, 0.05], silver);
     d.box([x, head - 0.5, podium - 0.21], [span - 0.5, 0.06, 0.05], silver);
    });
   if (i === 6 || i === 7) k.box([x, head - 0.25, podium + 0.55], [span - 0.6, 0.09, 1.1], awning);
  }
 });
}

export const place: Place = {facade: true, draw: k => draw(k), far: k => draw(k, true)};

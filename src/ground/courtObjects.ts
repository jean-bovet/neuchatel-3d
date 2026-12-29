import {fountainWater} from '../places/shared/fountain';
import * as T from 'three';
import type {CameraGround} from './cameraGround';
import type {Geography} from '../data/geography';
import {Batch} from '../places/shared/batch';
import {Kit, iron, type PlaceFinishes} from '../places/shared/kit';
import {lampsOn} from '../rendering/hillLight';
import {phone} from '../app/phone';
import {chateauEvoleOpen, evoleBank} from '../roads/chateauEvolePass';
import {puryOpen} from '../roads/puryPass';
import {tertreOpen} from '../roads/tertrePass';
import {universityOpen} from '../roads/universityPass';
import {petalCorolla} from './plantDetails';
import {winterBare} from './season';

export function rebuild(
 mesh: T.Mesh,
 ground: CameraGround,
 cells: Uint8Array,
 field: Uint8Array,
 cx: number,
 cz: number,
 radius: number
) {
 const width = 1200;
 const positions: number[] = [],
  colors: number[] = [],
  indices: number[] = [];
 function point(x: number, z: number, h: number, r: number, g: number, b: number) {
  positions.push(x, ground.height(x, z) + h, z);
  colors.push(r, g, b);
 }
 for (let z = Math.max(-400, cz - radius); z < Math.min(200, cz + radius); z++)
  for (let x = Math.max(-300, cx - radius); x < Math.min(900, cx + radius); x++) {
   const id = (z + 400) * width + x + 300,
    c = cells[id];
   if (
    !c ||
    puryOpen(x + 0.5, z + 0.5) ||
    universityOpen(x + 0.5, z + 0.5, 0.75) ||
    tertreOpen(x + 0.5, z + 0.5) ||
    chateauEvoleOpen(x + 0.5, z + 0.5) ||
    evoleBank(x + 0.5, z + 0.5)
   )
    continue;
   const edge = cells[id - 1] !== c || cells[id + 1] !== c || cells[id - width] !== c || cells[id + width] !== c;
   let seed = Math.imul(id + 1, 2654435761);
   const rand = () => ((seed = Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
   // Fine drainage slots, small meadow flowers and rounded shore stones.
   // Feature locations within the classified ground are illustrative.
   if (c === 1 && id % 37 === 0) {
    for (let j = 0; j < 7; j++) {
     const n = positions.length / 3;
     for (const [dx, dz] of [
      [0, 0],
      [0, 0.18],
      [0.022, 0.18],
      [0.022, 0]
     ])
      point(x + 0.1 + j * 0.045 + dx, z + 0.11 + dz, 0.029, 0.04, 0.046, 0.049);
     indices.push(n, n + 1, n + 2, n, n + 2, n + 3);
    }
   }
   if (c === 2 && edge && rand() < 0.36) {
    for (let j = 0; j < 5; j++) {
     const u = x + 0.15 + rand() * 0.7,
      v = z + 0.15 + rand() * 0.7,
      h = 0.1 + rand() * 0.14,
      n = positions.length / 3;
     point(u, v, h, 0.86, 0.48, 0.04);
     point(u - 0.012, v, 0, 0.08, 0.17, 0.032);
     point(u + 0.012, v, 0, 0.08, 0.17, 0.032);
     indices.push(n, n + 1, n + 2);
     for (let k = 0; k < 10; k++) {
      const a = k * 0.62832,
       d = k % 2 ? 0.013 : 0.047;
      point(u + d * Math.cos(a), v + d * Math.sin(a), h + d * 0.38, 0.94, 0.89, 0.71);
      indices.push(n, n + 3 + ((k + 1) % 10), n + 3 + k);
     }
    }
   }
   if (c === 1) {
    // Skip edge slabs where the interpolated lawn reaches the stone.
    if (field[2 * id] > 255 * 0.43) continue;
    for (let j = 0; j < 4; j++) {
     const u = x + 0.25 + (j % 2) * 0.5,
      v = z + 0.25 + Math.floor(j / 2) * 0.5,
      n = positions.length / 3;
     const tint = (edge ? 0.82 : 0.92) + 0.18 * rand(),
      h = 0.019 + 0.008 * rand();
     const bevel = 0.234 + 0.009 * rand();
     for (const d of [0.249, bevel])
      for (const k of [0, 1, 2, 3]) {
       const t = tint * (d === 0.249 ? 0.68 : 1);
       point(
        u + (k < 2 ? -d : d),
        v + (k === 0 || k === 3 ? -d : d),
        d === 0.249 ? -0.004 : h,
        0.325 * t,
        0.294 * t,
        0.242 * t
       );
      }
     indices.push(n + 4, n + 5, n + 6, n + 4, n + 6, n + 7);
     for (let k = 0; k < 4; k++) {
      const a = n + k,
       b = n + ((k + 1) % 4);
      indices.push(a, b, b + 4, a, b + 4, a + 4);
     }
    }
   } else
    for (let j = 0; j < (phone ? 6 : 14); j++) {
     const u = x + 0.1 + 0.8 * rand(),
      v = z + 0.1 + 0.8 * rand(),
      t = 0.6 + rand() * 0.6;
     const grass = c === 2,
      h = grass ? 0.05 + 0.095 * rand() : 0.014 + 0.018 * rand();
     const r = (grass ? 0.14 : 0.39) * t,
      g = (grass ? 0.245 : 0.33) * t,
      b = (grass ? 0.042 : 0.24) * t;
     const n = positions.length / 3;
     // Pale seed heads along uncut margins and low, uneven gravel crowns.
     const seedHead = grass && edge && j % 4 === 0;
     const sx = grass ? 0.013 : edge && !j ? 0.102 : 0.025 + 0.047 * rand(),
      sz = grass ? 0.012 : 0.022 + 0.029 * rand();
     const angle = rand() * Math.PI;
     point(
      u + sx * (rand() - 0.5),
      v + sz * (rand() - 0.5),
      seedHead ? h * 1.33 : h,
      seedHead ? 0.53 : r,
      seedHead ? 0.44 : g,
      seedHead ? 0.16 : b
     );
     for (let k = 0; k < 4; k++) {
      const a = (k * Math.PI) / 2 + angle;
      point(u + sx * Math.cos(a), v + sz * Math.sin(a), -0.008, r * 0.52, g * 0.52, b * 0.52);
      indices.push(n, n + 1 + ((k + 1) % 4), n + k + 1);
     }
    }
  }
 const geometry = new T.BufferGeometry();
 geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
 geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
 geometry.setIndex(indices);
 geometry.computeVertexNormals();
 mesh.geometry.dispose();
 mesh.geometry = geometry;
}

// © OpenStreetMap contributors, ODbL. LV95 offsets in metres. Headings inferred.
const sites = {
 fountain: [
  [212.9, -166.9],
  [-46.1, 43.1],
  [89.4, -289.7],
  [181.4, 0.2]
 ],
 drinking_water: [
  [693.7, -392.1],
  [682.8, -179.7],
  [769.9, -299.9],
  [201.7, 90.7],
  [680.2, -75.6],
  [38.7, -386.4],
  [222.7, -131.7]
 ],
 bench: [
  [703.0, -9.0, 21],
  [704.8, -18.7, 21],
  [236.1, -80.5, 0],
  [282.9, -30.7, 34],
  [286.9, -32.7, 34],
  [289.0, -34.8, 34],
  [295.7, -39.1, 34],
  [299.3, -41.2, 34],
  [301.8, -43.2, 34],
  [305.6, -45.5, 34],
  [308.1, -47.3, 34],
  [312.0, -49.3, 34],
  [320.9, -55.6, 34],
  [331.4, -62.2, 34],
  [333.8, -63.7, 34],
  [337.1, -65.9, 34],
  [339.7, -67.9, 34],
  [351.0, -75.1, 34],
  [354.0, -77.1, 34],
  [357.6, -79.4, 34],
  [360.6, -81.4, 34],
  [363.6, -83.4, 34],
  [366.5, -85.3, 34],
  [370.0, -87.6, 34],
  [373.1, -89.6, 34],
  [376.3, -91.7, 34],
  [379.5, -93.8, 34],
  [382.9, -96.1, 34],
  [385.8, -97.9, 34],
  [389.5, -100.4, 34],
  [392.1, -102.1, 34],
  [395.4, -104.3, 34],
  [398.2, -106.1, 34],
  [401.9, -108.5, 34],
  [404.7, -110.4, 34],
  [407.8, -112.4, 34],
  [418.3, -119.3, 34],
  [646.2, 25.7, 21],
  [650.3, 24.7, 21],
  [654.0, 23.3, 21],
  [654.5, 9.2, 58],
  [651.1, 12.0, 21],
  [670.9, 16.1, 21],
  [674.9, 14.5, 21],
  [678.4, 12.7, 21],
  [657.3, 6.7, 21],
  [836.8, -220.8, 0],
  [154.6, -378.4, 34],
  [161.3, -382.6, 34],
  [159.4, -376.6, 34],
  [-59.1, 123.9, 90],
  [-60.0, 123.8, -90],
  [637.0, -83.4, 0],
  [627.6, -88.3, 0],
  [212.0, 93.9, 34],
  [222.5, 87.1, 34],
  [242.4, 73.3, 34],
  [250.5, 68.4, 34],
  [52.0, -380.5, -112],
  [47.8, -383.0, -112],
  [376.2, -349.7, 0]
 ],
 bicycle_parking: [
  [-21.9, 33.9, 10, 34],
  [163.5, 18.4, 10, 45],
  [167.4, 71.6, 10, 124],
  [89.5, -275.5, 3, 90],
  [783.0, -290.7, 8, 29],
  [775.2, -302.1, 8, 29],
  [-76.7, 99.8, 6, 34]
 ],
 waste_basket: [
  [191.1, 108.4],
  [438.6, -118.5],
  [44.9, -385.5],
  [778.4, -125.0],
  [815.9, -115.6]
 ],
 street_lamp: [
  [204.7, 102.0],
  [610.0, -103.7],
  [611.0, -125.6],
  [849.2, -148.7]
 ],
 bollard: [
  [446.2, -115.6],
  [467.8, -118.3],
  [463.8, -116.1],
  [462.2, -116.1],
  [460.7, -116.4],
  [453.2, -125.9],
  [452.6, -127.3],
  [451.7, -128.9],
  [451.4, -130.3],
  [450.9, -131.9],
  [78.3, -275.3],
  [79.2, -276.8]
 ]
};
// Batch nearby fittings by block and share materials between blocks.
export function fittings(g: Geography, ground: CameraGround, group: T.Group) {
 const blocks = new Map<number, Kit>(),
  pool: PlaceFinishes = new Map();
 const furniture = (g.furniture ??= []);
 function block(x: number, z: number) {
  const id = Math.floor(x / 64) + 128 * Math.floor(z / 64);
  let kit = blocks.get(id);
  if (!kit) blocks.set(id, (kit = new Kit(g)));
  return kit;
 }
 // A mapped bench gives way to a seat that a place has already drawn there,
 // never to another mapped bench: two stand back to back at (−60, 124).
 const seated = furniture.filter(([, , , , seat]) => seat);
 for (const [kind, points] of Object.entries(sites))
  for (const [x, z, d, yaw] of points) {
   const k = block(x, z),
    y = ground.height(x, z) + 0.03;
   if (kind === 'bench') {
    if (seated.some(([a, b, u, v]) => Math.hypot((a + u) / 2 - x, (b + v) / 2 - z) < 2.5)) continue;
    k.bench(x, y, z, (d * Math.PI) / 180);
    furniture.push(k.seats.at(-1)!);
    continue;
   }
   if (kind === 'street_lamp') {
    k.lamp(x, y, z);
    furniture.push([x, z]);
    continue;
   }
   const r = kind === 'fountain' ? 1.22 : kind === 'drinking_water' ? 0.39 : 0;
   const span = kind === 'bicycle_parking' ? (Math.ceil(d / 2) - 1) * 0.37 : 0;
   const a = yaw ? (yaw * Math.PI) / 180 : 0.59,
    dx = span * Math.cos(a),
    dz = -span * Math.sin(a);
   furniture.push([x - dx, z - dz, x + dx, z + dz, 0, span ? 1.41 : r + 0.81]);
   k.at([x, y, z], a, () => {
    if (span) {
     // A parked bicycle, beside the hoop and inside the reserved footprint.
     const u = 0.14 - span;
     const rim = new T.TorusGeometry(0.31, 0.024, 5, 24).rotateY(Math.PI / 2);
     for (const w of [-0.52, 0.52]) {
      k.add(rim, [u, 0.335, w], 0x27292c);
      for (let j = 0; j < 6; j++) {
       const a = (j * Math.PI) / 6,
        h = 0.3 * Math.cos(a),
        v = 0.3 * Math.sin(a);
       k.bar([u, 0.335 - h, w - v], [u, 0.335 + h, w + v], 0.004, 0xbabcc1, 4);
      }
     }
     for (const [h, z, b, v] of [
      [0.33, -0.52, 0.29, 0],
      [0.33, -0.52, 0.76, -0.16],
      [0.29, 0, 0.87, -0.2],
      [0.76, -0.16, 0.77, 0.39],
      [0.29, 0, 0.77, 0.39],
      [0.33, 0.52, 0.94, 0.35]
     ])
      k.bar([u, h, z], [u, b, v], 0.023, x > 0 ? 0xa63927 : 0x2e6971);
     k.box([u, 0.89, -0.2], [0.155, 0.057, 0.23], iron);
     k.bar([u - 0.22, 0.95, 0.35], [u + 0.22, 0.95, 0.35], 0.022, iron);
     for (let i = -span; i <= span + 0.01; i += 0.74) {
      for (const s of [-0.35, 0.35]) {
       k.post([i, 0.37, s], 0.027, 0.027, 0.81, iron, 7);
       k.post([i, 0.032, s], 0.079, 0.079, 0.048, 0x797a74, 8);
      }
      k.bar([i, 0.77, -0.35], [i, 0.77, 0.35], 0.03, iron);
     }
    } else if (r) {
     const h = r > 1 ? 0.57 : 0.88;
     k.post([0, h * 0.44, 0], r * 0.76, r * 0.72, h * 0.99, 0xb5aa91, 16);
     k.post([0, h - 0.1, 0], r * 0.87, r, 0.16, 0xd1c3a7, 24);
     k.post([0, h - 0.012, 0], r * 0.88, r * 0.88, 0.026, 0x659d9e, 24);
     k.post([0, h * 0.6, -r * 0.68], 0.105, 0.085, h * 1.2 + 0.44, 0x465552);
     k.bar([0, h + 0.28, -r * 0.68], [0, h + 0.28, 0], 0.036, 0xb69354);
     k.post([0, h + 0.24, 0], 0.042, 0.042, 0.1, 0xb69354);
    } else if (kind === 'waste_basket') {
     k.post([0, 0.44, 0], 0.24, 0.26, 0.94, iron, 16);
     for (let i = 0; i < 14; i++) {
      const a = (i * Math.PI) / 7;
      k.post([Math.cos(a) * 0.255, 0.44, Math.sin(a) * 0.255], 0.042, 0.042, 0.72, 0x946c49, 6);
     }
     k.post([0, 0.91, 0], 0.31, 0.3, 0.064, iron);
     k.post([0, 0.95, 0], 0.21, 0.21, 0.02, 0x151a1b);
    } else {
     k.post([0, 0.4, 0], 0.093, 0.072, 0.91, iron);
     k.post([0, 0.72, 0], 0.081, 0.081, 0.086, 0xe6e2cb);
    }
   });
  }
 // Approximate summer planting. Keep the middle of the lawns open.
 // A border has one mound every 0.56 m, with twelve leaf tufts and twelve
 // blossoms on it. Each block draws them as instances of four small shapes
 // rather than as copies: the mound, and the leaves, the petals and the pale
 // blossoms with the pollen of one mound. Those three are modelled once, as
 // the fifth mound of a border at its mean height, then turned and lifted.
 const leaf = new T.IcosahedronGeometry(1),
  mound = new T.IcosahedronGeometry(1, 1);
 const blossoms = [petalCorolla(0), petalCorolla(1), petalCorolla(2)];
 const pollen = new T.SphereGeometry(1, 6, 3).scale(1, 0.6, 1);
 const model = 4,
  rest = 0.24,
  // Midway between the centre and the rim of the mound: each blossom then
  // stands within 11 mm of its height on a taller or a lower mound.
  lift = 0.936;
 const units = [new Batch(), new Batch(), new Batch(), new Batch()];
 const piece = (x: number, y: number, z: number, w: number, h = w, d = w) =>
  new T.Matrix4().makeScale(w, h, d).setPosition(x, y, z);
 units[0].add(mound, new T.Matrix4(), 0xffffff);
 for (let j = 0; j < 12; j++) {
  const angle = j * 2.4 + model,
   r = 0.122 * Math.sqrt(j),
   px = r * Math.cos(angle),
   pz = r * Math.sin(angle),
   top = rest * (1.1 - 2 * r * r);
  units[1].add(leaf, piece(px, top - 0.055, pz, 0.132, 0.094, 0.128), j % 2 ? 0x41692c : 0x608536);
  const size = 0.068 + 0.018 * Math.sin(angle) ** 2,
   pale = (j + model) % 7 === 0;
  // White petals take the colour of their border from the instance.
  units[pale ? 3 : 2].add(blossoms[(model + j) % 3], piece(px, top + 0.06, pz, size), pale ? 0xffefbd : 0xffffff);
  units[3].add(pollen, piece(px, top + 0.073, pz, size * 0.22), 0xe2af45);
 }
 const shapes = units.map(unit => unit.build()!);
 type Planting = [T.Matrix4, number][];
 const beds = new Map<Kit, Planting[]>();
 function border(x: number, z: number, u: number, v: number, petals: number, loop = false) {
  const n = Math.ceil(Math.hypot(u - x, v - z) / 0.56);
  if (!loop) furniture.push([x, z, u, v, 0, 1]);
  for (let i = 0; i < n + (loop ? 0 : 1); i++) {
   const a = x + ((u - x) * i) / n,
    b = z + ((v - z) * i) / n,
    y = ground.height(a, b),
    k = block(a, b);
   let bed = beds.get(k);
   if (!bed) beds.set(k, (bed = [[], [], [], []]));
   const h = petals ? 0.24 + 0.065 * Math.sin(3 * a + b) : 0.78;
   bed[0].push([piece(a, y + h * 0.39, b, 0.52, h * 0.74, 0.51), i % 3 ? 0x476728 : 0x587937]);
   if (!petals) continue;
   const tuft = new T.Matrix4().makeRotationY(model - i).setPosition(a, y + (h - rest) * lift, b);
   bed[1].push([tuft, 0xffffff]);
   bed[2].push([tuft, petals]);
   bed[3].push([tuft, 0xffffff]);
  }
 }
 const rose = 0xe35b77,
  gold = 0xffac28,
  violet = 0x9266bb;
 // Western gardens, Pury, Mont-Blanc, Ostervald and the university.
 for (const [x, z, u, v, c] of [
  [-250, 4, -246, 5, violet],
  [-219, 4, -216, 5, gold],
  [-183, 7, -170, 9, rose],
  [-155, 15, -152, 16, gold],
  [-121, 30, -110, 36, violet],
  [-98, 35, -94, 37, rose],
  [-79, 39, -84, 51, 0],
  [-30, 68, -29, 70, gold],
  [-23, 76, -20, 78, rose],
  [9, 81, 10, 80, violet],
  [-52, 127, -49, 128, rose],
  [-39, 131, -36, 132, gold],
  [-11, 150, -10, 154, rose],
  [122, 160, 125, 158, violet],
  [137, 147, 141, 144, rose],
  [188, 117, 191, 115, gold],
  [281, 58, 285, 56, violet],
  [294, 50, 297, 48, rose],
  [596, -157, 607, -164, violet],
  [629, -179, 640, -186, rose],
  [650, -193, 658, -198, violet],
  [717, -233, 723, -237, rose],
  [733, -244, 739, -248, violet],
  [448, -164, 451, -160, rose],
  [455, -152, 458, -154, gold],
  [640, -73, 644, -75, violet],
  [658, 13, 662, 11, gold],
  [675, 7, 678, 6, rose],
  [767, -152, 771, -154, violet],
  [838, -180, 842, -182, gold],
  [788, -138, 791, -140, rose],
  [855, -324, 859, -326, gold],
  [839, -312, 843, -314, violet],
  [860, -304, 864, -306, rose]
 ])
  border(x, z, u, v, c);
 // Collège Latin. OSM basin corners define the axes and outer dimensions.
 const basin = new Kit(g);
 const point = (x: number, z: number) => [226 + 0.817 * x + 0.577 * z, 68.9 - 0.577 * x + 0.817 * z] as const;
 const centre = -5.7,
  [cx, cz] = point(0, centre);
 for (const z of [-3, 0, 3]) furniture.push([...point(-7, z + centre), ...point(7, z + centre), 0, 2.05]);
 for (const side of [-1, 1])
  for (const offset of [-3, 3]) {
   const [x, z] = point(side * 12, offset + centre);
   basin.bench(x, ground.height(x, z) + 0.03, z, 0.615 - (side * Math.PI) / 2);
   furniture.push(basin.seats.at(-1)!);
  }
 basin.at([cx, ground.height(cx, cz), cz], 0.615, () => {
  function tier(w: number, y: number, h: number, c: number) {
   const s = new T.Shape(),
    d = w - 4;
   s.moveTo(-6, -d);
   s.lineTo(6, -d);
   s.quadraticCurveTo(w, -d, w, -2);
   s.lineTo(w, 2);
   s.quadraticCurveTo(w, d, 6, d);
   s.lineTo(-6, d);
   s.quadraticCurveTo(-w, d, -w, 2);
   s.lineTo(-w, -2);
   s.quadraticCurveTo(-w, -d, -6, -d);
   basin.add(
    new T.ExtrudeGeometry(s, {depth: h, bevelEnabled: false, curveSegments: 6}).rotateX(-Math.PI / 2),
    [0, y, 0],
    c
   );
  }
  tier(8.32, -0.42, 0.59, 0xb8afa0);
  tier(8.08, 0.16, 0.26, 0x938779);
  tier(8.18, 0.41, 0.16, 0xe1d3b9);
  tier(7.77, 0.57, 0.012, 0x527476);
  // Three contiguous water panels share the clock and follow the curved rim.
  for (const x of [-4, 0, 4]) {
   const s = new T.Shape(),
    d = 3.68;
   s.moveTo(-2, -d);
   s.lineTo(2, -d);
   if (x) {
    s.quadraticCurveTo(d, -d, d, -2);
    s.lineTo(d, 2);
    s.quadraticCurveTo(d, d, 2, d);
   } else s.lineTo(2, d);
   s.lineTo(-2, d);
   s.closePath();
   const water = fountainWater({
    origin: [0, 0, 0],
    surface: s,
    radius: 5.4,
    sides: 32,
    count: 8,
    yaw: 0,
    start: 0.04,
    reach: 1.35,
    height: 0.12,
    lift: x ? 1.1 : 1.95,
    thickness: 0.061
   });
   basin.attach(water, [x, 0.596, 0], x < 0 ? Math.PI : 0);
  }
 });
 const fountain = basin.build('Collège Latin fountain', lampsOn, pool);
 group.add(fountain);
 // Paired parterres frame a clear central aisle.
 for (const side of [-1, 1])
  for (const [x, z, w, d] of [
   [6.4, 9.5, 2.85, 1.32],
   [24, -2, 2, 6]
  ]) {
   const dx = Math.max(0, w - d),
    dz = Math.max(0, d - w);
   furniture.push([...point(side * x - dx, z - dz), ...point(side * x + dx, z + dz), 0, Math.min(w, d) + 1.1]);
   for (const [r, c] of [
    [1, 0xb63959],
    [0.67, 0xffe6ac],
    [0.32, violet]
   ]) {
    const p = (i: number) =>
     point(side * (x + w * r * Math.cos((i * Math.PI) / 8)), z + d * r * Math.sin((i * Math.PI) / 8));
    for (let i = 0; i < 16; i++) border(...p(i), ...p(i + 1), c, true);
   }
  }
 // Each shrub is centred in a four-metre square of lawn.
 for (const [x, z] of [
  [190, 80],
  [196, 88],
  [202, 94],
  [202, 85],
  [212, 87],
  [218, 95],
  [232, 84],
  [241, 80],
  [248, 62],
  [256, 57],
  [250, 47],
  [261, 66]
 ]) {
  furniture.push([x, z, x, z, 0, 1.08]);
  for (let j = 0; j < 5; j++) {
   const a = j * 2.4 + x,
    r = 0.23 + 0.07 * Math.sin(z + j),
    u = x + 0.19 * Math.cos(a),
    v = z + 0.19 * Math.sin(a);
   block(x, z).add(mound, [u, ground.height(u, v) + r * 0.51, v], j % 2 ? 0x416429 : 0x62883c, 'solid', [r, r, r]);
  }
 }
 // Round lawn on Quai Ostervald.
 for (let i = 0; i < 12; i++) {
  const a = (i * Math.PI) / 6,
   b = a + Math.PI / 6;
  border(
   194 + 1.65 * Math.cos(a),
   112 + 1.65 * Math.sin(a),
   194 + 1.65 * Math.cos(b),
   112 + 1.65 * Math.sin(b),
   i % 3 ? rose : gold
  );
 }
 // Jeunes-Rives flowerbed (OSM 980824363), following the curve of the path.
 const arc = [
  [696, -118.2],
  [703, -117.1],
  [710.5, -114.6],
  [716.7, -111.6],
  [722, -107.8],
  [727, -104.1],
  [732, -100.2],
  [734.1, -97.7]
 ];
 for (let i = 1; i < arc.length; i++) {
  const [a, b] = arc[i - 1],
   [x, z] = arc[i];
  border(a, b, x, z, i % 2 ? rose : gold);
 }
 // The finish of the benches and posts, shared by every block.
 const solid = pool.get('solid')!,
  tint = new T.Color();
 function instances(name: string, shape: T.BufferGeometry, planting: Planting) {
  const mesh = new T.InstancedMesh(shape, solid, planting.length);
  for (const [i, [matrix, color]] of planting.entries()) {
   mesh.setMatrixAt(i, matrix);
   mesh.setColorAt(i, tint.setHex(color));
  }
  mesh.name = name;
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
 }
 const rows = Array.from(blocks.values(), k => {
  const body = k.build('Court fittings', lampsOn, pool);
  const bed = beds.get(k);
  if (bed) {
   body.add(instances('Court border mounds', shapes[0], bed[0]));
   if (bed[1].length) {
    // The mounds and leaves stay and take the snow; the blossoms go, as in
    // the gardens.
    const flowers = new T.Group();
    flowers.name = 'Court border flowers';
    flowers.add(
     instances('Court border petals', shapes[2], bed[2]),
     instances('Court border pollen', shapes[3], bed[3])
    );
    body.add(instances('Court border leaves', shapes[1], bed[1]), winterBare(flowers));
   }
  }
  group.add(body);
  return {body, box: new T.Box3().setFromObject(body)};
 });
 return (eye: T.Vector3) => {
  fountain.visible = Math.hypot(eye.x - cx, eye.y - 5, eye.z - cz) < 500;
  for (const {body, box} of rows) body.visible = box.distanceToPoint(eye) < (phone ? 58 : 110);
 };
}

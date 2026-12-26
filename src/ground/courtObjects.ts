import * as T from 'three';
import type {CameraGround} from './cameraGround';
import type {Geography} from '../data/geography';
import {Kit, iron, type PlaceFinishes} from '../places/shared/kit';
import {lampsOn} from '../rendering/hillLight';
import {phone} from '../app/phone';
import {chateauEvoleOpen, evoleBank} from '../roads/chateauEvolePass';
import {puryOpen} from '../roads/puryPass';
import {tertreOpen} from '../roads/tertrePass';
import {universityOpen} from '../roads/universityPass';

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
   if (!c || puryOpen(x+.5,z+.5) || universityOpen(x+.5,z+.5,.75) || tertreOpen(x+.5,z+.5) || chateauEvoleOpen(x+.5,z+.5) || evoleBank(x+.5,z+.5)) continue;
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
  [231.2, 78.8, 34],
  [836.8, -220.8, 0],
  [154.6, -378.4, 34],
  [161.3, -382.6, 34],
  [159.4, -376.6, 34],
  [-59.1, 123.9, 90],
  [-60.0, 123.8, -90],
  [637.0, -83.4, 0],
  [627.6, -88.3, 0],
  [207.0, 97.1, 34],
  [212.0, 93.9, 34],
  [214.4, 92.0, 34],
  [219.1, 89.0, 34],
  [222.5, 87.1, 34],
  [242.4, 73.3, 34],
  [246.6, 71.1, 34],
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
 for (const [kind, points] of Object.entries(sites))
  for (const [x, z, d, yaw] of points) {
   const id = Math.floor(x / 64) + 128 * Math.floor(z / 64);
   let kit = blocks.get(id);
   if (!kit) blocks.set(id, (kit = new Kit(g)));
   const k = kit,
    y = ground.height(x, z) + 0.03;
   if (kind === 'bench') {
    if (furniture.some(([a, b, u, v, seat]) => seat && Math.hypot((a + u) / 2 - x, (b + v) / 2 - z) < 2.5)) continue;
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
 const rows = Array.from(blocks.values(), k => {
  const body = k.build('Court fittings', lampsOn, pool);
  group.add(body);
  return {body, box: new T.Box3().setFromObject(body)};
 });
 return (eye: T.Vector3) => {
  for (const {body, box} of rows) body.visible = box.distanceToPoint(eye) < (phone ? 58 : 110);
 };
}

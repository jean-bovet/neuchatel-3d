import * as T from 'three';
import {Kit, cream, stone, iron, glass} from './shared/kit';
import type {Geography} from '../data/geography';
import {front} from './shared/craft';
import {strip, walk} from './shared/ground';
import {clockHands} from './poste';
import {eastReturn, hall, shop, westClock, westHands} from './gareHall';
import {cab, halfGauge, platforms, railTop} from './garePlatforms';
import {platformAxes, stationAngle as angle} from '../roads/rail';
import {bed, stationWays} from '../roads/stationPass';
import {sablonsJamb} from '../roads/sablonsPass';
import type {XY} from './shared/kit';

const slate = 0x495157,
 metal = 0x817e74,
 white = 0xeee9db;
const stationYaw = Math.atan2(22.5, 44.9);
// In the south wall frame, +x runs east and +z points toward the lake.
const entrance = 37.5,
 returnDepth = 13.9,
 clockOffset = 6.82;
function forecourt(x: number, z: number): XY {
 const c = Math.cos(stationYaw),
  s = Math.sin(stationYaw);
 return [561.25 + c * x + s * z, -668.15 - s * x + c * z];
}
function hallPoint(x: number, y: number, z: number) {
 const [u, v] = forecourt(entrance + x, z - returnDepth);
 return new T.Vector3(u, y, v);
}
export function stationClock() {
 const clock = clockHands();
 clock.dial.name = 'Gare · clock hands';
 clock.dial.rotation.y = stationYaw;
 clock.dial.scale.setScalar(0.45);
 clock.dial.position.copy(hallPoint(clockOffset, 54.08, 4.42));
 const west = westHands(),
  dial = new T.Group();
 dial.add(clock.dial, west.dial);
 return {
  dial,
  setTime(hour: number) {
   clock.setTime(hour);
   west.setTime(hour);
  }
 };
}
function windowBay(k: Kit, x: number, y: number, w: number, h: number) {
 k.box([x, y, 0.296], [w + 0.25, h + 0.19, 0.21], stone);
 k.box([x, y, 0.429], [w, h, 0.11], 0x384d5b, k.random() < 0.44 ? 'pane' : 'solid');
 for (const dx of [-w / 2, 0, w / 2]) k.box([x + dx, y, 0.51], [0.064, h, 0.072], white);
 for (const dy of [-h / 2, h * 0.16, h / 2]) k.box([x, y + dy, 0.51], [w, 0.062, 0.081], cream);
 k.box([x, y - h / 2 - 0.126, 0.46], [w + 0.42, 0.155, 0.346], cream);
}
export function gare(k: Kit) {
 westClock(k);
 for (const [a, b, c, d, n, side] of [
  [583.7, -679.4, 538.8, -656.9, 13, 'south'],
  [538.59, -656.75, 524.05, -686.09, 9, 'west'],
  [569.1, -708.5, 583.7, -679.4, 9, 'east'],
  [524.3, -686.2, 568.8, -708.4, 13, 'north']
 ] as const) {
  front(k, [a, b], [c, d], L => {
   const m = L / 2;
   k.box([m, 56, 0.032], [L, 11.77, 0.235], 0xc3a579);
   for (let j = 0; j < 23; j++) {
    const h = 50.56 + j * 0.493;
    k.box([m, h, 0.153], [L, 0.021, 0.034], 0x9e8566);
    for (let x = j % 2 ? 0.8 : 1.61; x < L; x += 1.68) k.box([x, h + 0.245, 0.16], [0.022, 0.489, 0.027], 0xb49974);
   }
   for (const y of [50.84, 58.96, 61.71]) k.box([m, y, 0.237], [L, 0.258, 0.76], y < 51 ? 0xd3cfc5 : stone);
   for (let j = 0; j < n; j++) {
    const x = ((j + 0.5) * L) / n;
    windowBay(k, x, 57.07, 1.55, 1.93);
    windowBay(k, x, 60.27, 1.47, 1.65);
    if (side === 'east' || side === 'south') {
     for (const y of [57.07, 60.27]) {
      const h = [0.18, 0.28, 1.29, 0.13, 0.68, 0.21, 0.14][(j + (y > 59 ? 3 : 0)) % 7];
      k.box([x, y + (y > 59 ? 0.83 : 0.96) - h / 2, 0.58], [y > 59 ? 1.47 : 1.55, h, 0.073], 0xe2d6b8);
     }
     if (j > 0 && j < n - 1) {
      // Low triangular roof lights set into the surveyed slope.
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute([-0.56, 0, 0, 0.56, 0, 0, 0, 0.48, 0], 3));
      g.computeVertexNormals();
      k.add(g, [x, 62.32, -0.13], 0x37474e);
      for (const s of [-1, 1]) k.bar([x + s * 0.56, 62.32, -0.13], [x, 62.8, -0.13], 0.043, metal);
     }
    }
    if (side === 'south') shop(k, x, j);
    else if (side !== 'east') windowBay(k, x, 52.96, 2.03, 3.46);
   }
   if (side === 'east') eastReturn(k);
   if (side !== 'south') return;
   k.at([m + entrance, 0, -returnDepth], 0, () => eastHall(k));
  });
 }
 street(k);
}

function eastHall(k: Kit) {
 const m = 0;
 // Cover the generic windows of the low wing with a continuous shopfront.
 k.box([6.74, 52.44, 0.26], [37.8, 4.75, 0.46], stone);
 for (let j = 0; j < 3; j++) shop(k, 14.2 + j * 3.86, j);
 hall(k, m);
 k.box([m, 54.93, 2.18], [24.3, 0.31, 4.6], cream);
 k.box([m, 54.93, 4.52], [24.51, 0.316, 0.137], 0x846b4f);
 k.box([m, 55.13, 4.54], [24.54, 0.082, 0.176], 0xc8b192);
 for (const x of [-7.4, -6.1, -4.6, 6.1, 7.55]) k.box([x, 55.45, 4.43], [0.054, 0.66, 0.06], iron);
 const cx = m + clockOffset;
 k.box([cx, 54.69, 4.46], [0.14, 0.4, 0.2], iron);
 k.add(new T.CylinderGeometry(0.655, 0.655, 0.26, 36).rotateX(Math.PI / 2), [cx, 54.08, 4.53], iron);
 k.add(new T.CircleGeometry(0.598, 40), [cx, 54.08, 4.671], white, 'pane');
 for (let i = 0; i < 60; i++) {
  const a = (i * Math.PI) / 30,
   r = i % 5 ? 0.51 : 0.4;
  k.bar(
   [cx + r * Math.cos(a), 54.08 + r * Math.sin(a), 4.694],
   [cx + 0.56 * Math.cos(a), 54.08 + 0.56 * Math.sin(a), 4.694],
   i % 5 ? 0.009 : 0.027,
   0x17191a,
   5
  );
 }
 for (const s of [-1, 1]) {
  const x = m + s * 7.96;
  k.box([x, 52.22, 0.94], [2.19, 1.48, 0.2], 0x203954);
  for (const dx of [-0.5, 0.5]) {
   k.box([x + dx, 52.16, 1.06], [0.92, 1.14, 0.05], 0xf3e8c6);
   for (let i = 0; i < 8; i++)
    k.box([x + dx, 52.6 - i * 0.116, 1.093], [0.8, i === 0 ? 0.075 : 0.031, 0.019], i === 0 ? 0xb6382f : metal);
  }
 }
}

function street(k: Kit) {
 walk(k, [forecourt(-48, 0), forecourt(61, 0)], 17, 0xb3a998, 0.23);
 walk(k, [forecourt(-48, 14), forecourt(61, 14)], 8, 0xb3ab9a, 0.224);
 // Follow the bend of Place de la Gare (OSM 1166198765).
 const lane = (d: number): XY[] => [
  forecourt(-49, 8 + d),
  forecourt(-24, 10 + d),
  forecourt(-9, 10 + d),
  forecourt(54, 11 + d),
  forecourt(61, 13 + d)
 ];
 walk(k, lane(0), 7.2, 0x606365, 0.28, 'asphalt');
 for (const d of [-3.5, 3.5]) walk(k, lane(d), 0.14, cream, 0.32);
 // No painted crossing here: the orthophoto shows parking bays only.
 // Pollarded crowns run along the kerb, leaving the shop doors visible.
 const crown = new T.IcosahedronGeometry(1, 1),
  tuft = new T.IcosahedronGeometry(1);
 crown.computeVertexNormals();
 for (let i = -5; i <= 5; i++) {
  const [x, z] = forecourt(4.84 * i, 4.95),
   y = k.height(x, z) + 0.21;
  k.at([x, y, z], stationYaw, () => {
   k.post([0, 1.74, 0], 0.15, 0.096, 3.52, 0x625447, 8);
   for (const s of [-1, 1]) {
    k.bar([0, 2.44, 0], [s * 0.78, 3.38, 0], 0.073, 0x625447, 6);
    k.add(crown, [s * 0.76, 3.96 + k.random() * 0.28, 0], s < 0 ? 0x536931 : 0x61763b, 'leaves', [1.42, 1.25, 1.34]);
    for (let j = 0; j < 7; j++) {
     const a = (j * Math.PI * 2) / 7 + i;
     k.add(
      tuft,
      [s * 0.76 + 0.96 * Math.cos(a), 3.87 + k.random() * 0.91, 0.91 * Math.sin(a)],
      j % 2 ? 0x526831 : 0x60783c,
      'leaves',
      [0.66, 0.63, 0.64]
     );
    }
   }
  });
 }
 for (const u of [-30, -13, 13, 47]) {
  const [x, z] = forecourt(u, 5.72);
  k.lamp(x, k.height(x, z) + 0.22, z, 4.23);
 }
}

// Use actual text on a single sign, with a locally rendered system font.
export function stationSign() {
 const canvas = document.createElement('canvas');
 canvas.width = 1440;
 canvas.height = 62;
 const ctx = canvas.getContext('2d')!;
 ctx.scale(canvas.width / 2048, canvas.height / 88);
 ctx.font = 'bold 61px system-ui';
 ctx.textAlign = 'left';
 ctx.fillStyle = '#fff';
 ctx.strokeStyle = '#293336';
 ctx.lineWidth = 7;
 ctx.lineJoin = 'round';
 for (const [label, x] of [
  ['SBB CFF FFS', 159],
  ['Neuchâtel', 1750]
 ] as const) {
  ctx.strokeText(label, x, 66);
  ctx.fillText(label, x, 66);
 }
 ctx.translate(-172, 0);
 ctx.fillStyle = '#d62c33';
 ctx.fillRect(207, 12, 112, 64);
 ctx.fillStyle = '#fff';
 ctx.fillRect(221, 39, 84, 10);
 ctx.fillRect(258, 21, 10, 46);
 for (const s of [-1, 1]) {
  ctx.beginPath();
  ctx.moveTo(263 + s * 48, 44);
  for (const [x, y] of [
   [22, 21],
   [11, 21],
   [36, 44],
   [11, 67],
   [22, 67]
  ])
   ctx.lineTo(263 + s * x, y);
  ctx.fill();
 }
 const texture = new T.CanvasTexture(canvas);
 texture.colorSpace = T.SRGBColorSpace;
 texture.anisotropy = 8;
 const sign = new T.Mesh(new T.PlaneGeometry(16, 0.74), new T.MeshBasicMaterial({map: texture, alphaTest: 0.5}));
 sign.name = 'Gare de Neuchâtel';
 sign.rotation.y = stationYaw;
 sign.position.copy(hallPoint(0.16, 55.54, 4.72));
 return sign;
}

// OSM 1455328104 and 1455328103. Crossfall is kept separate from the
// railway embankment, which is up to six metres above this ramp.
const pitch = Math.atan2(40.56, 109.82),
 cos = Math.cos(pitch),
 sin = Math.sin(pitch);
function ramp(u: number, d: number): XY {
 return [345.49 + u * cos + d * sin, -603 - u * sin + d * cos];
}
function level(u: number) {
 return 43.54 + u * 0.042;
}
export function stationGrade(g: Geography) {
 for (const id of [1455328104, 1455328103, 1169604179, 1178747456]) g.surfaceAreaIds?.add(id);
 for (const id of [1166198765, 1169604164, 1169604184, 1222102214, ...stationWays]) g.surfaceAreaIds?.add(id);
 const t = g.coreTerrain!;
 for (let i = 0; i < t.heights.length; i++) {
  const x = t.minX + ((i % t.columns) * t.width) / (t.columns - 1) - 540;
  const z = t.minZ + (Math.floor(i / t.columns) * t.depth) / (t.rows - 1) + 694;
  const along = x * Math.cos(angle) - z * Math.sin(angle),
   side = x * Math.sin(angle) + z * Math.cos(angle);
  const blend = Math.min(1, (112 - Math.abs(along)) / 9, (-side - 2) / 4, (53 + side) / 5);
  if (blend > 0) t.heights[i] = T.MathUtils.lerp(t.heights[i], 479.03, blend);
  const u = (x + 194.51) * cos - (z - 91) * sin,
   d = (x + 194.51) * sin + (z - 91) * cos;
  const weight = Math.min(1, (u + 4) / 10, (123 - u) / 9, (d + 15.5) / 3, (13 - d) / 3);
  if (weight > 0) t.heights[i] = T.MathUtils.lerp(t.heights[i], 429 + level(u), weight);
  // Faubourg de la Gare and both footways pass below the western fan.
  // Interpolate the approximate road plane from the two survey approaches.
  const north = -z + 81.03;
  if (north > -11 && north < 47) {
   const offset = Math.abs(x + 194.63 - 0.216 * north);
   const cut = Math.min(1, (16 - offset) / 4, (north + 11) / 7, (47 - north) / 10);
   if (cut > 0) t.heights[i] = T.MathUtils.lerp(t.heights[i], 429 + 43.83 + 0.023 * north, cut);
  }
 }
}

export function montee(k: Kit) {
 const lane = (d: number, a: number, b: number, w: number, color: number, h: number) => {
  walk(k, [ramp(a, d), ramp(b, d)], w, color, h, 'asphalt', 0.85);
 };
 // Start inside the east kerb and ease the apron onto the lower street.
 walk(k, [ramp(2.5, 0), ramp(8, 0), ramp(117, 0)], 8.2, 0x5d6163, 0.29, 'asphalt', 0.85, -Infinity, true);
 lane(-6.38, 7, 117, 4.65, 0xada697, 0.34);
 lane(-6.92, 22, 60, 2.72, 0xada697, 0.41);
 lane(5, 5, 117, 1.93, 0xbfb5a6, 0.34);
 lane(-4.66, 22, 60, 1.85, 0x696866, 0.36);
 lane(4.11, 7, 117, 0.19, 0xd7cbb9, 0.395);
 lane(-4.11, 7, 22, 0.19, 0xd7cbb9, 0.395);
 lane(-4.11, 60, 117, 0.19, 0xd7cbb9, 0.395);
 lane(-5.58, 22, 60, 0.19, 0xd7cbb9, 0.435);
 for (const u of [17, 88]) {
  for (let i = -4; i <= 4; i++) strip(k, ramp(u + i * 0.82, -4), ramp(u + i * 0.82, 4), 0.45, 0xe6b957, 0.42);
 }
 for (const u of [23, 35, 47]) {
  strip(k, ramp(u, -5.35), ramp(u + 6, -3.38), 0.13, 0xe3b452, 0.43);
  strip(k, ramp(u + 6, -3.38), ramp(u + 12, -5.35), 0.13, 0xe3b452, 0.43);
 }
 // Retain the rail bed. Stepped coping and open rails follow the top edge.
 // Start beyond the east footway at the southern mouth of the subway.
 for (let u = 15; u < 117; u += 2) {
  const [x, z] = ramp(u, -8.64),
   top = 50.52,
   base = level(u) - 0.36,
   jamb = sablonsJamb(u),
   bottom = jamb ? 49.52 : base,
   tint = u % 4 === 1 ? 0xa59d8e : 0xaca494;
  k.at([x, 0, z], pitch, () => {
   k.box([0, (top + bottom) / 2, 0], [2.01, top - bottom, 1.12], tint);
   if (jamb) k.box([jamb, (bottom + base) / 2, 0.51], [0.395, bottom - base, 0.1], tint);
   k.box([0, 49.82, -4.66], [2.02, 0.57, 8.26], 0x857d70);
   k.box([0, top, 0.01], [1.99, 0.28, 1.38], 0xc8bdae);
   k.box([0, top + 0.65, 0], [0.062, 1.12, 0.07], iron);
   for (const h of [0.54, 1.18]) k.box([0, top + h, 0], [2.01, 0.055, 0.068], iron);
   for (let y = top - 0.63; y > base; y -= 0.55)
    if (y > bottom || jamb) k.box([y > bottom ? 0 : jamb!, y, 0.57], [y > bottom ? 2 : 0.395, 0.028, 0.025], 0x837968);
  });
 }
 for (let u = 11; u < 116; u += 21) {
  const [x, z] = ramp(u, -6.96);
  k.lamp(x, k.height(x, z) + 0.33, z, 4.65);
 }
 for (const u of [37, 103]) {
  const [x, z] = ramp(u, -5.97);
  k.at([x, k.height(x, z) + 0.32, z], pitch, () => {
   k.post([0, 1.45, 0], 0.064, 0.058, 2.9, iron);
   k.box([0, 2.69, 0], [0.72, 0.72, 0.15], 0xc23a32);
   k.box([0, 2.69, 0.085], [0.56, 0.55, 0.04], white);
   k.box([0, 2.69, 0.114], [0.39, 0.22, 0.04], 0x263850);
   k.box([0, 1.43, 0.11], [0.45, 0.74, 0.09], white);
  });
 }
 for (let u = 18; u < 116; u += 1.5) {
  const [x, z] = ramp(u, 6.13),
   y = k.height(x, z);
  k.at([x, y, z], pitch, () => {
   k.box([0, 0.38, 0], [1.51, 1.55, 0.47], 0xada18b);
   k.box([0, 1.18, 0], [1.52, 0.16, 0.6], cream);
   if (u >= 55) k.box([0, 1.46, 0.44], [1.54, 0.87, 0.69], 0x526635, 'leaves');
   else {
    k.box([0, 1.5, 0], [0.056, 0.6, 0.056], iron);
    k.bar([-0.758, 1.76, 0], [0.758, 1.824, 0], 0.041, iron);
   }
  });
 }
}
export function quais(k: Kit) {
 // Batch the verge, road and divider in the same station paving mesh.
 // The verge stops at the north wall of the station subway's open court.
 for (const [a, b, c, d, w] of [
  [461, -719, 468.47, -722.77, 8.11],
  [467.67, -724.38, 540.87, -760.68, 4.9],
  [541.45, -759.5, 612, -795, 8.11]
 ])
  walk(
   k,
   [
    [a, b],
    [c, d]
   ],
   w,
   0xa99e8c,
   0.295,
   'asphalt',
   1.5
  );
 walk(
  k,
  [
   [462, -725],
   [614, -801]
  ],
  8.08,
  0x777676,
  0.441,
  'asphalt',
  1.5
 );
 for (let j = 0; j < 22; j++)
  if (j !== 19 && j !== 20)
   walk(
    k,
    [
     [463 + j * 6.8, -725 - j * 3.4],
     [466 + j * 6.8, -726.5 - j * 3.4]
    ],
    0.178,
    cream,
    0.49,
    'asphalt',
    1.5
   );
 k.at([540, 0, -694], angle, () => {
  // The ballast leaves the stair and ramp wells of the subway open.
  for (const [a, b, c, d] of bed) k.box([(a + b) / 2, 49.86, (c + d) / 2], [b - a, 0.55, d - c], 0x68635e);
  // Rail pairs follow OSM track axes and extend over the straight platform section.
  for (const z of platformAxes) {
   k.box([0, 50.13, z], [210, 0.137, 3.51], 0x77736b);
   for (let i = -104; i < 105; i += 0.72) k.box([i, 50.24, z], [0.218, 0.12, 2.58], 0x574d41);
   for (const d of [-halfGauge, halfGauge]) {
    k.box([0, 50.32, z + d], [210, 0.04, 0.145], 0x665044);
    k.box([0, 50.36, z + d], [210, 0.1, 0.057], 0x795748);
    k.box([0, railTop - 0.024, z + d], [210, 0.048, 0.081], 0xc8c7c0);
   }
  }
  platforms(k);
  for (let u = -94; u < 103; u += 31.5) {
   for (const z of [-3.68, -49.7]) k.post([u, 54.12, z], 0.163, 0.134, 8.3, iron, 8);
   for (const h of [57.41, 58.09]) k.box([u, h, -26.69], [0.169, 0.133, 46.2], slate);
   for (let j = 0; j < 23; j++) k.bar([u, 57.41, -3.68 - j * 2], [u, 58.09, -5.68 - j * 2], 0.049, slate, 5);
  }
  for (const z of platformAxes) k.box([0, 56.84, z], [210, 0.031, 0.037], iron);
 });
}

// Static illustrative consist, removable with the Activity layer.
export function stationTrain(g: Geography, night: {value: number}) {
 const k = new Kit(g);
 k.at([540, railTop, -694], angle, () => {
  const z = -6.54;
  for (let i = 0; i < 5; i++) {
   const x = (i - 2) * 22.1 + 18;
   k.box([x, 0.81, z], [21.75, 0.53, 2.62], slate);
   k.box([x, 3.58, z], [5.2, 0.31, 1.88], 0x858886);
   if (i < 4) k.box([x + 11.05, 1.91, z], [0.48, 2.55, 2.47], iron);
   for (const side of [-1, 1]) {
    const centre = x + side * 8.35;
    k.box([centre, 0.51, z], [3.05, 0.32, 1.21], iron);
    for (const axle of [centre - 1.04, centre + 1.04]) {
     for (const d of [-halfGauge, halfGauge])
      k.add(new T.CylinderGeometry(0.44, 0.44, 0.14, 14).rotateX(Math.PI / 2), [axle, 0.44, z + d], iron);
    }
   }
   k.box([x, 1.95, z], [21.81, 2.6, 2.83], white);
   k.box([x, 2.12, z], [21.89, 1.12, 2.876], 0x223036);
   k.box([x, 3.34, z], [21.74, 0.24, 2.48], 0xb9b9b5);
   for (const s of [-1, 1]) {
    k.box([x, 1.33, z + s * 1.43], [21.7, 0.13, 0.041], 0xad3232);
    for (let j = -4; j <= 4; j++) k.box([x + j * 1.78, 2.12, z + s * 1.45], [1.57, 0.856, 0.057], glass, 'pane');
    for (const u of [-9.27, 9.27]) {
     k.box([x + u, 1.74, z + s * 1.45], [1.44, 2.56, 0.07], 0xc7342c);
     k.box([x + u, 2.14, z + s * 1.49], [1.12, 0.79, 0.048], glass);
     k.box([x + u, 1.72, z + s * 1.52], [0.048, 2.51, 0.045], iron);
     k.box([x + u, 0.47, z + s * 1.49], [1.49, 0.09, 0.16], metal);
    }
   }
   if (i === 0 || i === 4) cab(k, x, z, i === 0 ? -1 : 1);
  }
 });
 return k.build('Station train', night);
}

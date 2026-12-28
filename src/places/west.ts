import {roadCanvas} from '../app/phone';
import {type Geography} from '../data/geography';
import {type Kit, type XY, iron, cream} from './shared/kit';
import {mappedSheet} from '../roads/streets';
import {tivoliJoint, tivoliSection} from '../roads/westRoads';
import {front, sash} from './shared/craft';
import {perrierSheet} from '../roads/perrierPass';
import {perrierFittings} from './perrierFittings';

type Path = number[][];
function drawing(x: number, z: number, w: number, h: number, pixels: number) {
 const {canvas, ctx} = roadCanvas(w * pixels, h * pixels, pixels, -x * pixels, -z * pixels);
 ctx.lineJoin = 'round';
 ctx.lineCap = 'round';
 function line(path: Path, width: number, color: string, offset = 0) {
  ctx.beginPath();
  ctx.lineWidth = width;
  ctx.strokeStyle = color;
  for (const [i, [a, b]] of path.entries()) {
   const prev = path[Math.max(i - 1, 0)],
    next = path[Math.min(i + 1, path.length - 1)];
   const angle = Math.atan2(next[1] - prev[1], next[0] - prev[0]);
   ctx.lineTo(a - offset * Math.sin(angle), b + offset * Math.cos(angle));
  }
  ctx.stroke();
 }
 return {canvas, ctx, line};
}

// Cut a consistent cross section through the 4 m DEM at the Régional junction.
// Constrain the blend to the carriageway and leave the upper hillside intact.
function grade(g: Geography, route: Path, elevations: number[], radius: number) {
 const t = g.coreTerrain!;
 const xs = route.map(p => p[0]),
  zs = route.map(p => p[1]);
 const index = (v: number, origin: number) => Math.round((v - origin) / 4);
 for (let j = index(Math.min(...zs) - 12, t.minZ); j <= index(Math.max(...zs) + 12, t.minZ); j++) {
  for (let i = index(Math.min(...xs) - 12, t.minX); i <= index(Math.max(...xs) + 12, t.minX); i++) {
   const x = t.minX + i * 4,
    z = t.minZ + j * 4;
   let nearest = Infinity,
    level = 0;
   for (let n = 1; n < route.length; n++) {
    const [a, b] = route[n - 1],
     dx = route[n][0] - a,
     dz = route[n][1] - b;
    const s = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz)));
    const d = Math.hypot(x - a - dx * s, z - b - dz * s);
    if (d < nearest) {
     nearest = d;
     level = elevations[n - 1] * (1 - s) + elevations[n] * s;
    }
   }
   const f = Math.max(0, Math.min(1, (radius + 4 - nearest) / 4)),
    k = j * t.columns + i;
   t.heights[k] += (429 + level - t.heights[k]) * f;
  }
 }
}

const upper: XY[] = [
 [-556.1, 101.6],
 [-533.5, 80.2],
 [-526.8, 73.9],
 [-513.4, 61.8],
 [-499.6, 49.5],
 [-489.2, 39.7],
 [-470.3, 20.6],
 [-452.9, 8.3],
 [-436.6, 1.1],
 [-417.8, -3.9],
 [-399.6, -6.5],
 [-346.2, -7.8],
 [-333.1, -9.6],
 [-328.3, -10.3],
 [-317.7, -13.2]
];
const lower: XY[] = [
 [-499.6, 49.5],
 [-496.7, 52.7],
 [-459.4, 92.9],
 [-446.7, 106.6]
];
const closAxis: XY[] = [
 [-2267, 989],
 [-2237, 975.6],
 [-2206.5, 963.8],
 [-2131.5, 934.8],
 [-2127.2, 933],
 [-2069.6, 907.1],
 [-2049.2, 898.5],
 [-2029.1, 890.77],
 [-2006.05, 882.42],
 [-1977.98, 871.41],
 // The network draws the junction east of tivoliJoint. Over the last 6 m
 // the sheet widens to the section of the bridge.
 [-1974.62, 870.12]
];
export function westStreets(g: Geography) {
 grade(g, upper.slice(1, 10), [11.95, 11.67, 11.03, 10.56, 10.23, 9.59, 9.14, 8.8, 8.48], 5.1);
 grade(g, lower, [10.56, 10.49, 4.86, 4.29], 4.8);
 // The network draws the first 19 m of Clos, with the Tivoli junction.
 // The last two are the steps and the covered drive of perrierPass.
 for (const id of [43141412, 27654156, 962056970, 1541266537, 157638320, 413192329, 413192330])
  g.surfaceAreaIds?.add(id);
 const {canvas, line, ctx} = drawing(-570, -42, 268, 172, 6);
 // Workshop courtyard below the Régional apartments.
 ctx.fillStyle = '#a7a094';
 ctx.beginPath();
 for (const [x, z] of [
  [-525, 78],
  [-516, 70],
  [-501, 80],
  [-488, 68],
  [-474, 84],
  [-512, 110]
 ])
  ctx.lineTo(x, z);
 ctx.fill();
 line(
  [
   [-520, 83],
   [-501, 86],
   [-485, 76]
  ],
  3.8,
  '#c8bb9e'
 );
 line(
  [
   [-502, 82],
   [-494, 85],
   [-484, 77]
  ],
  5.7,
  '#66794a'
 );
 const paths = new Set([122061965, 235893012, 1122939758, 1122939761, 1122939764, 1236612554]);
 const stairs = new Map([
  [1122939757, 8],
  [1122939759, 5],
  [1122939760, 5]
 ]);
 for (const road of g.roads) {
  if (!road.id || (!paths.has(road.id) && !stairs.has(road.id))) continue;
  g.surfaceAreaIds?.add(road.id);
  line(road.points, 1.67, '#b8ac94');
  line(road.points, 1.34, '#77766c');
  const count = stairs.get(road.id);
  if (count) {
   const [[x, z], [a, b]] = road.points;
   const spacing = Math.hypot(a - x, b - z) / count;
   ctx.lineCap = 'butt';
   ctx.setLineDash([0.15, spacing - 0.15]);
   line(road.points, 1.42, '#e4d8bd');
   ctx.setLineDash([]);
   ctx.lineCap = 'round';
  }
 }
 for (const [road, width] of [
  [upper, 7.2],
  [lower, 5.52]
 ] as const) {
  line(road, width + 4.6, '#aaa294');
  line(road, width + 0.44, '#d8cdb9');
 }
 line(lower, 5.52, '#66676a');
 line(upper, 7.2, '#5d6062');
 ctx.setLineDash([1.4, 1.1]);
 ctx.lineCap = 'butt';
 line(upper, 0.16, '#dec15b', -2.21);
 ctx.setLineDash([]);
 for (let i = 0; i < 6; i++) {
  const x = -495 + i * 0.73,
   z = 56.7 - i * 0.69;
  line(
   [
    [x - 1.22, z - 1.31],
    [x + 1.22, z + 1.31]
   ],
   0.47,
   '#e6b848'
  );
 }
 perrierSheet(ctx);
 // Reuse the unused west margin for the two OSM 157638320 crossings
 // at the bridge end. Keep the same sampling density.
 const s = drawing(-2244, 850, 300, 140, 5);
 // The inset now rounds the service entrance. Start at the parking bays.
 s.ctx.lineCap = 'butt';
 s.line(closAxis.slice(1), 13.8, '#9e998f');
 s.line(closAxis.slice(1), 7.26, '#d4cbb9');
 s.line(closAxis.slice(1), 6.82, '#67696c');
 const [x, z] = closAxis.at(-1)!,
  dx = (tivoliJoint[0] - x) / 6,
  dz = (tivoliJoint[1] - z) / 6;
 for (const [from, to, color] of [
  [6.9, tivoliSection.width + tivoliSection.walk, '#9e998f'],
  [3.63, tivoliSection.width + 0.22, '#d4cbb9'],
  [3.41, tivoliSection.width, '#67696c']
 ] as const) {
  s.ctx.fillStyle = color;
  s.ctx.beginPath();
  // Start just inside the stroke so no seam shows at its butt end.
  for (const [t, w] of [
   [-0.3, from],
   [6, to],
   [6, -to],
   [-0.3, -from]
  ])
   s.ctx.lineTo(x + t * dx - w * dz, z + t * dz + w * dx);
  s.ctx.fill();
 }
 s.line(
  [
   [-2117.1, 977.2],
   [-2130, 938.6]
  ],
  1.85,
  '#aca696'
 );
 s.ctx.lineCap = 'butt';
 for (let i = 0; i < 5; i++) {
  // Centred on the bars of the SWISSIMAGE orthophoto, at the footpath.
  const x = -2129.5 + i * 0.96,
   z = 933.2 - i * 0.37;
  s.line(
   [
    [x - 1.2, z - 3.1],
    [x + 1.2, z + 3.1]
   ],
   0.48,
   '#e6b848'
  );
 }
 for (const sign of [-1, 1]) {
  s.line(closAxis.slice(1, 4), 1.92, '#787672', sign * 4.48);
  s.ctx.setLineDash([0.12, 5.63]);
  s.line(closAxis.slice(1, 4), 1.87, '#d6cebd', sign * 4.48);
  s.ctx.setLineDash([]);
 }
 return [
  mappedSheet(g, canvas, 'Évole and Régional', -570, -42, 268, 172, 4),
  mappedSheet(g, s.canvas, 'Rue du Clos-de-Serrières', -2244, 850, 300, 140, 2)
 ];
}

// Span the grade with low stone bases and metal guard rails.
function rail(k: Kit, path: XY[]) {
 for (let i = 1; i < path.length; i++) {
  const [x, z] = path[i - 1],
   dx = path[i][0] - x,
   dz = path[i][1] - z;
  const n = Math.ceil(Math.hypot(dx, dz) / 2.1),
   yaw = Math.atan2(-dz, dx);
  for (let j = 0; j < n; j++) {
   const a = x + (dx * j) / n,
    b = z + (dz * j) / n,
    c = a + dx / n,
    d = b + dz / n;
   const h = k.height(a, b),
    u = k.height(c, d);
   k.at([(a + c) / 2, (h + u) / 2, (b + d) / 2], yaw, () => {
    k.box([0, -0.43, 0], [Math.hypot(dx, dz) / n + 0.02, 1.37, 0.39], 0xb5a993);
   });
   k.post([a, h + 0.68, b], 0.042, 0.042, 0.98, iron, 6);
   for (const v of [0.61, 1.14]) k.bar([a, h + v, b], [c, u + v, d], 0.035, iron, 6);
  }
 }
}

export function regional(k: Kit) {
 for (const [a, b, c, d, top, n, color] of [
  [-498.2, 59.6, -489, 68.3, 23.88, 4, 0xe4c592],
  [-488.9, 69.1, -492.9, 72.9, 22.69, 2, 0xe4c592],
  [-495.8, 76.7, -499.3, 79.9, 23.36, 2, 0xe4c592],
  [-481.4, 65.5, -492.1, 55.7, 24.21, 5, 0xdaccad]
 ]) {
  front(k, [a, b], [c, d], L => {
   k.box([L / 2, (top + 4) / 2, 0.04], [L, top - 4, 0.17], color);
   for (const h of [top - 0.21, top - 3.57, top - 13.66]) k.box([L / 2, h, 0.18], [L, 0.145, 0.38], cream);
   for (let i = 0; i < n; i++) {
    const x = (L * (i + 0.5)) / n,
     y = k.height(c + ((a - c) * x) / L, d + ((b - d) * x) / L);
    for (let f = 0; f < 5; f++) {
     const h = top - 1.93 - 3.35 * f;
     if (h < y + 0.83) continue;
     sash(k, x, h, 0.16, 1.14, 1.94, L / n > 2.73 ? (a === -481.4 ? 0x445a47 : 0x7f3c2e) : 0);
     if (i === 1 && f === 2) {
      k.box([x, h - 1.13, 0.76], [2.24, 0.15, 1.28], cream);
      k.box([x, h - 0.07, 1.37], [2.18, 0.066, 0.059], iron);
      for (let q = -6; q <= 6; q++) k.box([x + q * 0.175, h - 0.58, 1.37], [0.03, 1, 0.03], iron);
      for (const side of [-1, 1]) k.box([x + side * 1.04, h - 0.07, 0.82], [0.062, 0.067, 1.12], iron);
     }
    }
   }
  });
 }
 perrierFittings(k);
 rail(k, [
  [-523.1, 80],
  [-517, 75],
  [-511, 80]
 ]);
 rail(k, [
  [-496, 60],
  [-482, 75],
  [-463, 95]
 ]);
 rail(k, [
  [-486, 45],
  [-454, 15],
  [-433, 6]
 ]);
 for (const [x, z] of [
  [-527, 68],
  [-508, 51],
  [-489, 33],
  [-468, 14],
  [-443, 0],
  [-488, 69],
  [-469, 89],
  [-484, 21],
  [-484, -7],
  [-465, -25]
 ]) {
  k.lamp(x, k.height(x, z), z, 3.72);
 }
 for (const [x, z, r] of [
  [-504, 23, 3.8],
  [-509, 13, 3.4],
  [-498, 27, 2.6],
  [-510, 36, 2.8],
  [-468, -9, 2.48],
  [-456, -3, 2.87],
  [-486, -17, 3.13],
  [-494, -11, 3.6],
  [-478, 14, 1.38],
  [-475, 0, 1.39],
  [-495, 84, 2.86],
  [-503, 87, 2.4],
  [-488, 80, 2.65],
  [-514, 84, 2.87],
  [-465, 99, 2.34]
 ]) {
  k.trees.push([x, z, r]);
 }
}

export function clos(k: Kit) {
 rail(k, [
  [-2210, 957],
  [-2175, 944],
  [-2140, 930],
  [-2104, 914],
  [-2075, 901]
 ]);
 for (const [x, z, r] of [
  [-2195, 950, 3.62],
  [-2184, 946, 3.51],
  [-2173, 943, 3.27],
  [-2162, 938, 3.72],
  [-2151, 933, 3.4],
  [-2140, 929, 3.75],
  [-2123, 922, 3.15],
  [-2108, 916, 3.37],
  [-2098, 912, 3.53],
  [-2077, 900, 3.64],
  [-2117, 939, 3.07],
  [-2090, 928, 3.44]
 ]) {
  k.trees.push([x, z, r]);
 }
 const poles: XY[] = [
  [-2224, 970],
  [-2196, 960],
  [-2167, 949],
  [-2137, 937],
  [-2107, 924],
  [-2077, 910],
  [-2049, 898]
 ];
 for (const [i, [x, z]] of poles.entries()) {
  const h = k.height(x, z);
  for (const side of [-1, 1]) {
   const a = x + side * 2.24,
    b = z + side * 5.43;
   k.post([a, h + 3, b], 0.082, 0.065, 7.1, iron, 8);
   if (side === -1) {
    k.bar([a, h + 6.41, b], [a + 0.93, h + 6.8, b + 2.2], 0.046, iron);
    k.box([a + 0.93, h + 6.77, b + 2.2], [0.32, 0.12, 0.86], cream, 'lamp');
   }
  }
  k.bar([x - 2.24, h + 5.98, z - 5.43], [x + 2.24, h + 5.98, z + 5.43], 0.022, iron, 5);
  if (i === 0) continue;
  const [a, b] = poles[i - 1],
   u = k.height(a, b);
  for (const offset of [-1.91, -1.31, 1.31, 1.91]) {
   k.bar([a + offset * 0.41, u + 5.98, b + offset], [x + offset * 0.41, h + 5.98, z + offset], 0.023, iron, 5);
  }
 }
}

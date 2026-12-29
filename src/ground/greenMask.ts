import {DataTexture, LinearFilter, RGFormat} from 'three';
import type {Geography} from '../data/geography';

type Ring = number[][];
export interface Planting {
 forests: Ring[];
 vineyards: Ring[];
}

// OSM closed ways from geography.json and vegetation.json. The 20 m outer
// terrain grid misses narrow belts of trees. Use one 3 m R8 field, clipped
// south of the last mapped planting. Linear sampling feathers the edges.
// Mid-grey leaves the aerial treatment alone, white marks parks, black woods.
export function coverField(g: Geography, plants: Planting) {
 const canvas = document.createElement('canvas');
 canvas.width = 2000;
 canvas.height = 1340;
 const ctx = canvas.getContext('2d')!;
 ctx.fillStyle = '#808080';
 ctx.fillRect(0, 0, canvas.width, canvas.height);
 ctx.scale(1 / 3, 1 / 3);
 ctx.translate(3000, 2500);
 ctx.lineJoin = ctx.lineCap = 'round';
 function path(r: Ring) {
  ctx.beginPath();
  for (const [x, z] of r) ctx.lineTo(x, z);
 }
 for (const r of g.parks ?? []) {
  const [x, z] = r[0];
  // First mapped corners identify the custom Jardin and waterfront
  // layouts, row garden east of the station and three small paved sites.
  // These classifications and the wooded valley come from centre.jpg
  // and orthophoto-4k.jpg. Hill beds have a separate terrain material.
  if (
   (g.hill &&
    x >= g.hill.minX &&
    x <= g.hill.minX + g.hill.width &&
    z >= g.hill.minZ &&
    z <= g.hill.minZ + g.hill.depth) ||
   [385.89, -56.84, 1045.95, 80.62, 741.08, 306.45].includes(x)
  )
   continue;
  ctx.fillStyle = x === 358.62 ? 'black' : 'white';
  path(r);
  ctx.fill();
 }
 ctx.fillStyle = 'black';
 for (const r of plants.forests) {
  path(r);
  ctx.fill();
 }
 // Inset field margins traced from bundled SWISSIMAGE orthophoto-4k.jpg.
 // The two midtones encode estimated swath directions, not crop species.
 for (const r of [
  [
   [-2988, -2488],
   [-2811, -2488],
   [-2773, -2416],
   [-2988, -2318]
  ],
  [
   [-2787, -2488],
   [-2604, -2488],
   [-2595, -2480],
   [-2757, -2414]
  ],
  [
   [-2988, -2296],
   [-2592, -2462],
   [-2567, -2343],
   [-2988, -2139]
  ],
  [
   [-2988, -2102],
   [-2730, -2135],
   [-2540, -2197],
   [-2535, -2224],
   [-2391, -2289],
   [-2383, -2076],
   [-2546, -2017],
   [-2988, -1954]
  ],
  [
   [-2366, -2293],
   [-2106, -2407],
   [-2111, -2235],
   [-2204, -2182],
   [-2274, -2213],
   [-2312, -2096],
   [-2359, -2084]
  ],
  [
   [1206, -1801],
   [1430, -1939],
   [1657, -2044],
   [1668, -1986],
   [1406, -1882],
   [1230, -1775]
  ],
  [
   [1689, -2048],
   [1787, -2048],
   [1853, -2070],
   [1868, -2040],
   [1698, -1992]
  ],
  [
   [1772, -2071],
   [1992, -2232],
   [2020, -2206],
   [1896, -2125]
  ]
 ]) {
  ctx.fillStyle = r[0][1] === -2488 ? '#6c6c6c' : '#949494';
  path(r);
  ctx.fill();
 }
 // Clear approximate corridors before filtering. Narrow paths and tracks
 // also have separate geometry. Do not clear the land above tunnels.
 ctx.fillStyle = ctx.strokeStyle = '#808080';
 ctx.lineWidth = 6;
 for (const r of [...plants.vineyards, ...g.water]) {
  path(r);
  ctx.fill();
  ctx.stroke();
 }
 for (const r of (g as Geography & {rails?: Ring[]}).rails ?? []) {
  path(r);
  ctx.stroke();
 }
 for (const {points, kind, tunnel} of g.roads) {
  if (tunnel && tunnel !== 'no') continue;
  ctx.lineWidth = /foot|steps|path|cycle|pedestrian/.test(kind)
   ? 4
   : /primary|secondary|trunk|motorway/.test(kind)
     ? 14
     : 9;
  path(points);
  ctx.stroke();
 }
 const rgba = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
 const data = new Uint8Array(canvas.width * canvas.height);
 for (let i = 0; i < data.length; i++) data[i] = rgba[4 * i];
 return data;
}

export function greenMask(g: Geography, plants: Planting) {
 const pixels = coverField(g, plants);
 // Keep the full-resolution park field. The second channel holds two
 // 1200 by 600 courtyard maps, stacked vertically, with no extra sampler.
 const data = new Uint8Array(pixels.length * 2);
 for (let i = 0; i < pixels.length; i++) data[2 * i] = pixels[i];
 const texture = new DataTexture(data, 2000, 1340, RGFormat);
 texture.minFilter = texture.magFilter = LinearFilter;
 texture.needsUpdate = true;
 return texture;
}

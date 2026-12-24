import * as T from 'three';
import type {Geography} from '../data/geography';
import type {CameraGround} from './cameraGround';
import {groundCover} from './green';

type Ring = number[][];
type Plants = {vineyards: Ring[]; trees: Ring; survey?: Ring};

// First corner of OSM vineyard → approximate bearing from east toward
// south in SWISSIMAGE (orthophoto-4k.jpg). Use the short ends of plots
// where rows are unresolved. The three detailed sites stay in vines.ts.
const bearings = new Map([
 [-2661.54, -22],
 [-2338.05, 76],
 [-2968.08, 72],
 [-3009.76, 69],
 [2501.26, 54],
 [2545.44, 56],
 [2595.46, 50],
 [2760.73, 65],
 [2906.59, 61],
 [2958.63, 67],
 [2871.14, 59],
 [2937.09, 58],
 [2691.44, 67],
 [2578.33, 57],
 [2549.71, 60]
]);

// Additional row blocks traced inside visible edges on the same mosaic.
// Leave houses, margins and the eastern transport corridor clear.
const traced = [
 [
  [-2990, 1070],
  [-2745, 995],
  [-2730, 1027],
  [-2875, 1074],
  [-2865, 1116],
  [-2990, 1149]
 ],
 [
  [-2989, 1158],
  [-2880, 1129],
  [-2868, 1178],
  [-2989, 1190]
 ],
 [
  [2748, -1928],
  [2988, -2080],
  [2988, -2054],
  [2942, -2031],
  [2810, -1933],
  [2770, -1906]
 ],
 [
  [2790, -1872],
  [2988, -1987],
  [2988, -1947],
  [2840, -1850],
  [2817, -1838]
 ]
];

export function fieldRows(g: Geography, plants: Plants, buildings: {bounds: number[]}[], ground: CameraGround) {
 const material = new T.MeshStandardMaterial({roughness: 1, side: T.DoubleSide});
 // The outer folds carry foliage. A central web keeps the trunks and
 // stakes vertical, including where gaps open between individual vines.
 material.onBeforeCompile = s => {
  const vars = 'varying vec4 vine;\n';
  s.vertexShader =
   vars +
   s.vertexShader.replace(
    '#include <begin_vertex>',
    `#include <begin_vertex>
   float range=distance(cameraPosition,position);
   float h=mod(uv.y,256.)*.01-.18;
   float side=uv.y>255.?-1.:float(uv.y==134.);
   vine=vec4(uv.x*.01,h,side,range);
   transformed.y-=(h+.48)*smoothstep(680.,1280.,range);`
   );
  s.fragmentShader =
   vars +
   groundCover +
   s.fragmentShader.replace(
    '#include <color_fragment>',
    `
   float x=vine.x,h=vine.y;
   vec2 p=vec2(x+.23*vine.z,h+.31*vine.z);
   float detail=1.-smoothstep(.025,.17,length(fwidth(p)));
   float nearRow=1.-smoothstep(45.,170.,vine.w);
   if(vine.z==0.){
    bool stake=abs(fract((x-.18)*.25)-.5)<.017*nearRow;
    if(!stake&&(h>.95||abs(fract(x+.07*sin(h*6.+x))-.5)>=.048*nearRow))discard;
    diffuseColor.rgb=stake?vec3(.31,.169,.075):vec3(.132,.06,.022);
   }else{
    float leaf=0.,edge=0.;
    if(nearRow>0.){
     leaf=detail*clumps(p*18.);
     float crown=clumps(p*vec2(3.,2.))+.65*leaf;
     edge=nearRow*(.54*crown-.55*pow(max(0.,sin(2.14*x+sin(3.*x))),8.));
    }
    if(h>1.89+edge||h<.65-edge*.65||abs(vine.z)>1.19+edge*.7)discard;
    vec3 green=mix(vec3(.047,.083,.016),vec3(.147,.215,.04),.5+.56*edge+leaf);
    diffuseColor.rgb=green*(.5+.36*h);
   }
  `
   );
 };
 const meshes: T.Mesh[] = [];
 for (const west of [true, false]) {
  // Temporary metre cells only. Erode the parcel edges before sampling,
  // also reserving unlabelled farm tracks visible on the western slope.
  const left = west ? -2990 : 2440,
   top = west ? 70 : -2490;
  const canvas = document.createElement('canvas'),
   w = (canvas.width = west ? 700 : 550),
   h = (canvas.height = west ? 1210 : 680);
  const ctx = canvas.getContext('2d')!;
  ctx.translate(-left, -top);
  ctx.lineJoin = ctx.lineCap = 'round';
  function path(r: Ring, width: number, fill = false) {
   ctx.beginPath();
   for (const [x, z] of r) ctx.lineTo(x, z);
   if (fill) ctx.fill();
   ctx.lineWidth = width;
   ctx.stroke();
  }
  const plots = [...plants.vineyards.filter(p => bearings.has(p[0][0])), ...traced].filter(p => p[0][0] < 0 === west);
  ctx.fillStyle = 'white';
  for (const p of plots) {
   path([...p, p[0]], 3, true);
  }
  ctx.fillStyle = 'black';
  if (west) {
   path(
    [
     [-2688, 740],
     [-2660, 852],
     [-2666, 893],
     [-2660, 912]
    ],
    8
   );
   path(
    [
     [-2990, 815],
     [-2960, 925],
     [-2787, 870]
    ],
    5
   );
   path(
    [
     [-2872, 1068],
     [-2850, 1121]
    ],
    10
   );
  }
  for (const {points, kind, tunnel} of g.roads)
   if (!tunnel || tunnel === 'no')
    path(
     points,
     /foot|steps|path|cycle|pedestrian/.test(kind) ? 5 : /primary|secondary|trunk|motorway/.test(kind) ? 16 : 10
    );
  for (const r of (g as Geography & {rails?: Ring[]}).rails ?? []) path(r, 8);
  for (const r of g.water) path(r, 5, true);
  for (const {
   bounds: [x, , z, u, , v]
  } of buildings)
   ctx.fillRect(x - 2, z - 2, u - x + 4, v - z + 4);
  function clear(x: number, z: number, r = 3) {
   if (x > left - 12 && x < left + w + 12 && z > top - 12 && z < top + h + 12) ctx.fillRect(x - r, z - r, 2 * r, 2 * r);
  }
  for (const [x, z] of plants.trees) clear(x, z);
  for (const row of plants.survey ?? []) {
   const [x, z] = row.length === 4 ? row : plants.trees[row[0]];
   clear(x, z, row.length === 1 ? 4 : row[row.length - 1] + 0.6);
  }
  const mask = ctx.getImageData(0, 0, w, h).data;
  const pos: number[] = [],
   uv: number[] = [],
   indices: number[] = [],
   supports: number[] = [];
  for (const p of plots) {
   const angle = ((bearings.get(p[0][0]) ?? (west ? 73 : 59)) * Math.PI) / 180,
    c = Math.cos(angle),
    s = Math.sin(angle);
   const along = p.map(([x, z]) => x * c + z * s),
    across = p.map(([x, z]) => z * c - x * s);
   const last = Math.max(...across);
   for (let b = Math.min(...across) + 1; b < last; b += 2) {
    // Intersect even concave parcels independently, so neighbouring
    // bearings cannot bleed across the shared clearance mask.
    const cuts: number[] = [];
    across.forEach((v, i) => {
     const j = (i + 1) % p.length;
     if (v > b !== across[j] > b) cuts.push(along[i] + ((along[j] - along[i]) * (b - v)) / (across[j] - v));
    });
    cuts.sort((a, b) => a - b);
    for (let j = 1; j < cuts.length; j += 2) {
     let start = 0,
      count = 0;
     for (let a = cuts[j - 1]; a <= cuts[j] + 1; a++) {
      const x = Math.floor(a * c - b * s - left),
       z = Math.floor(a * s + b * c - top);
      if (a < cuts[j] && x > 0 && x < w - 1 && z > 0 && z < h - 1 && mask[4 * (x + z * w)] === 255) {
       if (!count) start = a;
       count++;
       continue;
      }
      if (count >= 5) {
       let previous = -1;
       function section(d: number) {
        const x = d * c - b * s,
         z = d * s + b * c,
         y = ground.height(x, z),
         k = pos.length / 3;
        const h = y + 1.16,
         u = Math.round((d - start + 8 + 8 * Math.sin(b)) * 100);
        pos.push(x, y - 0.18, z, x + 0.42 * s, h, z - 0.42 * c, x, y + 1.86, z, x - 0.42 * s, h, z + 0.42 * c);
        // Centimetres along the run and above its buried foot. Bit 8
        // distinguishes the two flanks so the leaves do not mirror.
        uv.push(u, 0, u, 134, u, 204, u, 134 + 256);
        if (previous >= 0)
         for (let face = 0; face < 5; face++) {
          const l = face % 4,
           m = face === 4 ? 2 : (l + 1) % 4;
          (face === 4 ? supports : indices).push(previous + l, previous + m, k + l, k + l, previous + m, k + m);
         }
        previous = k;
       }
       section(start);
       // Split at all outer terrain triangle boundaries, including
       // diagonals, so even long rows track the exact hillside.
       const breaks: number[] = [];
       for (const [rate, offset] of [
        [c, -b * s + 2990],
        [s, b * c + 2490],
        [c + s, b * (c - s) + 5480]
       ]) {
        const lo = start * rate + offset,
         hi = (a - 1) * rate + offset;
        for (let t = Math.ceil(Math.min(lo, hi) / 20) * 20; t < Math.max(lo, hi); t += 20) {
         const d = (t - offset) / rate;
         if (d > start + 0.01 && d < a - 1.01) breaks.push(d);
        }
       }
       for (const d of breaks.sort((u, v) => u - v)) section(d);
       section(a - 1);
      }
      count = 0;
     }
    }
   }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new T.Uint16BufferAttribute(uv, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  geo.computeBoundingBox();
  // Keep the support plane out of canopy normals and distant draws.
  geo.setIndex(indices.concat(supports));
  geo.setAttribute(
   'normal',
   new T.Int8BufferAttribute(
    geo.attributes.normal.array.map(n => Math.round(n * 127)),
    3,
    true
   )
  );
  const mesh = new T.Mesh(geo, material);
  mesh.name = west ? 'Western vineyard rows' : 'Eastern vineyard rows';
  meshes.push(mesh);
 }
 return meshes;
}

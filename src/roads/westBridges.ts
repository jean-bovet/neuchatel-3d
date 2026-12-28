import * as T from 'three';
import {sampleHeight, type Geography} from '../data/geography';
import {muletsDeck} from './rail';
import type {CameraGround} from '../ground/cameraGround';
import {roadOffsets, streetGeometry, streetMesh} from '../ground/terrain';

// OSM bridge axes, with approximate slab depths, pavements and parapets.
// Interpolate the two graded banks instead of sampling the valley below.
export function westBridges(g: Geography, ground: CameraGround): T.Object3D {
 const positions: number[] = [],
  colors: number[] = [],
  edges: number[] = [],
  indices: number[] = [];
 function span(a: number[], b: number[], width: number, flare: number) {
  const dx = b[0] - a[0],
   dz = b[1] - a[1],
   length = Math.hypot(dx, dz);
  const start = sampleHeight(g, a[0], a[1]),
   end = sampleHeight(g, b[0], b[1]);
  const steps = flare ? 2 : 1;
  for (let i = 0; i < steps; i++) {
   const u = i / steps,
    v = (i + 1) / steps;
   // Broaden the shared Parcs deck where the two lanes separate.
   const radius = (t: number) => width + flare * Math.min(1, t * 2);
   function strip(left: number, h: number, right: number, k: number, color: number, walk = false, from = u, to = v) {
    const j = positions.length / 3;
    const tint = new T.Color(color);
    for (const t of [from, to])
     for (const side of [0, 1]) {
      const f = side ? right : left;
      const across = Math.abs(f) < width ? f : f + Math.sign(f) * (radius(t) - width);
      positions.push(
       a[0] + t * dx - (across * dz) / length,
       start + t * (end - start) + 0.06 + (side ? k : h),
       a[1] + t * dz + (across * dx) / length
      );
      colors.push(tint.r, tint.g, tint.b);
      edges.push(walk ? Math.abs(f) - width + 0.001 : 0, t * length);
     }
    indices.push(j, j + 1, j + 2, j + 2, j + 1, j + 3);
   }
   strip(-width, 0, width, 0, 0x636765);
   strip(width + 1.4, -0.92, -width - 1.4, -0.92, 0x827f76);
   // Seal the slab where the outer pavement overhangs a steep bank.
   if (!i)
    for (const t of [0, 1]) {
     const j = positions.length / 3;
     for (const h of [0, -0.92])
      for (const sign of [-1, 1]) {
       const offset = sign * (radius(t) + 1.4);
       positions.push(
        a[0] + t * dx - (offset * dz) / length,
        start + t * (end - start) + 0.06 + h,
        a[1] + t * dz + (offset * dx) / length
       );
       colors.push(0.27, 0.26, 0.24);
       edges.push(0, 0);
      }
     indices.push(j, j + 1, j + 2, j + 2, j + 1, j + 3);
    }
   for (const sign of [-1, 1]) {
    const x = sign * width,
     y = sign * (width + 1.4),
     z = y - sign * 0.22;
    strip(x, 0, x, 0.12, 0xb7b3aa);
    strip(x, 0.12, z, 0.12, 0xaaa59b, true);
    strip(z, 0.12, z, 0.92, 0xa59f92);
    strip(z, 0.92, y, 0.92, 0xd5cdbf);
    strip(y, 0.92, y, -0.92, 0x98948a);
   }
   if (!i)
    for (let s = 3; s < length - 4; s += 7)
     strip(-0.08, 0.008, 0.08, 0.008, 0xdad6c9, false, s / length, (s + 2.8) / length);
  }
 }
 const road = (id: number) => g.roads.find(r => r.id === id)!.points;
 const maillefer = road(30571427);
 span(maillefer[0], maillefer.at(-1)!, 3, 0);
 // 462387173 and 1291294360 cross the same gorge. The eastern fork
 // and southern lane end fall on the slope in the bare-earth survey.
 const north = road(462387173).at(-1)!,
  south = road(865754561).at(-2)!;
 const [x, z] = road(1314529700)[0];
 span([x - 4, z + 2], [(north[0] + south[0]) / 2 - 3, (north[1] + south[1]) / 2 + 1.4], 3, 2.6);

 // Other mapped motor spans inside the city grid. Keep the custom Tivoli,
 // Suchard and Vauseyon structures separate. Use the approach widths and
 // only continue the centre stripe on divided approaches.
 function deck(
  points: number[][],
  width: number,
  walk: number,
  paint = false,
  level = false,
  banks?: [number, number]
 ) {
  // On Matile and Petit-Catéchisme the deck spans surveyed approaches.
  const profile = (id: number) => g.roads.find(r => r.id === id)?.rim;
  const a = banks && profile(banks[0])?.at(-1),
   b = banks && profile(banks[1])?.[0];
  const surveyed = a !== undefined && b !== undefined;
  // Sample the banks densely enough to clear triangles on the steep
  // Pont Noir approaches. Keep the mapped bends between them.
  const axis = [points[0]],
   dist = [0];
  for (let i = 1; i < points.length; i++) {
   const [x, z] = points[i - 1],
    [a, b] = points[i];
   const span = Math.hypot(x - a, z - b),
    steps = Math.ceil(span / (banks && walk && !surveyed ? 0.65 : 4));
   for (let j = 1; j <= steps; j++) {
    axis.push([x + ((a - x) * j) / steps, z + ((b - z) * j) / steps]);
    dist.push(dist.at(-1)! + span / steps);
   }
  }
  const offset = roadOffsets(axis, 1);
  // Match the actual approach end sections at skew abutments.
  if (banks) {
   offset[0] = roadOffsets(road(banks[0]).slice(-2), 1)[0];
   offset[axis.length - 1] = roadOffsets(road(banks[1]).slice(0, 2), 1)[0];
  }
  const length = dist.at(-1)!;
  // Rise from one surveyed lip of the eastern rail cut to the other.
  const overpass = points === road(32479118),
   longSpan = points === road(32479120);
  const height = ([x, z]: number[]) => (overpass ? muletsDeck + 0.0265 * (z + 1336.74) : ground.height(x, z)) + 0.115;
  // The link from Rue des Fahys carries the surveyed height of its street,
  // two metres above the coarse ground under this end of the deck. A road
  // held over its whole length draws its asphalt 6.5 cm higher.
  const held = longSpan ? profile(49695778)?.[0] : undefined;
  const start = surveyed ? a + 0.115 : height(points[0]),
   end = surveyed ? b + 0.115 : level ? start : held !== undefined ? held + 0.18 : height(points.at(-1)!);
  // Each profile segment shares its corners along the span, but keeps
  // independent normals across the kerb, fascia and soffit.
  const outer = width + walk,
   depth = width < 2 ? 0.42 : 0.78;
  function position(i: number, f: number, h: number) {
   const [x, z] = axis[i],
    [nx, nz] = offset[i],
    d = dist[i];
   const y = start + ((end - start) * d) / length + (longSpan ? 1.25 * Math.sin((Math.PI * d) / length) : 0);
   // Match the asphalt crossfall at the banks, then level the deck.
   // Keep the pavement on the slab even over a masked water cell.
   const edge = T.MathUtils.clamp(f, -width, width);
   const terrain = ground.height(x + nx * edge, z + nz * edge) + 0.115;
   const bank = d <= length / 2 ? 0 : axis.length - 1;
   const [a, b] = axis[bank],
    [u, v] = offset[bank];
   const delta = ground.height(a + u * edge, b + v * edge) - ground.height(a, b);
   const blend =
    (level || held !== undefined) && bank
     ? 0
     : 1 - Math.min(1, Math.abs(d - dist[bank]) / Math.min(banks && walk ? 1 : 8, length / 2));
   // Évole meets a painted sheet, which sits 17 mm above the grid.
   const base =
    banks?.[1] === 43141412 && d === length
     ? sampleHeight(g, x + nx * edge, z + nz * edge, true) + 0.017
     : surveyed
       ? Math.max(terrain, y)
       : overpass
         ? height([x, z])
         : Math.max(terrain, y + delta * blend);
   positions.push(x + nx * f, base + h, z + nz * f);
  }
  function strip(left: number, h: number, right: number, k: number, color: number, road = false) {
   const tint = new T.Color(color);
   for (let i = 0; i < axis.length; i++) {
    const j = positions.length / 3;
    for (const side of [0, 1]) {
     const f = side ? right : left;
     position(i, f, side ? k : h);
     colors.push(tint.r, tint.g, tint.b);
     edges.push(road && paint ? f - 10 : 0, dist[i]);
    }
    if (i) indices.push(j - 2, j - 1, j, j, j - 1, j + 1);
   }
  }
  // Match the transverse samples of the two steep bank approaches.
  // Otherwise a straight chord between kerb and crown leaves a slit.
  const halves = banks && !surveyed ? 7 : 1;
  for (let j = -halves; j < halves; j++) {
   strip((width * j) / halves, 0, (width * (j + 1)) / halves, 0, 0x626564, true);
  }
  for (const s of [-1, 1]) {
   const a = s * width,
    b = s * outer;
   if (walk) {
    strip(a, 0, a, 0.12, 0xc5bfb4);
    strip(a, 0.12, b, 0.12, 0xada79c);
   }
   strip(b, walk ? 0.12 : 0, b, -depth, 0x938e83);
   if (overpass || longSpan || surveyed) {
    const inner = b - s * 0.19;
    strip(inner, 0.12, inner, 0.82, 0x99958c);
    strip(inner, 0.82, b, 0.82, 0xbab6ab);
    strip(b, 0.82, b, 0.12, 0x99958c);
   }
  }
  strip(outer, -depth, 0, -depth, 0x827f76);
  strip(0, -depth, -outer, -depth, 0x827f76);
  for (const i of [0, axis.length - 1]) {
   const j = positions.length / 3;
   for (const f of [-outer, 0, outer])
    for (const h of [0, overpass && !i ? -12 : surveyed ? -5 : -depth]) {
     position(i, f, h);
     colors.push(0.27, 0.26, 0.24);
     edges.push(0, 0);
    }
   for (const a of [j, j + 2]) indices.push(a, a + 1, a + 2, a + 2, a + 1, a + 3);
  }
  // Across the whole skew end, the north support of the Mulets bridge reached 0.79 m
  // into the trains. It stops 2.9 m from the track axis and returns along the track
  // to the face of the pavement. A soffit closes the corner left over the track.
  if (overpass) {
   const last = axis.length - 1,
    y = height(axis[last]);
   const at = (f: number) => axis[last].map((v, k) => v + offset[last][k] * f);
   const j = positions.length / 3,
    [far, near, corner] = [-outer, 0.9, outer].map(at),
    back = [1888.37, -1324.35];
   for (const [x, z] of [far, near, near, back]) for (const h of [-depth, -12]) positions.push(x, y + h, z);
   for (const [x, z] of [corner, near, back]) positions.push(x, y - depth, z);
   for (let k = 0; k < 11; k++) {
    colors.push(0.27, 0.26, 0.24);
    edges.push(0, 0);
   }
   for (const a of [j, j + 4]) indices.push(a, a + 1, a + 2, a + 2, a + 1, a + 3);
   indices.push(j + 8, j + 9, j + 10);
  }
  // Close the raised abutment one step inside the span. It hides the walls
  // of the two footways, which end on the deck's pavements.
  if (held !== undefined) {
   const j = positions.length / 3,
    last = axis.length - 1;
   for (const [i, f] of [
    [last, -outer],
    [last - 1, -outer],
    [last - 1, outer],
    [last, outer]
   ])
    for (const h of [-depth, -7]) {
     position(i, f, h);
     colors.push(0.27, 0.26, 0.24);
     edges.push(0, 0);
    }
   for (const a of [j, j + 2, j + 4]) indices.push(a, a + 1, a + 2, a + 2, a + 1, a + 3);
  }
 }
 deck(road(43141410), 3.5, 1.42, true, false, [865754582, 43141409]);
 // Continue to the level part of the Évole sheet beyond the cut.
 deck([...road(43141411), [-551, 96.76]], 3, 1.42, true, false, [1426896587, 43141412]);
 deck(road(32479118), 3, 1.42, false, false, [32479115, 32479119]);
 deck(road(32479120), 3, 1.42, true);
 deck(road(32904659), 2.63, 1.12, false, false, [35683187, 32904657]);
 deck(road(561253701), 2.63, 1.12, false, false, [34374797, 561253700]);
 for (const id of [43806808, 389763314]) deck(road(id), 2.1, 0);
 deck(road(43967774), 3.5, 0, false, false, [373755398, 43967775]);
 deck(road(43967776), 3.5, 0, false, false, [77228241, 43967777]);
 for (const id of [43805006, 1130942662, 1485128221]) deck(road(id), 1.7, 0);
 deck(road(1150178133), 1.7, 0, false, true);
 // Casse-Bras changes way ID mid-span. Share one grade and mitre.
 deck([...road(235892147), ...road(967635173).slice(1)], 1.7, 0);
 const mesh = streetMesh(streetGeometry(positions, colors, edges, indices));
 mesh.name = 'Road bridge decks';
 return mesh;
}

import {ORIGIN, sampleGrid, type Geography, type TerrainGrid} from '../data/geography';
import {phone, roadCanvas} from '../app/phone';
import * as T from 'three';
import {sheetMaterial} from '../roads/streets';
import {Pavements} from '../roads/pavements';
import {westRoads} from '../roads/westRoads';
import {jeanrenaudApproach} from '../roads/jeanrenaud';
import {crossingRamp} from '../roads/crossings';

type Street = {
 points: number[][];
 width: number;
 walk: number;
 lane?: number;
 survey?: number[][];
 south?: number;
 fade?: number;
};
type Bounds = Pick<TerrainGrid, 'minX' | 'minZ' | 'width' | 'depth'>;
// OSM crossing nodes on Maillefer, Port-Roulant, Martenet and Tivoli.
// Approximate outward bearings in the east/south plane from SWISSIMAGE.
const crossings = [
 [-1565.3, 672.72, -1.99],
 [-1543.41, 679.84, -0.42],
 [-1563.12, 698.47, 2.27],
 [-1576.81, 694.46, 2.72]
];
// Maillefer / Beauregard / Caille. OSM nodes 4698120158, 631505848,
// 631505847 and 631505850. Move the north bars inside the inset seam.
// Outward road directions and side-road yield lines estimated from SWISSIMAGE.
const maillefer = [
 [-1543.4, 473.8, -1.41],
 [-1547.28, 496.01, 1.75],
 [-1552.4, 482.95, 2.9],
 [-1534.66, 481.14, -0.035]
];
type Plan = {name: string; tile: TerrainGrid; bounds: Bounds; streets: Street[]; openings: number[][]};

// Sample the original centreline before adjusting any heights. A survey
// survey cell can include both a lane and the steep bank beside it.
function grade(t: TerrainGrid, streets: Street[]) {
 const step = t.width / (t.columns - 1);
 const original = {...t, heights: t.heights.slice()};
 const nearest = new Float32Array(t.heights.length).fill(Infinity);
 for (const {points: line, survey: points = line, width, walk, south = Infinity, fade = 10} of streets) {
  // Leave room for the terrain triangles straddling the outside edge.
  // Otherwise a steep bank can pierce the new pavement between samples.
  const radius = width / 2 + walk + (walk ? step * 0.85 : 0);
  for (let n = 1; n < points.length; n++) {
   const [a, b] = points[n - 1],
    [c, d] = points[n],
    dx = c - a,
    dz = d - b;
   const length2 = dx * dx + dz * dz;
   if (!length2) continue;
   // Interpolate the grade between short survey sections, avoiding
   // individual bumps in the centreline as well as cross-slope distortion.
   const count = Math.ceil(Math.sqrt(length2) / 9);
   const levels = Array.from(
    {length: count + 1},
    (_, i) => sampleGrid(original, a + (dx * i) / count, b + (dz * i) / count) + ORIGIN[2]
   );
   const margin = radius + 3;
   const x0 = Math.max(0, Math.floor((Math.min(a, c) - margin - t.minX) / step));
   const z0 = Math.max(0, Math.floor((Math.min(b, d) - margin - t.minZ) / step));
   for (let j = z0; j < t.rows && t.minZ + j * step <= Math.max(b, d) + margin; j++) {
    for (let i = x0; i < t.columns && t.minX + i * step <= Math.max(a, c) + margin; i++) {
     const x = t.minX + i * step,
      z = t.minZ + j * step,
      k = j * t.columns + i;
     const u = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / length2));
     const px = a + u * dx,
      pz = b + u * dz,
      dist = Math.hypot(x - px, z - pz);
     if (dist >= margin || dist >= nearest[k] || z > south) continue;
     nearest[k] = dist;
     const edge = step * Math.min(i, j, t.columns - 1 - i, t.rows - 1 - j);
     const blend = Math.min(1, (margin - dist) / 3, edge / fade);
     const h = original.heights[k];
     const m = Math.min(count - 1, Math.floor(u * count));
     const level = levels[m] + (levels[m + 1] - levels[m]) * (u * count - m);
     t.heights[k] = h + blend * (level - h);
    }
   }
  }
 }
}

export function gradeStreets(g: Geography) {
 const tile = g.districts!.find(t => t.name === 'bellevaux')!;
 const {minX: x, minZ: z, width: w, depth: h} = tile;
 const streets: Street[] = [];
 for (const r of g.roads) {
  if (r.kind !== 'residential' && r.kind !== 'service') continue;
  if ((r.bridge && r.bridge !== 'no') || (r.tunnel && r.tunnel !== 'no') || g.surfaceAreaIds?.has(r.id!)) continue;
  if (
   !r.points.some(([a, b], i) => {
    if (!i) return false;
    const [c, d] = r.points[i - 1];
    return (
     Math.max(a, c) > x - 10 && Math.min(a, c) < x + w + 10 && Math.max(b, d) > z - 10 && Math.min(b, d) < z + h + 10
    );
   })
  )
   continue;
  // Approximate carriageway and footway widths from SWISSIMAGE. Keep
  // service drives narrower and leave them without invented sidewalks.
  const avenue = r.id === 39727171 || r.id === 974776889;
  const service = r.kind === 'service';
  streets.push({
   points: r.points,
   width: service ? 3.4 : avenue ? 6.2 : 5.26,
   walk: service ? 0 : avenue ? 1.45 : 1.12
  });
 }
 grade(tile, streets);
 const plans: Plan[] = [{name: 'Bellevaux', streets, tile, bounds: tile, openings: []}];
 g.streetApproaches = new Set();
 // Keep one cropped mask per neighbourhood. Widths and paint are
 // illustrative, following the existing OSM road classes and SWISSIMAGE.
 function district(
  name: string,
  ids: number[],
  bounds: Bounds,
  tile: TerrainGrid = g.districts!.find(t => t.name === name)!
 ) {
  const streets: Street[] = [],
   openings: number[][] = [];
  for (const r of g.roads)
   if (ids.includes(r.id!)) {
    if (tile === g.coreTerrain) g.surfaceAreaIds!.add(r.id!);
    else g.streetApproaches!.add(r.id!);
    const avenue = /^(primary|secondary|tertiary)$/.test(r.kind);
    const service = r.kind === 'service';
    const approach = jeanrenaudApproach(r);
    if (approach !== r) openings.push(approach.points[0]);
    // Chaussée Isabelle-de-Charrière runs into its car park without a kerb.
    if (r.id === 35535517) openings.push(r.points.at(-1)!);
    streets.push({
     points: approach.points,
     // Trim only the mask. Keep the survey stations on the full approach.
     survey: r.points,
     lane: typeof r.width === 'number' ? r.width : undefined,
     width: service ? 3.4 : r.id === 866038021 ? 7.4 : avenue ? 6 : 5.26,
     walk: service ? 0 : avenue ? 1.35 : 1.12,
     // The pavement of Rue des Draizes runs below the wall of Rue du Suchiez.
     south: r.id === 43967213 ? 83 : undefined,
     // Its south side sags towards that pavement. Level it up to the tile edge.
     fade: r.id === 43967213 ? 2 : undefined
    });
   }
  // Leave a break in the kerb at connections to untreated streets.
  const nodes = new Set(streets.flatMap(s => s.points.map(String)));
  for (const r of g.roads)
   if (!ids.includes(r.id!) && !/foot|path|steps/.test(r.kind)) {
    for (const [i, p] of r.points.entries())
     if (nodes.has(String(p))) {
      // Place a service opening on the driveway side only.
      if (r.kind === 'service') {
       const [x, z] = r.points[i + 1] ?? r.points[i - 1];
       const k = 3 / (Math.hypot(x - p[0], z - p[1]) || 1);
       openings.push([p[0] + (x - p[0]) * k, p[1] + (z - p[1]) * k, 2.4]);
      } else openings.push(p);
     }
   }
  grade(tile, streets);
  // Keep the existing level shoulders under adjoining paths and bridge approaches.
  for (const street of streets)
   if (street.lane) {
    street.width = street.lane;
    street.walk = 0;
   }
  plans.push({name, tile, streets, bounds, openings});
 }
 for (const t of g.districts!) {
  const ids = g.roads.filter(r => westRoads(t.name, r) && !g.surfaceAreaIds?.has(r.id!)).map(r => r.id!);
  if (ids.length) district(t.name, ids, t, t);
 }
 district('Charles-Knapp', [149115307, 1067619084], {minX: -118, minZ: -870, width: 216, depth: 140}, g.coreTerrain!);
 district('Vieux-Châtel', [39350388], {minX: 782, minZ: -658, width: 108, depth: 80}, g.coreTerrain!);
 return plans;
}

// One byte per pixel, including at reduced mip levels. The first half
// encodes the road footprint and gutter, the rest encodes white paint.
function roadMask(ctx: CanvasRenderingContext2D) {
 const {width, height} = ctx.canvas;
 const pixels = ctx.getImageData(0, 0, width, height).data;
 const mask = new Uint8Array(width * height);
 // Convert the painted red channel to linear coverage before filtering.
 const codes = Uint8ClampedArray.from({length: 256}, (_, r) =>
  r <= 98
   ? 96 + ((r - 72) * 32) / 26
   : 128 + 127 * Math.max(0, 1.16 * (Math.pow((r / 255 + 0.055) / 1.055, 2.4) - 0.136))
 );
 for (let i = 0, j = 0; i < mask.length; i++, j += 4) {
  if (pixels[j + 3]) mask[i] = Math.round((codes[pixels[j]] * pixels[j + 3]) / 255);
 }
 ctx.canvas.width = 0;
 const map = new T.DataTexture(mask, width, height, T.RedFormat);
 map.magFilter = T.LinearFilter;
 map.minFilter = T.LinearMipmapLinearFilter;
 map.generateMipmaps = true;
 map.flipY = true;
 map.needsUpdate = true;
 return map;
}

// Inset hardstanding traced on the four bundled SWISSIMAGE district
// photos (including their 10 m margins). Keep roads and footways on top.
// Bay pitch and joint widths are illustrative. Clip to the apron so the
// rows can taper around planting, walls and the ends of the buildings.
function yards(c: CanvasRenderingContext2D, name: string) {
 function pave(points: number[][], angle = 0, bays = 0, double = false) {
  c.save();
  c.beginPath();
  for (const [x, z] of points) c.lineTo(x, z);
  c.closePath();
  c.fillStyle = bays ? '#696969' : '#717171';
  c.fill();
  c.strokeStyle = '#525252';
  c.lineWidth = 0.38;
  c.stroke();
  if (bays) {
   c.clip();
   c.translate(points[0][0], points[0][1]);
   c.rotate(angle);
   const line = name === 'Bellevaux' ? 0.36 : phone ? 0.84 : 0.62;
   c.fillStyle = '#fff';
   for (let i = 1; i <= bays; i++) {
    c.fillRect(i * 2.56, 0, line, 4.8);
    if (double) c.fillRect(i * 2.56, 11, line, 4.8);
   }
  }
  c.restore();
 }
 if (name === 'vauseyon') {
  // Factory court, residential court and loading apron by the viaduct.
  pave([
   [-1725, 52],
   [-1699, 54],
   [-1699, 59],
   [-1703, 59],
   [-1705, 69],
   [-1725, 67]
  ]);
  pave([
   [-1626, 59],
   [-1609, 57],
   [-1598, 50],
   [-1594, 55],
   [-1608, 64],
   [-1625, 71]
  ]);
  pave(
   [
    [-1525, 139],
    [-1480, 168],
    [-1484, 179],
    [-1509, 169],
    [-1518, 158],
    [-1533, 155]
   ],
   0.57,
   19
  );
  pave(
   [
    [-1607, 231],
    [-1562, 204],
    [-1555, 212],
    [-1560, 220],
    [-1599, 245]
   ],
   -0.54,
   19,
   true
  );
  pave(
   [
    [-1664, 202],
    [-1642, 201],
    [-1628, 204],
    [-1651, 213],
    [-1663, 214]
   ],
   -0.04,
   9
  );
  pave(
   [
    [-1763, 162],
    [-1728, 195],
    [-1735, 203],
    [-1751, 199],
    [-1749, 191],
    [-1769, 168]
   ],
   0.76,
   17
  );
  pave(
   [
    [-1615, 153],
    [-1612, 168],
    [-1626, 172],
    [-1630, 157]
   ],
   1.36,
   5,
   true
  );
 } else if (name === 'serrieres') {
  pave(
   [
    [-2010, 799],
    [-1972, 836],
    [-1977, 840],
    [-2015, 804]
   ],
   0.78,
   20
  );
 } else if (name === 'Bellevaux') {
  pave(
   [
    [1409, -1029],
    [1437, -1029],
    [1437, -1021],
    [1409, -1021]
   ],
   0,
   10
  );
  pave(
   [
    [1539, -1079],
    [1569, -1109],
    [1574, -1109],
    [1572, -1095],
    [1551, -1079]
   ],
   -0.79,
   15
  );
 } else if (name === 'roulant') {
  pave([
   [-1348, 552],
   [-1340, 550],
   [-1337, 553],
   [-1312, 547],
   [-1310, 551],
   [-1332, 560],
   [-1329, 568],
   [-1337, 572]
  ]);
  pave([
   [-1391, 521],
   [-1383, 517],
   [-1372, 536],
   [-1366, 556],
   [-1375, 558],
   [-1377, 549],
   [-1378, 539]
  ]);
 }
}

export function streetSheet(plan: Plan, terrain: T.BufferGeometry) {
 const {
  streets,
  name,
  bounds: {minX: x, minZ: z, width: w, depth: h}
 } = plan;
 const scale =
  name === 'Bellevaux' ? 5 : name === 'roulant' ? 2.8 : name === 'serrieres' || name === 'vauseyon' ? 2 : 3;
 const {ctx} = roadCanvas(w * scale, h * scale, scale, -x * scale, -z * scale);
 ctx.lineJoin = 'round';
 yards(ctx, name);
 const walks = sidewalks(plan, ctx);
 ctx.fillStyle = '#626563';
 ctx.fill('evenodd');
 ctx.strokeStyle = '#484b49';
 ctx.lineWidth = 0.44;
 ctx.stroke();
 ctx.lineCap = 'round';
 ctx.strokeStyle = ctx.fillStyle;
 for (const {points, width, walk} of streets)
  if (!walk) {
   ctx.lineWidth = width;
   ctx.beginPath();
   for (const [a, b] of points) ctx.lineTo(a, b);
   ctx.stroke();
  }
 // Approximate bounds of the open parking rows south of service way
 // 51571978, from the Bellevaux SWISSIMAGE inset. Avoid the tree strip,
 // southern building and eastern hedge. Keep the aisle open to the drive.
 // The second row follows the open parking beside Port-Roulant's
 // service road in roulant.webp. Bay spacing is illustrative.
 if (name === 'Bellevaux' || name === 'roulant') {
  ctx.save();
  const east = name === 'Bellevaux';
  if (east) {
   ctx.fillRect(1427, -857, 6, 9);
   ctx.translate(1417, -850);
   ctx.rotate(-0.07);
  } else {
   ctx.translate(-1324, 673);
   ctx.rotate(-0.81);
  }
  ctx.fillRect(0, 0, east ? 25 : 60, east ? 19 : 10);
  ctx.fillStyle = '#eee';
  if (east) {
   for (let i = 1; i < 7; i++) for (const x of [0, 10, 20]) ctx.fillRect(x, i * 2.65, 5, 0.34);
  } else for (let i = 1; i < 23; i++) ctx.fillRect(i * 2.6, 0, 0.55, 5);
  ctx.restore();
 }
 markings(ctx, plan);
 // Keep the yellow stripes sharp on both devices without a colour texture.
 const circle = `
  vec2 radial=roadXZ-vec2(-1560.35,684.96);
  if(dot(radial,radial)<529.){
   float radius=length(radial);
   if(radius<4.){
    diffuseColor.a=1.;
    diffuseColor.rgb=mix(vec3(.27,.245,.21),vec3(.53,.51,.45),smoothstep(1.85,1.95,radius));
   }
   float aa=clamp(pixelSize*.45,.01,.5);
   // 54 dashes on the 9.65 m radius ring.
   float along=atan(radial.y,radial.x)*(54./6.283185);
   float dash=max(abs(radius-9.65)-.095,abs(fract(along)-.5)*(9.65*6.283185/54.)-.29);
   float white=1.-smoothstep(-aa,aa,dash);
   ${crossings
    .map(([x, z, a]) => {
     const length = Math.hypot(x + 1560.35, z - 684.96) - 10.4;
     return `{
    vec2 dir=vec2(${Math.cos(a)},${Math.sin(a)});
    vec2 p=roadXZ-vec2(${x},${z});
    float across=dot(p,vec2(-dir.y,dir.x));
    float forward=dot(p,dir);
    float edge=max(abs(forward)-1.65,abs(across)-2.68);
    float stripe=abs(mod(across+.4,.8)-.4)-.215;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.98,.67,.065),1.-smoothstep(-aa,aa,max(edge,stripe)));
    ${
     length > 5
      ? `
     float width=.56*(-forward-2.)/(${length}-2.);
     float line=max(abs(across)-width,abs(forward+(${length}+2.)*.5)-(${length}-2.)*.5);
     white=max(white,1.-smoothstep(-aa,aa,abs(line)-.085));`
      : ''
    }
   }`;
    })
    .join('')}
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.65,.63,.55),white);
  }
  if(abs(roadXZ.x+1544.)<15.&&abs(roadXZ.y-484.)<16.){
   float aa=clamp(pixelSize*.45,.01,.45);
   ${maillefer
    .map(
     ([x, z, a], i) => `{
    vec2 d=vec2(${Math.cos(a)},${Math.sin(a)});
    vec2 p=roadXZ-vec2(${x},${z});
    float u=dot(p,d),v=dot(p,vec2(-d.y,d.x));
    float edge=max(abs(u)-1.6,abs(v)-${i < 2 ? '2.78' : '2.46'});
    float bar=abs(mod(v+.38,.76)-.38)-.21;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.98,.67,.065),1.-smoothstep(-aa,aa,max(edge,bar)));
    ${
     i < 2
      ? ''
      : `
     float teeth=max(abs(v+1.29)-1.18,max(abs(u+2.43)-.26,
      abs(mod(v+.3,.6)-.3)-.43*(u+2.69)));
     float line=max(abs(v)-.075,abs(u+3.28)-1.38);
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.72,.7,.62),1.-smoothstep(-aa,aa,min(teeth,line)));`
    }
   }`
    )
    .join('')}
  }`;
 const material = sheetMaterial(
  roadMask(ctx),
  `
  float code=diffuseColor.r*255.;
  diffuseColor.a=clamp(code/112.,0.,1.);
  diffuseColor.rgb=mix(vec3(.065,.07,.067),vec3(.122,.13,.125),clamp((code-96.)/32.,0.,1.));
  float coverage=max(0.,(code-128.)/127.);
  float nearPaint=smoothstep(${phone ? '.19,.92' : '.32,.72'},coverage);
  float pixelSize=length(fwidth(roadXZ));
  float ink=mix(nearPaint,.47*coverage,smoothstep(.04,.32,pixelSize));
  // The transverse bars are faded, without the sharp white dash edges.
  if(abs(roadXZ.x-1469.5)<7.&&abs(roadXZ.y+946.)<4.)ink=coverage*1.5;
  if(coverage>.01)diffuseColor.rgb=mix(vec3(.123,.13,.125),vec3(.65,.63,.55),ink);
  ${circle}
 `
 );
 material.customProgramCacheKey = () => 'bellevaux-paint';
 // Remap the existing city-wide UVs to the street mask.
 material.map!.repeat.set(6000 / w, 5000 / h);
 material.map!.offset.set(-(x + 3000) / w, (z + h - 2500) / h);
 const sheet = new T.Mesh(terrain, material);
 // In the centre reuse the ground attributes, indexing only the cells
 // of this 4 m grid patch. The rest of the city has its own street detail.
 const {tile} = plan;
 if (tile.width / (tile.columns - 1) === 4) {
  const patch = new T.BufferGeometry(),
   indices: number[] = [],
   box = new T.Box3();
  for (const [key, a] of Object.entries(terrain.attributes)) patch.setAttribute(key, a);
  for (let j = 0; j <= h; j += 4)
   for (let i = 0; i <= w; i += 4) {
    const k = ((z + j - tile.minZ) * tile.columns + x + i - tile.minX) / 4;
    box.expandByPoint(new T.Vector3().fromBufferAttribute(terrain.attributes.position, k));
    if (j < h && i < w) indices.push(k, k + tile.columns, k + 1, k + tile.columns, k + tile.columns + 1, k + 1);
   }
  patch.setIndex(indices);
  patch.boundingSphere = box.getBoundingSphere(new T.Sphere());
  sheet.geometry = patch;
 }
 sheet.name = name + ' streets';
 sheet.receiveShadow = true;
 sheet.position.y = 0.017;
 sheet.add(walks);
 return sheet;
}

function markings(ctx: CanvasRenderingContext2D, {name, streets, openings, bounds}: Plan) {
 ctx.save();
 ctx.lineCap = 'butt';
 // A soft shoulder spans adjacent texels even on diagonal strokes.
 // Keep green and blue at the asphalt colour for the paint shader.
 function line(points: number[][]) {
  ctx.beginPath();
  for (const [x, z] of points) ctx.lineTo(x, z);
  // Widen the coverage on half-resolution phone canvases.
  ctx.lineWidth = phone ? 0.74 : 0.5;
  ctx.strokeStyle = '#a96563';
  ctx.stroke();
  ctx.lineWidth = phone ? 0.35 : 0.225;
  ctx.strokeStyle = '#ff6563';
  ctx.stroke();
 }
 if (name !== 'Bellevaux') {
  ctx.beginPath();
  ctx.rect(bounds.minX, bounds.minZ, bounds.width, bounds.depth);
  if (name === 'roulant') {
   ctx.moveTo(-1538.35, 684.96);
   ctx.arc(-1560.35, 684.96, 22, 0, Math.PI * 2);
  }
  ctx.clip('evenodd');
  const gaps = new Set(openings.map(([x, z]) => x + ',' + z));
  if (name === 'roulant') for (const [x, z] of maillefer) gaps.add(x + ',' + z);
  // Count incident legs so a way split at a bend keeps its centre line.
  const legs = new Map<string, number>();
  for (const {points, walk} of streets)
   if (walk)
    points.forEach((p, i) => {
     const key = String(p);
     legs.set(key, (legs.get(key) ?? 0) + (i && i < points.length - 1 ? 2 : 1));
    });
  for (const street of streets)
   if (street.width === 6) {
    for (const p of street.points) if ((legs.get(String(p)) ?? 0) > 2) gaps.add(String(p));
   }
  for (const gap of gaps) {
   const [x, z] = gap.split(',').map(Number);
   if (
    x < bounds.minX - 6 ||
    x > bounds.minX + bounds.width + 6 ||
    z < bounds.minZ - 6 ||
    z > bounds.minZ + bounds.depth + 6
   )
    continue;
   ctx.beginPath();
   ctx.rect(bounds.minX, bounds.minZ, bounds.width, bounds.depth);
   ctx.moveTo(x + 6, z);
   ctx.arc(x, z, 6, 0, Math.PI * 2);
   ctx.clip('evenodd');
  }
  ctx.setLineDash([2.8, 4.2]);
  for (const street of streets) if (street.width === 6) line(street.points);
  ctx.restore();
  return;
 }
 // Illustrative centre dashes on the two wider avenues. Keep the dash
 // rhythm through bends but leave junction mouths and existing bars clear.
 ctx.save();
 ctx.beginPath();
 ctx.rect(1310, -1110, 380, 280);
 for (const [x, z, r] of [
  [1469.5, -946, 8],
  [1641, -1002, 6],
  [1525, -955, 4],
  [1651, -906, 4]
 ]) {
  ctx.moveTo(x + r, z);
  ctx.arc(x, z, r, 0, Math.PI * 2);
 }
 ctx.clip('evenodd');
 ctx.setLineDash([2.8, 4.2]);
 for (const street of streets) if (street.width === 6.2) line(street.points);
 ctx.restore();
 // SWISSIMAGE shows short dashed triangles at these two junctions.
 // Fit the arms to the modelled carriageways, without assuming priority.
 function junction(corners: number[][], arms: number[][]) {
  for (const [i, p] of corners.entries()) {
   for (const q of [corners[(i + 1) % 3], arms[i]]) {
    const length = Math.hypot(p[0] - q[0], p[1] - q[1]);
    const half = length / (2 * Math.round(length / (q === arms[i] ? 2 : 1.5)));
    ctx.setLineDash([half, half]);
    ctx.lineDashOffset = -half / 2;
    line([p, q]);
   }
  }
 }
 junction(
  [
   [1482.42, -1029.3],
   [1478.9, -1025.7],
   [1485.45, -1024.4]
  ],
  [
   [1482.5, -1037],
   [1470, -1024.77],
   [1494.4, -1019.55]
  ]
 );
 junction(
  [
   [1437.6, -892.4],
   [1441.35, -885.3],
   [1444.2, -887.45]
  ],
  [
   [1431, -898.1],
   [1443.55, -876.3],
   [1453.5, -883.66]
  ]
 );
 ctx.restore();
 // Faded transverse markings visible in SWISSIMAGE.
 ctx.translate(1469.5, -946.05);
 ctx.rotate(-0.144);
 ctx.fillStyle = 'rgba(228,221,193,.66)';
 for (let i = 0; i < 8; i++) ctx.fillRect((i - 3.5) * 1.65 - 0.12, -2.85, 0.24, 5.7);
}

// The kerbs climb over 3 m from the edge of the sheet. Chemin de Chantemerle and
// the south end of Chemin de Bel-Air leave at a slant, where the kerb outside
// stops 1.1 m past the edge on one side: be at full height under its end.
export const kerbEntry = (x: number, z: number) =>
 Math.hypot(x - 1562.4, z + 1107.1) < 6 || Math.hypot(x - 1312.8, z + 925.9) < 6 ? 1.1 : 3;

// Trace the union once, including closed blocks. Keep asphalt on the right
// so the same outward normal works on both sides and around traffic islands.
function sidewalks({tile, streets, openings, name, bounds}: Plan, ctx: CanvasRenderingContext2D) {
 const ramps = [...crossings, ...maillefer];
 const {minX, minZ, width, depth} = bounds;
 const step = tile.width / (tile.columns - 1);
 const scale = 4,
  pad = 10,
  left = minX - pad,
  north = minZ - pad;
 const w = (width + 2 * pad) * scale,
  h = (depth + 2 * pad) * scale;
 const road = new Uint8Array(w * h),
  drive = new Uint8Array(w * h);
 for (const {points, width, walk} of streets) {
  for (let i = 1; i < points.length; i++) {
   const [a, b] = points[i - 1],
    [c, d] = points[i],
    dx = c - a,
    dz = d - b;
   const length2 = dx * dx + dz * dz || 1,
    far = (width / 2 + 1.01) ** 2;
   const x0 = Math.max(1, Math.floor((Math.min(a, c) - 4 - left) * scale));
   const z0 = Math.max(1, Math.floor((Math.min(b, d) - 4 - north) * scale));
   for (let j = z0; j < h - 1 && north + j / scale < Math.max(b, d) + 4; j++) {
    for (let k = x0; k < w - 1 && left + k / scale < Math.max(a, c) + 4; k++) {
     const u = left + (k + 0.5) / scale - a,
      v = north + (j + 0.5) / scale - b;
     const t = Math.max(0, Math.min(1, (u * dx + v * dz) / length2));
     const p = u - t * dx,
      q = v - t * dz;
     if (p * p + q * q > far) continue;
     const gap = Math.hypot(p, q) - width / 2,
      index = j * w + k;
     if (walk && gap <= 0) road[index] = Math.round(walk * 100);
     if (!walk && gap < 1) drive[index] = Math.max(drive[index], Math.min(1, 1 - gap) * 255);
    }
   }
  }
 }
 const next = new Map<number, number>();
 for (let i = w; i < road.length - w; i++)
  if (road[i]) {
   if (!road[i - w]) next.set(i, i + 1);
   if (!road[i + 1]) next.set(i + 1, i + 1 + w);
   if (!road[i + w]) next.set(i + 1 + w, i + w);
   if (!road[i - 1]) next.set(i + w, i);
  }
 const paving = new Pavements();
 ctx.beginPath();
 for (const start of next.keys()) {
  let loop: number[][] = [];
  let key = start;
  while (next.has(key)) {
   const i = key;
   key = next.get(i)!;
   next.delete(i);
   loop.push([
    left + (i % w) / scale,
    north + Math.floor(i / w) / scale,
    Math.max(road[i], road[i - 1], road[i - w], road[i - w - 1]) / 100
   ]);
  }
  const n = loop.length;
  if (n < 20) continue;
  // Two moving averages round the inside corners and remove grid steps.
  // A wider road has a larger turning radius.
  for (const factor of [2.9, 2.1])
   loop = loop.map(([, , walk], i) => {
    const r = Math.round(walk * factor * scale);
    let x = 0,
     z = 0,
     size = 0;
    for (let j = -r; j <= r; j++) {
     const p = loop[(i + j + n) % n];
     x += p[0];
     z += p[1];
     size += p[2];
    }
    const count = 2 * r + 1;
    return [x / count, z / count, size / count];
   });
  ctx.moveTo(loop[0][0], loop[0][1]);
  let along = 0;
  paving.breakPath();
  for (let i = 0; i <= n; i += 2) {
   const [x, z, walk] = loop[i % n];
   ctx.lineTo(x, z);
   const [a, b] = loop[(i + n - 3) % n],
    [c, d] = loop[(i + 3) % n];
   const len = Math.hypot(d - b, c - a) || 1,
    nx = (d - b) / len,
    nz = (a - c) / len;
   const edge = Math.min(x - minX, z - minZ, minX + width - x, minZ + depth - z);
   // The kerbs of the street network take over on Rue du Suchiez from here.
   const over = name === 'vauseyon' && x < -1767.9 && z > 75 && z < 82;
   if (edge < 0 || over || openings.some(([a, b, r = 4.6]) => Math.hypot(x - a, z - b) < r)) {
    paving.breakPath();
    continue;
   }
   if (i) along += Math.hypot(x - loop[i - 2][0], z - loop[i - 2][1]);
   const cut = (s: number) =>
    drive[Math.floor((z + nz * s - north) * scale) * w + Math.floor((x + nx * s - left) * scale)];
   let ramp = Math.min(crossingRamp(x, z), edge / kerbEntry(x, z));
   if (name === 'roulant')
    for (const [cx, cz, a] of ramps) {
     if (Math.hypot(x - cx, z - cz) < 5.5) {
      const along = Math.abs((x - cx) * Math.cos(a) + (z - cz) * Math.sin(a));
      ramp = Math.min(ramp, Math.max(0, along - 1.6));
     }
    }
   // Keep the ramp lip above the asphalt sheet at +17 mm.
   const lip = name === 'roulant' ? 0.032 : 0.014;
   const rise = lip + (0.12 - lip) * ramp * (1 - Math.max(cut(0), cut(walk)) / 255);
   // Follow the same diagonal as the ground triangles.
   function height(s: number) {
    const px = x + s * nx,
     pz = z + s * nz;
    const u = (px - tile.minX) / step,
     v = (pz - tile.minZ) / step;
    const col = Math.max(0, Math.min(tile.columns - 2, Math.floor(u)));
    const row = Math.max(0, Math.min(tile.rows - 2, Math.floor(v)));
    const k = row * tile.columns + col,
     f = u - col,
     g = v - row,
     H = tile.heights,
     L = tile.columns;
    const level =
     f + g < 1
      ? H[k] * (1 - f - g) + H[k + 1] * f + H[k + L] * g
      : H[k + L + 1] * (f + g - 1) + H[k + 1] * (1 - g) + H[k + L] * (1 - f);
    return level - ORIGIN[2];
   }
   const level = height(0);
   paving.add(x, level, z, along, nx * walk, nz * walk, rise, Math.min(0, height(walk) - level) - 0.12);
  }
  ctx.closePath();
 }
 const mesh = paving.mesh();
 mesh.name = name + ' pavements';
 return mesh;
}

import {roadCanvas} from '../app/phone';
import {floatNormals} from '../rendering/vertexStorage';
import * as T from 'three';
import {sampleHeight, type Geography} from '../data/geography';
import {finishSheet} from '../places/shared/ground';
import {releaseImageAfterUpload} from '../rendering/releaseCopies';
import lanes from './lanes.json';
import {walkWidth} from './paths';
import {prebarreauPathClear} from './prebarreauPath';
import {hotelJunction} from '../places/hotelrue-place';
import {centreSurfaces} from './centralRoads';
import {type Kit, iron, cream} from '../places/shared/kit';

export function stopSigns(k: Kit) {
 for (const [x, z, yaw] of [
  [-246.53, -233.2, 0.39],
  [-235.66, -226.16, 3.53],
  [-109.43, -329.47, 0.56],
  [-104.2, -319.31, 3.7]
 ]) {
  k.at([x, k.height(x, z), z], yaw, () => {
   k.post([0, 1.52, 0], 0.055, 0.049, 3.09, iron, 8);
   k.box([0, 2.851, 0], [0.752, 0.666, 0.117], 0xe5c141);
   k.box([0, 1.522, 0], [0.517, 0.754, 0.108], cream);
   for (const side of [-1, 1]) {
    k.box([0, 2.906, 0.065 * side], [0.575, 0.31, 0.036], 0x384b57);
    for (let i = -1; i <= 1; i++) k.box([i * 0.166, 2.929, 0.091 * side], [0.127, 0.119, 0.032], cream);
    for (let i = 0; i < 6; i++) k.box([0, 1.74 - i * 0.081, 0.068 * side], [0.365, 0.021, 0.027], 0x6a7173);
   }
  });
 }
}

// Composite connected roads in paint order on the same four-metre diagonal
// grid as the terrain. Every way belongs to exactly one pavement layer.
function streetDistrict(
 g: Geography,
 name: string,
 left: number,
 north: number,
 w: number,
 h: number,
 lanes: number[],
 paths: number[],
 crossings: number[],
 aprons = false
) {
 const {canvas, ctx: c} = roadCanvas(w * 5, h * 5, 5, -left * 5, -north * 5);
 const selected = g.roads.filter(
  r => r.id && [lanes, paths, crossings].some(set => set.includes(r.id!)) && !g.surfaceAreaIds?.has(r.id)
 );
 for (const r of selected) g.surfaceAreaIds?.add(r.id!);
 function stroke(ids: number[], width: number, colour: string, dash: number[] = []) {
  c.lineJoin = 'round';
  c.lineCap = dash.length ? 'butt' : 'round';
  c.setLineDash(dash);
  c.lineWidth = width;
  c.strokeStyle = colour;
  for (const road of selected)
   if (ids.includes(road.id!)) {
    c.beginPath();
    // At Bercles the bank starts just north of the mapped axis. Keep
    // the carriageway on the surveyed shelf, below the separate walk.
    if (road.id === 31130852 && width < 8) {
     if (width > 1) c.lineWidth = width - 1.6;
     for (const [x, z] of road.points.slice(0, 4)) c.lineTo(x, z);
     c.lineTo(50, -290.6);
     c.lineTo(9.3, -307);
     c.lineTo(-25.45, -319.76);
     c.lineTo(-43.7, -327.74);
    } else for (const [x, z] of road.points) c.lineTo(x, z);
    c.stroke();
    c.lineWidth = width;
   }
 }
 stroke(lanes, 11.36, '#afa89b');
 stroke(paths, 2.31, '#bcb5a6');
 // Fill the two angled joins behind the Écluse kerb before painting asphalt.
 if (aprons) {
  c.fillStyle = '#b6ab99';
  c.fillRect(-104, -326, 13, 10);
  c.fillRect(-63, -332, 18, 12);
 }
 stroke(lanes, 7.84, '#e0d6c3');
 stroke(lanes, 7.23, '#494e50');
 stroke(lanes, 6.63, '#666968');
 // Close the triangular gap under the skew end of the Oratoire strip.
 // The corners follow its 4.2 m cross section and the Bercles tangent.
 const bercles = lanes.includes(31130852);
 if (bercles) {
  c.fillStyle = '#666968';
  c.beginPath();
  c.moveTo(8.3, -306.3);
  c.lineTo(14.15, -304.1);
  c.lineTo(10.7, -302.3);
  c.closePath();
  c.fill();
 }
 stroke(lanes, 0.198, '#e7e1d1', [3.1, 4.82]);
 // Clear the lane divider through the intersection and under the paint.
 c.fillStyle = '#666968';
 if (bercles) {
  c.beginPath();
  c.arc(9.3, -307, 2.75, 0, Math.PI * 2);
  c.fill();
 }
 for (const road of selected)
  if (lanes.includes(road.id!)) {
   for (const [x, z] of [road.points[0], road.points.at(-1)!]) {
    c.beginPath();
    c.arc(x, z, 3.32, 0, Math.PI * 2);
    c.fill();
   }
  }
 c.lineWidth = 3.29;
 c.lineCap = 'butt';
 c.strokeStyle = '#ebc650';
 c.setLineDash([0.54, 0.58]);
 for (const r of selected)
  if (crossings.includes(r.id!)) {
   const [x, z] = r.points[Math.floor(r.points.length / 2)];
   c.beginPath();
   for (const [u, v] of [r.points[0], r.points.at(-1)!]) {
    const t = Math.min(1, 3.87 / Math.hypot(u - x, v - z));
    c.lineTo(x + (u - x) * t, z + (v - z) * t);
   }
   c.stroke();
  }
 // Stop the round cap of the Prébarreau bridge inside the tunnel.
 if (aprons) {
  c.save();
  c.translate(-342.87, -144.1);
  c.rotate(-0.188);
  // Blend the third lane into the junction instead of ending it square.
  const approach = (w: number, tip: number) => {
   c.beginPath();
   c.moveTo(-w, 0);
   c.lineTo(w, 0);
   c.lineTo(w, -14);
   c.lineTo(tip, -23);
   c.lineTo(-tip, -23);
   c.lineTo(-w, -14);
   c.fill();
  };
  c.fillStyle = '#bcb5a6';
  approach(6.95, 5.68);
  c.fillStyle = '#666968';
  approach(5.25, 3.32);
  c.fillStyle = '#e7e1d1';
  for (const u of [1.56, 1.82]) c.fillRect(u, -14, 0.13, 14);
  for (const d of [-10, -3]) c.fillRect(-1.83, d, 0.16, 3);
  c.clearRect(-7, 0, 14, 7);
  c.restore();
  prebarreauPathClear(c);
 }
 return mappedSheet(g, canvas, name, left, north, w, h, 4, left, north, w, h, bercles ? bankEdge : '');
}

// The 20 cm canvas pixels stretch up the steep Bercles bank. Resolve the
// edge in world metres along the same two tangents as the asphalt above.
// Pull it in where the ground rises above the local centreline fit.
// Only the paint moves, leaving the surveyed vertices in place.
const bankEdge = `
{
 vec2 q=roadXZ-vec2(9.3,-307.);
 float y=cameraPosition.y-dot(viewMatrix[1].xyz,vViewPosition);
 float distanceToLine=dot(q,q.x<0.?vec2(.3447,-.9387):vec2(.3737,-.9275));
 float bank=distanceToLine+.45*clamp(y-(13.809+.08312*roadXZ.x),0.,1.9);
 float aa=clamp(fwidth(bank)*.55,.01,.24);
 if(abs(q.x+2.)<32.&&abs(distanceToLine-2.8)<1.8){
  float edge=smoothstep(2.54-aa,3.08+aa,bank);
  vec3 border=mix(vec3(.255,.245,.22),vec3(.43,.39,.32),smoothstep(2.9-aa,4.+aa,bank));
  vec3 road=vec3(.133,.141,.15);
  float fade=(1.-smoothstep(28.,32.,abs(q.x+2.)))*(1.-smoothstep(1.25,1.8,abs(distanceToLine-2.8)));
  diffuseColor.rgb=mix(diffuseColor.rgb,mix(road,border,edge),fade);
 }
}`;
export function terreaux(g: Geography) {
 return streetDistrict(
  g,
  'Terreaux and station approach',
  -62,
  -534,
  388,
  // End at z = −182, where the Hôtel-de-Ville sheet takes over at the zebra.
  352,
  [26202777, 26202778, 31130852, 35681660, 46734952, 46734953, 839313330],
  // Draw the Oratoire footway under the apron rather than through the zebra.
  [129994885, 1149092671, 1149092672, 1149092673, 1149101058, 1149417968, 1314736917, 1539025063],
  [1314736919, 1314736920, 1314736921, 1314736922, 1314736923]
 );
}

export function ecluse(g: Geography) {
 return streetDistrict(
  g,
  'Prébarreau and Écluse',
  -418,
  -358,
  396,
  236,
  [
   48050663, 1481584698, 954240279, 43985771, 43985773, 865754596, 36771106, 36771107, 248965066, 43985772, 593173823,
   865754589, 865754590, 43985774
  ],
  [],
  [865754567, 1489776457],
  true
 );
}

// Mapped lane counts, with -1 for crossing ways. Other widths are estimates.
// Draw curb, asphalt and paint in successive passes so connected ways share
// their junctions. Match the survey grid's diagonals to prevent floating roads.
export function centralStreets(g: Geography) {
 for (const id of centreSurfaces) g.surfaceAreaIds?.add(id);
 const selected = g.roads.filter(
  r =>
   r.id &&
   !g.surfaceAreaIds?.has(r.id) &&
   (!r.tunnel || r.tunnel === 'no') &&
   (!r.bridge || r.bridge === 'no') &&
   r.points.every(([x, z]) => 75 < x && x < 645 && -250 < z && z < 100) &&
   r.kind !== 'steps'
 );
 const {canvas, ctx} = roadCanvas(3600, 2250, 6, -360, 1560);
 const paths = selected.map(r => {
  // The two service lanes keep their painted shoulders. The network
  // supplies the surveyed running surface above the steep bank.
  if (r.id !== 37299405 && r.id !== 113470165) g.surfaceAreaIds?.add(r.id!);
  const count = (lanes as Record<number, number>)[r.id!] ?? 0;
  const walk = /footway|cycleway|pedestrian/.test(r.kind);
  const stone = walkWidth(r);
  const width = stone
   ? 2 * stone
   : walk
     ? r.kind === 'pedestrian'
      ? 5.6
      : 2.3
     : count > 0
       ? count * 3.22 + 0.45
       : r.kind === 'service'
         ? 4.1
         : r.kind === 'residential'
           ? 5.9
           : 7.5;
  // The quays below the walls draw their own lanes (portEast.ts).
  const points = r.id === 113470165 ? r.points.slice(0, 4) : r.id === 1125608205 ? r.points.slice(0, 2) : r.points;
  return {id: r.id, points, width, count, walk, stone};
 });
 function line(points: number[][], w: number, c: string, offset = 0) {
  ctx.lineWidth = w;
  ctx.strokeStyle = c;
  ctx.beginPath();
  points.forEach(([x, z], i) => {
   const a = points[Math.max(i - 1, 0)],
    b = points[Math.min(i + 1, points.length - 1)];
   const angle = Math.atan2(b[1] - a[1], b[0] - a[0]);
   ctx.lineTo(x - offset * Math.sin(angle), z + offset * Math.cos(angle));
  });
  ctx.stroke();
 }
 ctx.lineJoin = 'round';
 ctx.lineCap = 'round';
 for (const {points, width, walk, stone} of paths)
  line(points, width + (walk ? 0.18 : 4.6), stone ? '#b6ab99' : '#999389');
 // Contiguous forecourt and traffic apron visible on SWISSIMAGE.
 function fill(points: number[][], c: string) {
  ctx.beginPath();
  for (const [x, z] of points) ctx.lineTo(x, z);
  ctx.closePath();
  ctx.fillStyle = c;
  ctx.fill();
 }
 fill(
  [
   [203, -67],
   [215, -71],
   [241, -75],
   [255, -51],
   [263, -34],
   [224, -3],
   [194, 23],
   [174, 29],
   [189, 1],
   [207, -20]
  ],
  '#999389'
 );
 for (const {points, width, walk} of paths) if (!walk) line(points, width + 0.47, '#d3cdbb');
 for (const {points, width, walk} of paths) if (!walk) line(points, width, '#626568');
 fill(
  [
   [211, -70],
   [229, -71],
   [245, -63],
   [238, -42],
   [219, -6],
   [194, 20],
   [176, 29],
   [185, 10],
   [211, -24]
  ],
  '#626568'
 );
 ctx.lineCap = 'butt';
 ctx.setLineDash([3, 4.3]);
 for (const {points, width, count} of paths) {
  for (let i = 1; i < count; i++) line(points, 0.16, '#e6e1d1', width * (i / count - 0.5));
 }
 // Keep the turning zone clear of intersecting lane dividers.
 fill(
  [
   [215, -61],
   [230, -67],
   [237, -58],
   [231, -49],
   [214, -52]
  ],
  '#626568'
 );
 ctx.setLineDash([0.57, 0.53]);
 for (const {id, points, count} of paths) {
  if (count !== -1) continue;
  // Five complete bars inside the 5.9 m carriageway, normal to its axis.
  // Only the paint is clipped. The footway continues across both kerbs.
  if (id === 1288320595)
   line(
    [
     [383.0, -188.29],
     [378.8, -185.43]
    ],
    3.45,
    '#efca52'
   );
  // Leave a break before the angled crossing on the Numa-Droz apron.
  else if (id === 57830177)
   line(
    [
     [215.1, -49.99],
     [209.97, -49.42]
    ],
    3.45,
    '#efca52'
   );
  else line(points, 3.45, '#efca52');
 }
 ctx.setLineDash([]);
 for (const [a, b, c, d] of [
  [209, -54, 223, -67],
  [216, -51, 239, -42]
 ]) {
  ctx.setLineDash([0.52, 0.54]);
  line(
   [
    [a, b],
    [c, d]
   ],
   3.55,
   '#edcb58'
  );
 }
 hotelJunction(ctx);
 return mappedSheet(g, canvas, 'Central streets and crossings', 58, -262, 608, 376, 4, 60, -260, 600, 375);
}

export function sheetMaterial(source: HTMLCanvasElement | T.DataTexture, paint = '') {
 const map = source instanceof T.DataTexture ? source : new T.CanvasTexture(source);
 if (map instanceof T.CanvasTexture) map.colorSpace = T.SRGBColorSpace;
 releaseImageAfterUpload(map);
 map.anisotropy = 8;
 const mat = new T.MeshStandardMaterial({
  map,
  roughness: 0.93,
  alphaTest: 0.43,
  polygonOffset: true,
  polygonOffsetFactor: -1,
  polygonOffsetUnits: -1
 });
 finishSheet(mat, paint);
 return mat;
}

// Match the vertices and triangle diagonals of the underlying elevation grid.
export function mappedSheet(
 g: Geography,
 canvas: HTMLCanvasElement,
 name: string,
 left: number,
 north: number,
 width: number,
 depth: number,
 step: number,
 u = left,
 v = north,
 w = width,
 h = depth,
 paint = ''
) {
 const mat = sheetMaterial(canvas, paint);
 if (paint) mat.customProgramCacheKey = () => paint;
 const geo = new T.PlaneGeometry(width, depth, width / step, depth / step);
 geo.rotateX(-Math.PI / 2);
 const p = geo.attributes.position,
  uv = geo.attributes.uv;
 for (let i = 0; i < p.count; i++) {
  const x = p.getX(i) + left + width / 2,
   z = p.getZ(i) + north + depth / 2;
  p.setXYZ(i, x, sampleHeight(g, x, z, true) + 0.017, z);
  uv.setXY(i, (x - u) / w, 1 - (z - v) / h);
 }
 floatNormals(geo);
 const mesh = new T.Mesh(geo, mat);
 mesh.name = name;
 mesh.receiveShadow = true;
 return mesh;
}

// Keep the original survey and routing nodes. Only shorten the rendered
// pavement on approaches where the asphalt belongs to another sheet.
export function pavingPlan(g: Geography) {
 const roads = g.roads.map(r => {
  // The eastern return of Donjon crosses three sharp folds between
  // the longer paving rows. Keep a station at each crest.
  if (r.id === 43138813) {
   const points = r.points.slice();
   points.splice(10, 0, [-198.77, -233.31]);
   points.splice(9, 0, [-200.91, -213.39]);
   points.splice(8, 0, [-211.04, -207.39]);
   return {...r, points, width: 2};
  }
  // Stop the hillside path at the outside edge of the Serre bend.
  if (r.id === 32522230) return {...r, points: [r.points[0], [372.75, -479.04]], width: 2};
  // Keep the two-metre walks on Léopold-Robert, Recorbe, Immobilière,
  // Donjon, Max-Meuron and Chèvres. An explicit width samples the crest
  // across each path as well as along it.
  if (
   r.kind === 'footway' &&
   [373752986, 33282434, 1237788727, 1237788728, 1095297780, 114540669, 32018573, 111648395].includes(r.id!)
  )
   return {...r, width: 2};
  // The last leg of Rue du Château already has a continuous sett apron.
  if (r.id === 26480453) return {...r, points: r.points.slice(0, -1)};
  return r.pavingEnd ? {...r, points: [...r.points.slice(0, -1), r.pavingEnd]} : r;
 });
 return {...g, roads};
}

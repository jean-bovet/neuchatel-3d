import {groundCover} from './green';
import {castleStairLimestone, hochbergRubble} from '../rendering/hochbergFinishes';
import {cityData, cityJson} from '../data/cityData';
import * as THREE from 'three';
import {sampleGrid, type Geography, type TerrainGrid} from '../data/geography';
import {hillGround} from './hillGround';
import {groundLight, lampsOn} from '../rendering/hillLight';
import {
 chateauStairSurface,
 fitChateauStairs,
 flightPath,
 section,
 treadLevel,
 type HillFlight,
 type StairSection
} from './chateauStairs';
import {stairCafeFloor} from '../places/stairCafeLayout';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {releaseImageAfterUpload} from '../rendering/releaseCopies';
import {donjonGrade} from '../roads/donjonPass';
import type {District} from './district';
import {collegialeClear} from '../roads/collegialePass';
import {gradeHochberg, hochbergTerraces, loadHochbergTerraces, onHochberg} from './hochbergTerraces';

type Path = number[][];
interface Hill extends TerrainGrid {
 replaced: number[];
 walls: {id: number; points: Path}[];
 flights: HillFlight[];
 // Each point is east, south, width and level.
 landings: {points: Path; plain?: number}[];
 curbs: Path[];
 retainingEdge: Path;
}
const V = THREE.Vector3;

type HangingLantern = {wall: THREE.Vector3; shade: THREE.Vector3};
function hangingLanterns(flights: Map<number, StairSection[]>): HangingLantern[] {
 // Distances behind the stair edge to the surveyed façade at bracket height.
 return [
  [27358278, 24, 0.42],
  [27358278, 46, 0.46],
  [498101388, 8, 0.4],
  [498101388, 28, 0.41]
 ].flatMap(([id, i, reach]) => {
  const row = flights.get(id)?.[i];
  if (!row) return [];
  const outward = row.houses.clone().sub(row.rampart).normalize();
  return [
   {
    wall: row.houses.clone().addScaledVector(outward, reach),
    shade: row.rampart.clone().lerp(row.houses, 0.64)
   }
  ];
 });
}

function construction(data: Hill, fitted: Map<number, StairSection[]>, lanterns: HangingLantern[]) {
 const positions: number[] = [],
  colors: number[] = [],
  stairCoords: number[] = [];
 const rock = new THREE.Color(0xb19d7e),
  cap = new THREE.Color(0xd2c4aa);
 const riser = new THREE.Color(0x877966),
  iron = new THREE.Color(0x353632);
 const tread = new THREE.Color(0xb0a692),
  sett = new THREE.Color(0xa39d90);
 const wornTread = new THREE.Color(0x929083),
  wornRiser = new THREE.Color(0x807b6e),
  wornEdge = new THREE.Color(0x9d978c);
 function quad(a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3, color: THREE.Color, tread = -1) {
  const across = b.clone().sub(a).setY(0).normalize(),
   along = d.clone().sub(a).setY(0).normalize();
  const centre = a.clone().lerp(b, 0.5);
  for (const p of [a, b, c, a, c, d]) {
   positions.push(p.x, p.y, p.z);
   colors.push(color.r, color.g, color.b);
   stairCoords.push(p.dot(across) - centre.dot(across), p.dot(along) - a.dot(along), tread);
  }
 }
 // Continuous top with capped vertical sides. Offsets are measured from the
 // path centreline, elevations at each end can be different.
 function slab(
  path: THREE.Vector3[],
  i: number,
  width: number,
  y0: number,
  y1: number,
  depth: number,
  top: THREE.Color,
  side = top,
  offset = 0,
  // A landing can narrow from one end to the other.
  width1 = width,
  offset1 = offset,
  tread = -1
 ) {
  const a = section(path, i, offset - width / 2).setY(y0),
   b = section(path, i, offset + width / 2).setY(y0);
  const c = section(path, i + 1, offset1 + width1 / 2).setY(y1),
   d = section(path, i + 1, offset1 - width1 / 2).setY(y1);
  block(a, b, c, d, depth, top, side, tread);
 }
 function block(
  a: THREE.Vector3,
  b: THREE.Vector3,
  c: THREE.Vector3,
  d: THREE.Vector3,
  depth: number,
  top: THREE.Color,
  side: THREE.Color,
  tread = -1
 ) {
  const ring = [a, b, c, d],
   bottom = ring.map(p => p.clone().setY(p.y - depth));
  quad(a, b, c, d, top, tread);
  for (let k = 0; k < 4; k++) {
   const next = (k + 1) % 4;
   quad(ring[next], ring[k], bottom[k], bottom[next], side);
  }
  quad(bottom[3], bottom[2], bottom[1], bottom[0], side);
 }
 // Round forged bars replace the box sections on the upper Château flight.
 function roundBar(a: THREE.Vector3, b: THREE.Vector3, radius: number) {
  const axis = b.clone().sub(a).normalize();
  const radial = new V(1, 0, 0).cross(axis).normalize().multiplyScalar(radius);
  for (let j = 0; j < 8; j++) {
   const u = radial.clone().applyAxisAngle(axis, (j * Math.PI) / 4);
   const v = radial.clone().applyAxisAngle(axis, ((j + 1) * Math.PI) / 4);
   quad(a.clone().add(u), a.clone().add(v), b.clone().add(v), b.clone().add(u), iron);
  }
 }
 function route(points: Path) {
  return points.map(([x, z]) => new V(x, sampleGrid(data, x, z), z));
 }
 for (const curb of data.curbs) {
  const path = route(curb);
  const lift = (p: THREE.Vector3) => {
   // Continuous paving and a flush dressed kerb are drawn by hillGround.
   if (p.x > -140 && p.x < -123 && p.z > -176.5 && p.z < -145.2)
    return (
     0.105 *
     Math.max(1 - THREE.MathUtils.smoothstep(p.z, -176.5, -174.8), THREE.MathUtils.smoothstep(p.z, -146.8, -145.2))
    );
   // Taper the Chateau kerbs into the shared paving at the fountain.
   if (p.x > -95 && p.x < -77.7 && p.z > -148 && p.z < -137.5)
    return 0.105 * (1 - THREE.MathUtils.smoothstep(p.x, -92.5, -87));
   return 0.105;
  };
  for (let i = 0; i < path.length - 1; i++) {
   const a = path[i],
    b = path[i + 1];
   const left = lift(a),
    right = lift(b);
   // Leave the passage beneath the castle gate and the fountain crossing open.
   if (
    Math.max(left, right) > 0.006 &&
    !stairCafeFloor(a.x + 0.22, a.z) &&
    !collegialeClear((a.x + b.x) / 2, (a.z + b.z) / 2)
   )
    slab(path, i, 0.23, a.y + left, b.y + right, 0.32, cap, rock);
  }
 }
 for (const wall of data.walls) {
  const path = route(wall.points);
  for (let i = 0; i < path.length - 1; i++) {
   const y0 = path[i].y + 0.84,
    y1 = path[i + 1].y + 0.84;
   slab(path, i, 0.44, y0, y1, 3.6, rock);
   // M16-inspired continuous dressed coping with an overhanging shoulder.
   slab(path, i, 0.57, y0 + 0.12, y1 + 0.12, 0.15, cap);
   slab(path, i, 0.49, y0 + 0.158, y1 + 0.158, 0.044, cap);
  }
 }
 for (const f of data.flights) {
  // The final mapped way is the sloping footway from the last tread to
  // the fountain junction. It follows the surveyed ground below the stairs.
  if (f.id === 1436510440) continue;
  const rows = fitted.get(f.id);
  if (rows) {
   if (f.id === 27358278) {
    const [a, b] = rows;
    const top = treadLevel(a, b);
    const towardStreet = a.rampart.clone().sub(b.rampart).setY(0).normalize();
    const left = a.rampart.clone().setY(top);
    const right = a.houses.clone().setY(top);
    const approach = (p: THREE.Vector3) => {
     const q = p.clone().addScaledVector(towardStreet, 0.43);
     return q.setY(THREE.MathUtils.clamp(sampleGrid(data, q.x, q.z), top - 0.12, top + 0.045) + 0.012);
    };
    block(approach(left), approach(right), right, left, 0.11, wornTread, rock);
   }
   for (let i = 0; i < rows.length - 1; i++) {
    const a = rows[i],
     b = rows[i + 1];
    const level = treadLevel(a, b);
    const l = a.rampart.clone().setY(level),
     r = a.houses.clone().setY(level),
     nextR = b.houses.clone().setY(level),
     nextL = b.rampart.clone().setY(level);
    block(l, r, nextR, nextL, 0.63, wornTread, wornRiser, i);
    // The nosing sits just above the leading edge of the stone tread.
    block(
     nextL
      .clone()
      .lerp(l, 0.081)
      .setY(level + 0.006),
     nextR
      .clone()
      .lerp(r, 0.081)
      .setY(level + 0.006),
     nextR.clone().setY(level + 0.006),
     nextL.clone().setY(level + 0.006),
     0.038,
     wornEdge,
     wornRiser
    );
    for (const edge of ['rampart', 'houses'] as const) {
     const aa = a[edge],
      bb = b[edge];
     const lengthA = a.rampart.distanceTo(a.houses),
      lengthB = b.rampart.distanceTo(b.houses);
     const inward = edge === 'rampart' ? 'houses' : 'rampart';
     const borderA = aa
      .clone()
      .lerp(a[inward], 0.085 / lengthA)
      .setY(aa.y + 0.225);
     const borderB = bb
      .clone()
      .lerp(b[inward], 0.085 / lengthB)
      .setY(bb.y + 0.225);
     const rimA = aa.clone().setY(aa.y + 0.225),
      rimB = bb.clone().setY(bb.y + 0.225);
     if (edge === 'rampart') block(rimA, borderA, borderB, rimB, 0.82, cap, rock);
     else block(borderA, rimA, rimB, borderB, 0.82, cap, rock);
     if (!f.rail) continue;
     const from = borderA.clone().lerp(rimA, 0.67),
      to = borderB.clone().lerp(rimB, 0.67);
     roundBar(from.clone().setY(aa.y + 1.01), to.clone().setY(bb.y + 1.01), 0.023);
     const bars =
      f.id === 498101389
       ? Number(i % 2 === 0)
       : edge === 'houses' && f.id === 27358278 && i < 10
         ? 4
         : Number(i % 3 === 0);
     for (let j = 0; j < bars; j++) {
      const p = from.clone().lerp(to, j / bars);
      roundBar(p, p.clone().add(new V(0, 0.785, 0)), bars === 4 ? 0.012 : 0.018);
     }
     if (i === rows.length - 2) roundBar(to, to.clone().setY(bb.y + 1.01), 0.018);
    }
   }
   continue;
  }
  const path = flightPath(f);
  for (let i = 0; i < f.count; i++) {
   const a = path[i],
    b = path[i + 1];
   // Imported stair treads take precedence at the direct overlap.
   if (onHochberg(a.x, a.z) && onHochberg(b.x, b.z)) continue;
   const level = Math.max(a.y, b.y) + 0.035;
   slab(path, i, f.width, level, level, 0.57, tread, riser);
   const lead = a.y > b.y ? b : a,
    back = lead === a ? b : a;
   const lip = [lead, lead.clone().lerp(back, 0.144)];
   slab(lip, 0, f.width - 0.06, level + 0.012, level + 0.012, 0.058, cap);
   for (const side of [-1, 1]) {
    const offset = side * (f.width / 2 - 0.09);
    slab(path, i, 0.22, a.y + 0.22, b.y + 0.22, 0.85, rock, rock, offset);
    // M15 coping caps follow the pitch without blocking the measured tread.
    slab(path, i, 0.24, a.y + 0.265, b.y + 0.265, 0.065, cap, rock, offset);
    if (!f.rail) continue;
    slab(path, i, 0.055, a.y + 1.03, b.y + 1.03, 0.065, iron, iron, offset);
    for (const j of [i, i + 1]) {
     if (j === i ? i % 3 !== 0 : j !== f.count) continue;
     const p = section(path, j, offset);
     slab(
      [p.clone().add(new V(-0.0275, 0, 0)), p.clone().add(new V(0.0275, 0, 0))],
      0,
      0.055,
      p.y + 1.01,
      p.y + 1.01,
      0.87,
      iron
     );
    }
   }
  }
 }
 // Sett landings between the flights of the Escalier du Château, with the
 // same low side walls. Each end runs 0.4 m under the next tread, a hair
 // lower, to close the wedge where the stair bends. A plain one is the
 // sloping sett ramp beside the steps, with no side walls.
 for (const {points, plain} of data.landings) {
  const path = points.map(([x, z, , y]) => new V(x, y, z));
  if (!plain)
   for (const [end, next] of [
    [0, 1],
    [path.length - 1, path.length - 2]
   ])
    path[end].add(path[end].clone().sub(path[next]).setY(0).setLength(0.4));
  for (let i = 0; i < path.length - 1; i++) {
   const w0 = points[i][2],
    w1 = points[i + 1][2],
    y0 = path[i].y,
    y1 = path[i + 1].y;
   slab(path, i, w0, y0 + 0.03, y1 + 0.03, 0.57, sett, riser, 0, w1);
   if (plain) continue;
   for (const side of [-1, 1]) {
    const o0 = side * (w0 / 2 - 0.09),
     o1 = side * (w1 / 2 - 0.09);
    slab(path, i, 0.22, y0 + 0.22, y1 + 0.22, 0.85, rock, rock, o0, 0.22, o1);
    slab(path, i, 0.24, y0 + 0.265, y1 + 0.265, 0.065, cap, rock, o0, 0.24, o1);
   }
  }
 }
 // The iron brackets curve back to wall plates. Each lantern hangs freely
 // over the passage, with the body and four panes beneath the arm.
 const panes: THREE.BufferGeometry[] = [];
 for (const {wall, shade} of lanterns) {
  const arm = wall
   .clone()
   .lerp(shade, 0.47)
   .setY(shade.y + 3.96);
  const mount = wall.clone().setY(shade.y + 3.72);
  const tip = shade.clone().setY(shade.y + 3.91);
  roundBar(mount, arm, 0.027);
  roundBar(arm, tip, 0.025);
  roundBar(mount.clone().add(new V(0, -0.23, 0)), mount.clone().add(new V(0, 0.18, 0)), 0.053);
  roundBar(tip, tip.clone().setY(shade.y + 3.51), 0.015);
  const corners = (y: number, r: number) =>
   [
    [-r, -r],
    [r, -r],
    [r, r],
    [-r, r]
   ].map(([x, z]) => new V(shade.x + x, shade.y + y, shade.z + z));
  const roof = corners(3.46, 0.22),
   top = corners(3.57, 0.05),
   base = corners(3.1, 0.114);
  for (let i = 0; i < 4; i++) {
   const j = (i + 1) % 4;
   quad(roof[i], roof[j], top[j], top[i], iron);
   roundBar(roof[i], base[i], 0.014);
   roundBar(base[i], base[j], 0.021);
  }
  panes.push(
   new THREE.CylinderGeometry(0.245, 0.145, 0.34, 4).rotateY(Math.PI / 4).translate(shade.x, shade.y + 3.28, shade.z)
  );
 }
 const geometry = new THREE.BufferGeometry();
 geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
 geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
 geometry.setAttribute('aStair', new THREE.Float32BufferAttribute(stairCoords, 3));
 geometry.computeVertexNormals();
 const material = new THREE.MeshStandardMaterial({vertexColors: true, roughness: 0.88, side: THREE.DoubleSide});
 material.shadowSide = THREE.BackSide;
 material.onBeforeCompile = s => {
  s.vertexShader = s.vertexShader
   .replace('#include <common>', '#include <common>\nattribute vec3 aStair;varying vec3 vStair;varying vec3 vBlock;')
   .replace('#include <begin_vertex>', '#include <begin_vertex>\nvBlock=position;vStair=aStair;');
  s.fragmentShader =
   groundCover +
   hochbergRubble +
   castleStairLimestone +
   s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vStair;varying vec3 vBlock;').replace(
    '#include <color_fragment>',
    `#include <color_fragment>
   vec3 n=normalize(cross(dFdx(vBlock),dFdy(vBlock)));
   vec2 uv=abs(n.y)>.7?vBlock.xz:vec2(dot(vBlock.xz,normalize(vec2(-n.z,n.x)+.00001)),vBlock.y);
   float masonry=smoothstep(.10,.27,diffuseColor.r);
   if(vStair.z>=0.) diffuseColor.rgb=castleStairStone(diffuseColor.rgb,vStair,length(fwidth(vStair.xy)));
   else diffuseColor.rgb=mix(diffuseColor.rgb,hochbergRubble(diffuseColor.rgb,uv,vBlock.xz),masonry);

   `
   );
 };
 const mesh = new THREE.Mesh(geometry, material);
 mesh.name = 'Steps, rails, curbs and walls';
 mesh.castShadow = mesh.receiveShadow = true;
 const group = new THREE.Group();
 group.add(mesh);
 if (panes.length) {
  const glass = new THREE.MeshStandardMaterial({color: 0xc9b98f, roughness: 0.45});
  glass.onBeforeCompile = shader => {
   shader.uniforms.uLamps = lampsOn;
   shader.fragmentShader =
    'uniform float uLamps;\n' +
    shader.fragmentShader.replace(
     '#include <emissivemap_fragment>',
     '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vec3(1.,.55,.22)*uLamps*4.4;'
    );
  };
  const lanterns = new THREE.Mesh(mergeGeometries(panes), glass);
  lanterns.name = 'Hanging Château stair lanterns';
  group.add(lanterns);
  panes.forEach(p => p.dispose());
 }
 return group;
}

// The PNG stores material IDs. Decode a strip at a time so extracting
// the red channel never requires a second full-size RGBA canvas.
async function hillPaving() {
 const image = await new THREE.ImageLoader().loadAsync('/data/hill-paving.png');
 const {width, height} = image;
 const ids = new Uint8Array(width * height);
 const canvas = document.createElement('canvas');
 canvas.width = width;
 canvas.height = 128;
 const ctx = canvas.getContext('2d', {willReadFrequently: true});
 if (!ctx) throw Error('Cannot read hill paving');
 for (let y = 0; y < height; y += canvas.height) {
  const h = Math.min(canvas.height, height - y);
  ctx.drawImage(image, 0, y, width, h, 0, 0, width, h);
  const pixels = ctx.getImageData(0, 0, width, h).data;
  for (let i = 0; i < width * h; i++) ids[y * width + i] = pixels[i * 4];
 }
 canvas.width = 0;
 return releaseImageAfterUpload(new THREE.DataTexture(ids, width, height, THREE.RedFormat));
}

export function loadHill() {
 return Promise.all([
  cityJson<Hill>('/data/hill.json'),
  cityData('/data/hill-heights.bin').then(r => r.arrayBuffer()),
  hillPaving(),
  loadHochbergTerraces()
 ]);
}
export function prepareHill(
 g: Geography,
 district: District,
 [data, buffer, map]: Awaited<ReturnType<typeof loadHill>>
) {
 if (buffer.byteLength !== data.columns * data.rows * 2) throw Error('Incomplete hill elevations');
 data.heights = Array.from(new Uint16Array(buffer), y => 429 + y / 1000);
 // Seat the mapped footway on a smooth profile through the measured levels.
 // The surrounding forecourt fades back to the original terrain within 2 m.
 for (let z = -148; z <= -144.5; z += 0.5) {
  const progress = THREE.MathUtils.clamp((z + 147.95) / 3.68, 0, 1);
  const level = THREE.MathUtils.lerp(20.494, 19.856, progress);
  const center = THREE.MathUtils.lerp(-80.42, -80.94, progress);
  for (let x = -82.5; x <= -78.5; x += 0.5) {
   const weight = 1 - THREE.MathUtils.smoothstep(Math.abs(x - center), 0.9, 1.95);
   const i =
    Math.round(((z - data.minZ) / data.depth) * (data.rows - 1)) * data.columns +
    Math.round(((x - data.minX) / data.width) * (data.columns - 1));
   data.heights[i] = THREE.MathUtils.lerp(data.heights[i], 429 + level, weight);
  }
 }
 donjonGrade(data);
 gradeHochberg(data, district);
 for (let i = 0; i < 8; i++) {
  district.shrubs.push([-121 + i * 0.82, -153.84 - i * 0.1 + (i % 2) * 0.3, 0.78 - i * 0.05, 3]);
  if (i < 4) district.shrubs.push([-121.08 + i * 0.81, -152.94 - i * 0.25, 0.68 - i * 0.05, 3]);
 }
 g.hill = data;
 for (const id of data.replaced) g.surfaceAreaIds!.add(id);
 const fitted = fitChateauStairs(data.flights);
 const lanterns = hangingLanterns(fitted);
 const light = groundLight(
  data,
  district,
  lanterns.map(({shade}) => shade)
 );
 const stair = chateauStairSurface(fitted);
 const {terrain, roads, setLayers} = hillGround(data, map, data.retainingEdge, light, stair.cut);
 const group = new THREE.Group();
 group.name = 'Castle hill';
 group.add(roads, construction(data, fitted, lanterns), hochbergTerraces());
 group.userData = {steps: data.flights.reduce((sum, f) => sum + f.count, 0), walls: data.walls.length};
 return {
  terrain,
  group,
  setLayers,
  stairFloor: (x: number, z: number) => stairCafeFloor(x, z) ?? stair.floor(x, z),
  ids: new Set(data.replaced)
 };
}

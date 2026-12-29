import {groundCover} from './green';
import {castleStairLimestone, hochbergRubble} from '../rendering/hochbergFinishes';
import {cityData, cityJson} from '../data/cityData';
import * as THREE from 'three';
import {sampleGrid, type Geography, type TerrainGrid} from '../data/geography';
import {hillGround} from './hillGround';
import {groundLight} from '../rendering/hillLight';
import {releaseImageAfterUpload} from '../rendering/releaseCopies';
import {donjonGrade} from '../roads/donjonPass';
import type {District} from './district';
import {collegialeClear} from '../roads/collegialePass';
import {gradeHochberg, hochbergTerraces, loadHochbergTerraces, onHochberg} from './hochbergTerraces';

type Path = number[][];
interface Flight {
 id: number;
 points: Path;
 start: number;
 end: number;
 width: number;
 count: number;
 rail: boolean;
}
interface Hill extends TerrainGrid {
 replaced: number[];
 walls: {id: number; points: Path}[];
 flights: Flight[];
 // Each point is east, south, width and level.
 landings: {points: Path; plain?: number}[];
 curbs: Path[];
 retainingEdge: Path;
}
const V = THREE.Vector3;

// A continuous offset on either side of each route, including turning steps.
function section(points: THREE.Vector3[], i: number, offset: number) {
 const axis = (a: number, b: number) => {
  const d = points[b].clone().sub(points[a]);
  return new V(-d.z, 0, d.x).normalize();
 };
 const p = points[i];
 if (!i) return p.clone().addScaledVector(axis(0, 1), offset);
 if (i === points.length - 1) return p.clone().addScaledVector(axis(i - 1, i), offset);
 const left = axis(i - 1, i),
  bisect = left
   .clone()
   .add(axis(i, i + 1))
   .normalize();
 return p.clone().addScaledVector(bisect, offset / Math.max(0.65, left.dot(bisect)));
}

function construction(data: Hill) {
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
  for (let i = 0; i < path.length - 1; i++)
   // The survey path runs on under the castle gate. Its kerb stops at the wall.
   if (!collegialeClear((path[i].x + path[i + 1].x) / 2, (path[i].z + path[i + 1].z) / 2))
    slab(path, i, 0.23, path[i].y + 0.105, path[i + 1].y + 0.105, 0.32, cap, rock);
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
  const castleStair = f.id === 27358278;
  const line = new THREE.CurvePath<THREE.Vector3>();
  for (let i = 1; i < f.points.length; i++) {
   const [x, z] = f.points[i - 1],
    [u, v] = f.points[i];
   line.add(new THREE.LineCurve3(new V(x, 0, z), new V(u, 0, v)));
  }
  const path = Array.from({length: f.count + 1}, (_, i) =>
   line.getPoint(i / f.count).setY(THREE.MathUtils.lerp(f.start, f.end, i / f.count))
  );
  for (let i = 0; i < f.count; i++) {
   const a = path[i],
    b = path[i + 1];
   // Imported stair treads take precedence at the direct overlap.
   if (onHochberg(a.x, a.z) && onHochberg(b.x, b.z)) continue;
   const level = Math.max(a.y, b.y) + 0.035;
   slab(
    path,
    i,
    f.width,
    level,
    level,
    0.57,
    castleStair ? wornTread : tread,
    castleStair ? wornRiser : riser,
    0,
    f.width,
    0,
    castleStair ? i : -1
   );
   const lead = a.y > b.y ? b : a,
    back = lead === a ? b : a;
   const lip = [lead, lead.clone().lerp(back, castleStair ? 0.083 : 0.144)];
   const lipTop = level + (castleStair ? 0.006 : 0.012);
   slab(lip, 0, f.width - 0.06, lipTop, lipTop, castleStair ? 0.031 : 0.058, castleStair ? wornEdge : cap);
   for (const side of [-1, 1]) {
    const offset = side * (f.width / 2 - 0.09);
    slab(path, i, 0.22, a.y + 0.22, b.y + 0.22, 0.85, rock, rock, offset);
    // M15 coping caps follow the pitch without blocking the measured tread.
    slab(path, i, 0.24, a.y + 0.265, b.y + 0.265, 0.065, cap, rock, offset);
    if (!f.rail) continue;
    if (castleStair)
     roundBar(section(path, i, offset).setY(a.y + 1.03), section(path, i + 1, offset).setY(b.y + 1.03), 0.023);
    else slab(path, i, 0.055, a.y + 1.03, b.y + 1.03, 0.065, iron, iron, offset);
    for (const j of [i, i + 1]) {
     if (j === i ? i % 3 !== 0 : j !== f.count) continue;
     const p = section(path, j, offset);
     if (castleStair) {
      roundBar(p.clone().setY(p.y + 0.25), p.clone().setY(p.y + 1.03), 0.018);
      continue;
     }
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
 return mesh;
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
 donjonGrade(data);
 gradeHochberg(data, district);
 g.hill = data;
 for (const id of data.replaced) g.surfaceAreaIds!.add(id);
 const {terrain, roads, setLayers} = hillGround(data, map, data.retainingEdge, groundLight(data, district));
 const group = new THREE.Group();
 group.name = 'Castle hill';
 group.add(roads, construction(data), hochbergTerraces());
 group.userData = {steps: data.flights.reduce((sum, f) => sum + f.count, 0), walls: data.walls.length};
 return {terrain, group, setLayers, ids: new Set(data.replaced)};
}

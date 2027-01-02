import {cityData, cityJson} from '../data/cityData';
import * as THREE from 'three';
import {sampleGrid, type Geography, type TerrainGrid} from '../data/geography';
import {hillGround} from './hillGround';
import {groundLight} from '../rendering/hillLight';
import {releaseImageAfterUpload} from '../rendering/releaseCopies';
import {donjonGrade} from '../roads/donjonPass';
import type {District} from './district';
import {collegialeClear} from '../roads/collegialePass';
import {
 gradeHochberg,
 hochbergTerraces,
 loadHochbergTerraces,
 onHochberg,
 terraceHeight,
 terraceLawn
} from './hochbergTerraces';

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
  colors: number[] = [];
 const rock = new THREE.Color(0xb19d7e),
  cap = new THREE.Color(0xd2c4aa);
 const riser = new THREE.Color(0x877966),
  iron = new THREE.Color(0x353632);
 const tread = new THREE.Color(0xb0a692),
  sett = new THREE.Color(0xa39d90);
 function quad(a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3, color: THREE.Color) {
  for (const p of [a, b, c, a, c, d]) {
   positions.push(p.x, p.y, p.z);
   colors.push(color.r, color.g, color.b);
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
  offset1 = offset
 ) {
  const a = section(path, i, offset - width / 2).setY(y0),
   b = section(path, i, offset + width / 2).setY(y0);
  const c = section(path, i + 1, offset1 + width1 / 2).setY(y1),
   d = section(path, i + 1, offset1 - width1 / 2).setY(y1);
  const ring = [a, b, c, d],
   bottom = ring.map(p => p.clone().setY(p.y - depth));
  quad(a, b, c, d, top);
  for (let k = 0; k < 4; k++) {
   const next = (k + 1) % 4;
   quad(ring[next], ring[k], bottom[k], bottom[next], side);
  }
  quad(bottom[3], bottom[2], bottom[1], bottom[0], side);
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
 const geometry = new THREE.BufferGeometry();
 geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
 geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
 geometry.computeVertexNormals();
 const material = new THREE.MeshStandardMaterial({vertexColors: true, roughness: 0.88, side: THREE.DoubleSide});
 material.shadowSide = THREE.BackSide;
 material.onBeforeCompile = s => {
  s.vertexShader = s.vertexShader
   .replace('#include <common>', '#include <common>\nvarying vec3 vBlock;')
   .replace('#include <begin_vertex>', '#include <begin_vertex>\nvBlock=position;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vBlock;').replace(
   '#include <color_fragment>',
   `#include <color_fragment>
   vec3 n=normalize(cross(dFdx(vBlock),dFdy(vBlock)));
   vec2 uv=abs(n.y)>.7?vBlock.xz:vec2(dot(vBlock.xz,normalize(vec2(-n.z,n.x)+.00001)),vBlock.y);
   vec2 tile=uv/vec2(.58,.286);
   vec2 aa=fwidth(tile);
   tile.x+=floor(tile.y)*.5;
   vec2 edge=smoothstep(vec2(.012),aa+.025,min(fract(tile),1.-fract(tile)));
   float tone=fract(sin(dot(floor(tile),vec2(71.1,92.2)))*8732.);
   float wear=fract(sin(dot(floor(uv*vec2(24.,31.)),vec2(17.1,73.2)))*43758.5)-.5;
   diffuseColor.rgb*=1.+(.27*(tone-.5)-.29*(1.-edge.x*edge.y))*(1.-smoothstep(.35,1.,max(aa.x,aa.y)))+.10*wear*(1.-smoothstep(.015,.045,length(fwidth(uv))));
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
 // Retain only one classification per half-metre patch after the paving upload.
 const {width, height, data: ids} = map.image;
 const stride = data.width * 2;
 const lawns = new Uint8Array(stride * data.depth * 2);
 for (let j = 0; j < lawns.length; j++) {
  const row = Math.floor(j / stride);
  const id =
   ids![
    Math.floor((1 - (row + 0.5) / (data.depth * 2)) * height) * width +
     Math.floor((((j % stride) + 0.5) * width) / stride)
   ];
  lawns[j] = Number(id >= 10 && id < 24);
 }
 function lawn(x: number, z: number) {
  if (x < data.minX || x >= data.minX + data.width || z < data.minZ || z >= data.minZ + data.depth) return;
  const y = terraceHeight(x, z);
  if (y !== undefined) return terraceLawn(x, z, y);
  return !!lawns[Math.floor((z - data.minZ) * 2) * stride + Math.floor((x - data.minX) * 2)];
 }
 return {terrain, group, setLayers, lawn, ids: new Set(data.replaced)};
}

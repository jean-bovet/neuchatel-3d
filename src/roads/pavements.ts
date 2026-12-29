import * as T from 'three';
import {streetMesh} from '../ground/terrain';

// One cross-section at either end of the segment. Duplicate the corners
// where the horizontal paving meets the vertical stone faces.
function profile() {
 const geometry = new T.InstancedBufferGeometry();
 const positions: number[] = [],
  normals: number[] = [],
  colors: number[] = [],
  indices: number[] = [];
 for (const end of [0, 1]) {
  function vertex(side: number, height: number, face: number, tone: number) {
   positions.push(side, height, end);
   normals.push(face, face === 0 ? 1 : 0, 0);
   colors.push(tone, tone * 0.92, tone * 0.79);
  }
  vertex(0, -1, -1, 0.075);
  vertex(0, 1, -1, 0.26);
  vertex(0, 1, 0, 0.32);
  vertex(0.24, 1, 0, 0.32);
  vertex(1, 1, 0, 0.32);
  vertex(1, 1, 1, 0.22);
  vertex(1, -1, 1, 0.07);
 }
 for (const i of [0, 2, 3, 5]) indices.push(i, i + 7, i + 1, i + 7, i + 8, i + 1);
 // One top face for distant districts where the kerb is subpixel.
 indices.push(2, 9, 4, 9, 11, 4);
 geometry.setIndex(indices);
 geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
 geometry.setAttribute('normal', new T.Float32BufferAttribute(normals, 3));
 geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
 return geometry;
}

// Reconstruct each end independently so neighbours meet on curves and
// driveway ramps. Use the same positions for colour and contact shadows.
function deform(source: string) {
 return (
  'attribute vec4 startPoint,endPoint,startShape,endShape;\n' +
  source
   .replace('attribute vec2 edgeMetres;', '')
   .replace(
    '#include <beginnormal_vertex>',
    `
   vec4 point=mix(startPoint,endPoint,position.z);
   vec4 shape=mix(startShape,endShape,position.z)*.001;
   vec2 outward=normalize(shape.xy);
   float dist=position.x==1.?length(shape.xy):position.x;
   float height=position.y>0.?shape.z:(position.x==0.?-.05:shape.w);
   if(position.x==1.&&shape.w>0.)height=shape.w+(position.y>0.?shape.z:-.16);
   #ifdef USE_COLOR
   if(point.w<=-1024. && normal.y>0.)vColor.rgb*=.82+.18*smoothstep(.025,.09,shape.z);
   if(position.x==1.&&shape.w<-.6)vColor.rgb*=mix(position.y<0.?4.3:1.36,1.,-.6/shape.w);
   #endif
   vec2 edgeMetres=vec2(normal.y*(dist+.001),point.w);
   vec3 across=vec3(outward.x,0.,outward.y);
   vec3 tangent=endPoint.xyz-startPoint.xyz;
   tangent.y+=(endShape.z-startShape.z)*.001;
   vec3 up=cross(tangent,across);
   vec3 objectNormal=normal.y>0.?normalize(up):normal.x*sign(up.y)*across;
  `
   )
   .replace('#include <begin_vertex>', 'vec3 transformed=point.xyz+across*dist+vec3(0.,height,0.);')
 );
}

function centreFootway(x: number, z: number, widthSquared: number, dz: number) {
 // Sablons and the wide Gare climb have asphalt on both sides.
 // On the eastbound station approach only the right side is mapped.
 if (z < -365) {
  if (
   widthSquared > 1.8 &&
   ((x > 125 && x < 401 && Math.abs(z + x / 2 + 493) < 8) || (x > 250 && x < 350 && z > -604 && z < -377))
  )
   return true;
  if (x > 455 && x < 511 && z > -643 && z < -632 && dz > 0) return true;
 }
 // Lower faubourgs, Beaux-Arts down to Quai Léopold-Robert and Rue Pury.
 return (
  (x > 245 && x < 850 && z > -500 && z < -365) ||
  (x > 345 && x < 850 && z > -500 && z < -100) ||
  (x > 75 && x < 130 && z > 95 && z < 200)
 );
}

export class Pavements {
 private points: number[][] = [[], []];
 private shapes: number[][] = [[], []];
 private bounds = new T.Box3();
 private last?: {point: number[]; shape: number[]};
 private first = -1;

 breakPath() {
  if (this.first >= 0) this.finishFootway();
  this.last = undefined;
 }

 private finishFootway() {
  const [starts, ends] = this.points;
  const end = ends.length;
  // Infer asphalt on uninterrupted runs. Leave short junction returns,
  // steps, walls and custom aprons unchanged.
  if (end > this.first && ends[end - 1] - starts[this.first + 3] > 15) {
   for (let i = this.first + 3; i < end; i += 4) {
    starts[i] = -1024 - starts[i];
    ends[i] = -1024 - ends[i];
   }
  }
  this.first = -1;
 }

 add(x: number, y: number, z: number, along: number, dx: number, dz: number, rise: number, back: number) {
  const point = [x, y, z, along];
  // Keep survey coordinates in floats. Local dimensions fit signed
  // millimetres, including the skirt down to the hillside.
  const shape = [Math.round(dx * 1000), Math.round(dz * 1000), Math.round(rise * 1000), Math.round(back * 1000)];
  if (this.last) {
   const {point: p, shape: s} = this.last;
   this.points[0].push(p[0], p[1], p[2], p[3]);
   this.points[1].push(x, y, z, along);
   this.shapes[0].push(s[0], s[1], s[2], s[3]);
   this.shapes[1].push(shape[0], shape[1], shape[2], shape[3]);
  } else this.first = this.points[0].length;
  if (this.first >= 0) {
   const widthSquared = dx * dx + dz * dz;
   if (along < 0 || rise > 0.12 || widthSquared < 1 || !centreFootway(x, z, widthSquared, dz)) this.first = -1;
  }
  this.last = {point, shape};
  const {min, max} = this.bounds;
  min.x = Math.min(min.x, x, x + dx);
  max.x = Math.max(max.x, x, x + dx);
  min.y = Math.min(min.y, y - 0.05, y + rise, y + back);
  max.y = Math.max(max.y, y - 0.05, y + rise + Math.max(0, back), y + back);
  min.z = Math.min(min.z, z, z + dz);
  max.z = Math.max(max.z, z, z + dz);
 }

 mesh() {
  const geometry = profile();
  geometry.instanceCount = this.points[0].length / 4;
  for (const [i, name] of ['start', 'end'].entries()) {
   geometry.setAttribute(name + 'Point', new T.InstancedBufferAttribute(new Float32Array(this.points[i]), 4));
   geometry.setAttribute(name + 'Shape', new T.InstancedBufferAttribute(new Int16Array(this.shapes[i]), 4));
  }
  geometry.boundingBox = this.bounds.expandByScalar(0.002);
  geometry.boundingSphere = this.bounds.getBoundingSphere(new T.Sphere());
  const mesh = streetMesh(geometry);
  mesh.onBeforeRender = (_r, _s, camera) => {
   const far = geometry.boundingSphere!.distanceToPoint(camera.position) > 350;
   geometry.setDrawRange(far ? 24 : 0, far ? 6 : 24);
  };
  mesh.onAfterRender = () => geometry.setDrawRange(0, Infinity);
  const compile = mesh.material.onBeforeCompile.bind(mesh.material);
  mesh.material.customProgramCacheKey = () => 'pavements';
  mesh.material.onBeforeCompile = (shader, renderer) => {
   compile(shader, renderer);
   shader.vertexShader = deform(shader.vertexShader);
   // Reserve distances below -1023 for asphalt (steps also cross zero).
   // Keep the stone nose and its joints, with a dark seal against asphalt.
   shader.fragmentShader = shader.fragmentShader.replace(
    '#include <alphamap_fragment>',
    `
    if(w < -1023. && z>0.){
     float aa=clamp(pixel*.4,.004,.12);
     float edge=smoothstep(.24-aa,.24+aa,z);
     float seal=1.-smoothstep(.008,.018+aa,abs(z-.257));
     // Inferred resurfacing at dropped entrances, fading with distance.
     vec3 path=vColor.rgb*vec3(.49,.55,.65)*(1.+.21*grit*(1.-smoothstep(.025,.11,pixel))+.045*wear*detail);
     diffuseColor.rgb=mix(diffuseColor.rgb,path,edge)*(1.-.42*seal*detail);
    }
    #include <alphamap_fragment>
    `
   );
  };
  const normals = new T.MeshNormalMaterial({blending: T.NoBlending});
  normals.allowOverride = false;
  normals.onBeforeCompile = shader => {
   shader.vertexShader = deform(shader.vertexShader);
  };
  mesh.userData.contactNormals = normals;
  return mesh;
 }
}

// Keep one draw call while walking across the city. Group segments by
// location once. Only refill the GPU buffer when the camera changes cells.
export function nearbyPavements(mesh: ReturnType<Pavements['mesh']>) {
 const geometry = mesh.geometry as T.InstancedBufferGeometry;
 const source = ['startPoint', 'endPoint', 'startShape', 'endShape'].map(
  key => geometry.getAttribute(key) as T.InstancedBufferAttribute
 );
 const cell = (x: number) => Math.floor(x / 140);
 const buckets = new Map<number, number[]>(),
  counts = new Map<number, number>();
 for (let i = 0; i < geometry.instanceCount; i++) {
  const key = cell(source[0].getX(i)) + 1024 * cell(source[0].getZ(i));
  if (!buckets.has(key)) buckets.set(key, []);
  buckets.get(key)!.push(i);
 }
 const around: number[] = [];
 for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) around.push(i + 1024 * j);
 let capacity = 0;
 for (const [key, items] of buckets)
  for (const offset of around) {
   const n = (counts.get(key + offset) ?? 0) + items.length;
   counts.set(key + offset, n);
   capacity = Math.max(capacity, n);
  }
 const target = source.map((attr, i) => {
  const buffer = attr.array.slice(0, capacity * 4);
  const a = new T.InstancedBufferAttribute(buffer, 4).setUsage(T.DynamicDrawUsage);
  geometry.setAttribute(['startPoint', 'endPoint', 'startShape', 'endShape'][i], a);
  return a;
 });
 geometry.instanceCount = 0;
 let previous = NaN;
 return (position: T.Vector3) => {
  const key = cell(position.x) + 1024 * cell(position.z) + 1048576 * cell(position.y);
  if (key === previous) return;
  previous = key;
  let n = 0;
  for (const offset of around) {
   const list = buckets.get(cell(position.x) + 1024 * cell(position.z) + offset);
   if (!list) continue;
   for (const i of list) {
    if (Math.abs(source[0].getY(i) - (cell(position.y) + 0.5) * 140) > 490) continue;
    for (let a = 0; a < 4; a++) {
     const attr = source[a];
     target[a].setXYZW(n, attr.getX(i), attr.getY(i), attr.getZ(i), attr.getW(i));
    }
    n++;
   }
  }
  geometry.instanceCount = n;
  mesh.visible = n > 0;
  for (const attr of target) {
   attr.clearUpdateRanges();
   if (n) {
    attr.addUpdateRange(0, n * 4);
    attr.needsUpdate = true;
   }
  }
 };
}

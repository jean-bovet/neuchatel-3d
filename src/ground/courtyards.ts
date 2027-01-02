import * as T from 'three';
import type {Geography} from '../data/geography';
import type {CameraGround} from './cameraGround';
import {litGround} from '../rendering/cityLight';
import {phone} from '../app/phone';
import {seasonalSurface} from './season';
import {paintShore, shoreFinish} from './shore';

// The terrain itself fills narrow seams and is the distant level of detail.
// The mask stores surface type, never photographed shadows or parked cars.
const centres = [
 [-2040, 940],
 [-1630, 90],
 [1940, -1220],
 [2790, -2030],
 [-940, -1110],
 [-870, 250]
];
export const courtFinish = `
 vec2 cell=metres+vec2(300.,400.);
 if(courtReady&&all(greaterThanEqual(cell,vec2(0.)))&&all(lessThan(cell,vec2(1200.,600.)))){
  vec2 uvCourt=clamp(cell,vec2(.5),vec2(1199.5,599.5))/vec2(2000.,1340.);
  vec2 surfaces=vec2(texture2D(cover,uvCourt).g,texture2D(cover,uvCourt+vec2(0.,600./1340.)).g);
  // The mask was made with the buildings and fittings present. Fill gaps
  // exposed by their simpler silhouettes with flags, retaining mapped grass.
  float farGround=smoothstep(.08,.26,pixel);
  float coverage=smoothstep(.03,.32,surfaces.g);
  float paved=smoothstep(.15,1.,courtHeight)*max(coverage,farGround);
  float tone=.12*clumps(metres*.072);
  vec2 slab=metres*2.;
  vec2 gap=min(fract(slab),1.-fract(slab));
  float joint=1.-smoothstep(.008,.025+pixel,min(gap.x,gap.y));
  vec3 flags=vec3(.325,.294,.242)*(1.+(.14*grain(floor(slab))-.27*joint)*(1.-smoothstep(.04,.29,pixel)));
  surfaces.g=smoothstep(.55,.95,surfaces.g);
  vec3 mineral=looseGround(mix(flags,mix(vec3(.395,.343,.262),vec3(.56,.428,.258),1.-smoothstep(30.,41.,distance(metres,vec2(222.,63.)))),surfaces.g),metres,pixel,surfaces.g);
  vec3 grass=vec3(.10,.185,.049);
  float garden=mix(max(park,wood),smoothstep(.42,.58,surfaces.r),coverage);
  vec3 lawn=grass;
  if(garden*paved>0.)lawn=mix(turf(grass,metres,pixel,1.),grass,smoothstep(.22,.55,pixel)*.55);
  diffuseColor.rgb=mix(diffuseColor.rgb,mix(mineral,lawn,garden)*(1.+tone),paved);
 }else if(districtReady&&courtHeight>.15){
  const vec2 centres[6]=vec2[6](${centres.map(([x, z]) => 'vec2(' + x + ',' + z + ')').join(',')});
  for(int i=0;i<6;i++){
   vec2 p=metres-centres[i],edge=vec2(200.,140.)-abs(p);
   if(min(edge.x,edge.y)<=0.)continue;
   // Interpolate the grass and exposure bits separately, never the packed bytes.
   vec2 q=clamp(p+vec2(199.5,139.5),vec2(0.),vec2(399.,279.));
   vec2 surface=vec2(0.);
   for(int k=0;k<4;k++){
    ivec2 d=ivec2(k&1,k>>1),a=min(ivec2(q)+d,ivec2(399,279));
    int bits=int(texelFetch(cover,ivec2(i*200,1200)+a/2,0).g*255.+.5);
    int code=bits>>(2*(a.x&1)+4*(a.y&1));
    vec2 w=1.-abs(fract(q)-vec2(d));
    surface+=vec2(code&1,(code>>1)&1)*w.x*w.y;
   }
   float farGround=smoothstep(.08,.26,pixel);
   float coverage=smoothstep(.06,.65,surface.y);
   float garden=max(smoothstep(.25,.75,surface.x),mapped*(1.-coverage));
   vec3 lawn=mix(vec3(.107,.166,.058),vec3(.071,.115,.045),wood);
   vec3 grass=lawn;
   if(garden>0.)grass=mix(turf(lawn,metres,pixel,1.),lawn,smoothstep(.22,.55,pixel)*.8);
   vec3 paving=looseGround(vec3(.24,.234,.219),metres,pixel,0.);
   vec3 finish=mix(paving,grass,garden)*(1.+.24*clumps(metres*.072));
   float weight=smoothstep(.15,1.,courtHeight)*max(coverage,farGround)*(1.-bank);
   diffuseColor.rgb=mix(diffuseColor.rgb,finish,weight*smoothstep(0.,12.,min(edge.x,edge.y)));
   break;
  }
 }
 ${shoreFinish}`;

// One load, shared by everyone who asks. After a failure the next attempt
// waits for a pause, and after the last pause no further attempt is made:
// the frame loop asks again on every frame near the centre.
export function patientLoad(
 load: () => Promise<void>,
 failed: (error: unknown) => void,
 pauses = [3000, 20000],
 now = () => performance.now()
) {
 let request: Promise<void> | undefined,
  retryAt = Infinity,
  failures = 0;
 const idle = () => !request || now() >= retryAt;
 function start() {
  if (!idle()) return request!;
  retryAt = Infinity;
  return (request = load().catch(error => {
   retryAt = failures < pauses.length ? now() + pauses[failures] : Infinity;
   failures++;
   failed(error);
  }));
 }
 return {start, idle};
}

// All of the fittings or none: a failed attempt leaves no obstacle or body
// behind for the next one to add again.
export function placeFittings(
 fittings: typeof import('./courtObjects').fittings,
 g: Geography,
 ground: CameraGround,
 group: T.Group
) {
 const obstacles = (g.furniture ??= []).length,
  bodies = group.children.length;
 try {
  const show = fittings(g, ground, group);
  // The ground around them was marked at startup: snow settles on both.
  for (const body of group.children.slice(bodies)) seasonalSurface(body);
  return show;
 } catch (error) {
  g.furniture.length = obstacles;
  group.remove(...group.children.slice(bodies));
  throw error;
 }
}

export function courtyardDetail(
 ground: CameraGround,
 wake: () => void,
 cover: T.DataTexture,
 g: Geography,
 group: T.Group
) {
 paintShore(cover, g.water);
 const width = 1200,
  height = 600;
 const ready = {value: false};
 const field = new Uint8Array(width * height * 2);
 let props: typeof import('./courtObjects') | undefined, show: ((eye: T.Vector3) => void) | undefined;
 // The same load supplies geometry and walking clearances. Resolve before
 // assigning seats so route identity cannot depend on network timing.
 const fittings = patientLoad(
  () =>
   import('./courtObjects').then(mod => {
    show = placeFittings(mod.fittings, g, ground, group);
    props = mod;
    wake();
   }),
  error => console.warn('Court fittings unavailable', error)
 );
 g.prepareFurniture = fittings.start;
 // Load the land-cover classification with the city, independently of
 // furniture. Zooming out only removes the close-range geometry.
 new T.ImageLoader().load(
  '/data/courtyards.png',
  image => {
   decode(image, field);
   const {width: stride, data} = cover.image;
   if (!data) return;
   for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++) {
     const i = 2 * (z * width + x),
      j = 2 * (z * stride + x) + 1;
     data[j] = field[i];
     data[j + 2 * height * stride] = field[i + 1];
    }
   cover.needsUpdate = true;
   ready.value = true;
   wake();
  },
  undefined,
  () => console.warn('Courtyard details unavailable')
 );
 function decode(image: HTMLImageElement, field: Uint8Array) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(image, 0, 0);
  const data = ctx.getImageData(0, 0, width, height).data;
  cells = new Uint8Array(width * height);
  for (let i = 0; i < cells.length; i++) {
   let c = Math.round(data[i * 4] / 85);
   const x = (i % width) - 525.5,
    z = Math.floor(i / width) - 468.4;
   if (Math.abs(x) < 32 && Math.abs(z) < 32) {
    const u = Math.abs(0.817 * x - 0.577 * z),
     v = 0.577 * x + 0.817 * z;
    if (v > -16.5 && v < 9 && u < 34 && (c === 1 || (u < 12 && v < 4 && c === 2))) c = 3;
   }
   cells[i] = c;
   if (c) field[2 * i + 1] = c === 3 ? 255 : 128;
   if (c === 2) field[2 * i] = 255;
  }
  // Extend the nearest finish just beneath adjacent paths and walls.
  for (let i = width; i < cells.length - width; i++)
   if (!cells[i]) {
    const c = (i % width && cells[i - 1]) || ((i + 1) % width && cells[i + 1]) || cells[i - width] || cells[i + width];
    if (c) field[2 * i + 1] = c === 3 ? 255 : 128;
    if (c === 2) field[2 * i] = 255;
   }
  // Smooth classification along garden edges without enlarging the footprint.
  const tmp = new Uint8Array(field.length);
  for (const stride of [2, width * 2, 2, width * 2]) {
   tmp.set(field);
   for (let j = stride; j < field.length - stride; j += 2) {
    if (stride === 2 && (j % (width * 2) === 0 || (j + 2) % (width * 2) === 0)) continue;
    field[j] = (tmp[j - stride] + 2 * tmp[j] + tmp[j + stride]) / 4;
   }
  }
 }
 const material = new T.MeshStandardMaterial({vertexColors: true, side: T.DoubleSide, roughness: 1});
 litGround(material);
 const mesh = new T.Mesh(new T.BufferGeometry(), material);
 mesh.name = 'Courtyard relief';
 mesh.receiveShadow = true;
 mesh.visible = false;
 let cells: Uint8Array | undefined,
  lastX = NaN,
  lastZ = NaN;
 // Only rebuild when crossing a four-metre tile. The apron keeps the
 // moving edge of the detail outside the immediate walking view.
 // Delay fittings until a flight over the centre has landed.
 function update(eye: T.Vector3, travelling: boolean) {
  const range = Math.hypot(
   Math.max(-300 - eye.x, eye.x - 900, 0),
   Math.max(-400 - eye.z, eye.z - 200, 0),
   Math.max(0, eye.y - 95)
  );
  if (fittings.idle() && !travelling && range < 190) void g.prepareFurniture?.();
  show?.(eye);
  if (!cells || !props) return;
  const cx = Math.round(eye.x / 4) * 4,
   cz = Math.round(eye.z / 4) * 4,
   radius = phone ? 10 : 16;
  mesh.visible =
   cx >= -300 - radius &&
   cx < 900 + radius &&
   cz >= -400 - radius &&
   cz < 200 + radius &&
   eye.y - ground.height(eye.x, eye.z) < radius * 1.5;
  if (!mesh.visible || (cx === lastX && cz === lastZ)) return;
  lastX = cx;
  lastZ = cz;
  props.rebuild(mesh, ground, cells, field, cx, cz, radius);
 }
 // Ground contact follows the terrain triangles and the top of hard relief.
 function support(x: number, z: number) {
  const c =
   cells && x >= -300 && x < 900 && z >= -400 && z < 200
    ? cells[(Math.floor(z) + 400) * width + Math.floor(x) + 300]
    : 0;
  return ground.height(x, z) + (c === 1 ? 0.027 : c === 3 ? 0.032 : 0);
 }
 function lawn(x: number, z: number) {
  const {width: stride, data} = cover.image;
  if (!data || x < -3000 || x >= 3000 || z < -2500 || z >= 1520) return false;
  if (x >= -300 && x < 900 && z >= -400 && z < 200) {
   const id = (Math.floor(z) + 400) * width + Math.floor(x) + 300;
   if (cells?.[id]) return cells[id] === 2 && field[id * 2] > 150;
  }
  for (let i = 0; i < centres.length; i++) {
   const a = Math.floor(x - centres[i][0] + 200),
    b = Math.floor(z - centres[i][1] + 140);
   if (a < 0 || a >= 400 || b < 0 || b >= 280) continue;
   const bits = data[2 * ((1200 + (b >> 1)) * stride + i * 200 + (a >> 1)) + 1];
   const code = (bits >> (2 * (a & 1) + 4 * (b & 1))) & 3;
   if (code) return !!(code & 1);
  }
  return data[2 * (Math.floor((z + 2500) / 3) * stride + Math.floor((x + 3000) / 3))] > 235;
 }
 return {ready, mesh, update, support, lawn, cover};
}

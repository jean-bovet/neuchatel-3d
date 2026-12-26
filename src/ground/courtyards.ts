import * as T from 'three';
import type {CameraGround} from './cameraGround';
import {litGround} from '../rendering/cityLight';
import {phone} from '../app/phone';
import {chateauEvoleOpen, evoleBank} from '../roads/chateauEvolePass';
import {puryOpen} from '../roads/puryPass';
import {tertreOpen} from '../roads/tertrePass';
import {universityOpen} from '../roads/universityPass';

// The terrain itself fills narrow seams and is the distant level of detail.
// The mask stores surface type, never photographed shadows or parked cars.
export const courtFinish = `
 float rangeCourt=distance(cameraPosition,vec3(metres.x,courtHeight,metres.y));
 vec2 uvCourt=(metres+vec2(300.,400.))/vec2(1200.,600.);
 if(courtReady&&rangeCourt<165.&&all(greaterThan(uvCourt,vec2(0.)))&&all(lessThan(uvCourt,vec2(1.)))){
  vec2 surfaces=texture2D(courts,uvCourt).rg;
  // Roof overhangs hide strips of land from a vertical survey.
  float paved=smoothstep(.15,1.,courtHeight)*(1.-smoothstep(105.,165.,rangeCourt));
  // A bounded aerial tone preserves local variation without baking in shadows.
  vec3 photo=texture2D(centre,(floor(metres)+vec2(300.5,-399.5))*vec2(1.,-1.)/vec2(1400.,800.)).rgb;
  float tone=clamp(dot(photo,vec3(.25,.6,.15))-.18,-.11,.14);
  vec2 slab=metres*2.;
  vec2 gap=min(fract(slab),1.-fract(slab));
  float joint=1.-smoothstep(.008,.025+pixel,min(gap.x,gap.y));
  vec3 flags=vec3(.325,.294,.242)*(1.+.14*grain(floor(slab))-.27*joint*(1.-smoothstep(.04,.29,pixel)));
  surfaces.g=smoothstep(.55,.95,surfaces.g);
  vec3 mineral=looseGround(mix(flags,vec3(.395,.343,.262),surfaces.g),metres,pixel,surfaces.g);
  vec3 lawn=turf(vec3(.119,.193,.052),metres,pixel,1.);
  diffuseColor.rgb=mix(diffuseColor.rgb,mix(mineral,lawn,smoothstep(.42,.58,surfaces.r))*(1.+tone),paved);
 }`;

export function courtyardDetail(ground: CameraGround, wake: () => void, fallback: T.Texture) {
 const width = 1200,
  height = 600;
 // Share the ground sampler until the camera approaches the centre.
 const sampler = {value: fallback},
  ready = {value: false};
 let loading = false,
  field: Uint8Array;
 function load() {
  loading = true;
  new T.ImageLoader().load(
   '/data/courtyards.png',
   image => {
    field = new Uint8Array(width * height * 2);
    const texture = new T.DataTexture(field, width, height, T.RGFormat);
    texture.minFilter = texture.magFilter = T.LinearFilter;
    decode(image, field);
    texture.needsUpdate = true;
    sampler.value = texture;
    ready.value = true;
    wake();
   },
   undefined,
   () => {
    console.warn('Courtyard details unavailable');
   }
  );
 }
 function decode(image: HTMLImageElement, field: Uint8Array) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(image, 0, 0);
  const data = ctx.getImageData(0, 0, width, height).data;
  cells = new Uint8Array(width * height);
  for (let i = 0; i < cells.length; i++) {
   const c = (cells[i] = Math.round(data[i * 4] / 85));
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
 // A flight between two views can cross the centre: wait for the arrival,
 // like the pedestrians, so that a view elsewhere never holds the mask.
 function update(eye: T.Vector3, travelling: boolean) {
  const range = Math.hypot(
   Math.max(-300 - eye.x, eye.x - 900, 0),
   Math.max(-400 - eye.z, eye.z - 200, 0),
   Math.max(0, eye.y - 95)
  );
  if (!loading && !travelling && range < 190) load();
  if (ready.value && range > 260) {
   sampler.value.dispose();
   sampler.value = fallback;
   ready.value = false;
   loading = false;
   cells = undefined;
   lastX = NaN;
   mesh.visible = false;
  }
  if (!cells) return;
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
  const positions: number[] = [],
   colors: number[] = [],
   indices: number[] = [];
  function point(x: number, z: number, h: number, r: number, g: number, b: number) {
   positions.push(x, ground.height(x, z) + h, z);
   colors.push(r, g, b);
  }
  for (let z = Math.max(-400, cz - radius); z < Math.min(200, cz + radius); z++)
   for (let x = Math.max(-300, cx - radius); x < Math.min(900, cx + radius); x++) {
    const id = (z + 400) * width + x + 300,
     c = cells[id];
    if (
     !c ||
     puryOpen(x + 0.5, z + 0.5) ||
     universityOpen(x + 0.5, z + 0.5, 0.75) ||
     tertreOpen(x + 0.5, z + 0.5) ||
     chateauEvoleOpen(x + 0.5, z + 0.5) ||
     evoleBank(x + 0.5, z + 0.5)
    )
     continue;
    const edge = cells[id - 1] !== c || cells[id + 1] !== c || cells[id - width] !== c || cells[id + width] !== c;
    let seed = Math.imul(id + 1, 2654435761);
    const rand = () => ((seed = Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    if (c === 1) {
     // Skip edge slabs where the interpolated lawn reaches the stone.
     if (field[2 * id] > 255 * 0.43) continue;
     for (let j = 0; j < 4; j++) {
      const u = x + 0.25 + (j % 2) * 0.5,
       v = z + 0.25 + Math.floor(j / 2) * 0.5,
       n = positions.length / 3;
      const tint = (edge ? 0.82 : 0.92) + 0.18 * rand(),
       h = 0.019 + 0.008 * rand();
      const bevel = 0.234 + 0.009 * rand();
      for (const d of [0.249, bevel])
       for (const k of [0, 1, 2, 3]) {
        const t = tint * (d === 0.249 ? 0.68 : 1);
        point(
         u + (k < 2 ? -d : d),
         v + (k === 0 || k === 3 ? -d : d),
         d === 0.249 ? -0.004 : h,
         0.325 * t,
         0.294 * t,
         0.242 * t
        );
       }
      indices.push(n + 4, n + 5, n + 6, n + 4, n + 6, n + 7);
      for (let k = 0; k < 4; k++) {
       const a = n + k,
        b = n + ((k + 1) % 4);
       indices.push(a, b, b + 4, a, b + 4, a + 4);
      }
     }
    } else
     for (let j = 0; j < (phone ? 6 : 14); j++) {
      const u = x + 0.1 + 0.8 * rand(),
       v = z + 0.1 + 0.8 * rand(),
       t = 0.6 + rand() * 0.6;
      const grass = c === 2,
       h = grass ? 0.05 + 0.095 * rand() : 0.014 + 0.018 * rand();
      const r = (grass ? 0.14 : 0.39) * t,
       g = (grass ? 0.245 : 0.33) * t,
       b = (grass ? 0.042 : 0.24) * t;
      const n = positions.length / 3;
      // Pale seed heads along uncut margins and low, uneven gravel crowns.
      const seedHead = grass && edge && j % 4 === 0;
      const sx = grass ? 0.013 : 0.025 + 0.047 * rand(),
       sz = grass ? 0.012 : 0.022 + 0.029 * rand();
      const angle = rand() * Math.PI;
      point(
       u + sx * (rand() - 0.5),
       v + sz * (rand() - 0.5),
       seedHead ? h * 1.33 : h,
       seedHead ? 0.53 : r,
       seedHead ? 0.44 : g,
       seedHead ? 0.16 : b
      );
      for (let k = 0; k < 4; k++) {
       const a = (k * Math.PI) / 2 + angle;
       point(u + sx * Math.cos(a), v + sz * Math.sin(a), -0.008, r * 0.52, g * 0.52, b * 0.52);
       indices.push(n, n + 1 + ((k + 1) % 4), n + k + 1);
      }
     }
   }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  mesh.geometry.dispose();
  mesh.geometry = geometry;
 }
 // Ground contact follows the terrain triangles and the top of hard relief.
 function support(x: number, z: number) {
  const c =
   cells && x >= -300 && x < 900 && z >= -400 && z < 200
    ? cells[(Math.floor(z) + 400) * width + Math.floor(x) + 300]
    : 0;
  return ground.height(x, z) + (c === 1 ? 0.027 : c === 3 ? 0.032 : 0);
 }
 return {sampler, ready, mesh, update, support};
}

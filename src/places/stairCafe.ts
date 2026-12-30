import * as T from 'three';
import {sampleHeight, type Geography} from '../data/geography';
import {litGround, registerLamp} from '../rendering/cityLight';
import {terraceHeight} from '../ground/terraceHeight';
import {releaseImageAfterUpload} from '../rendering/releaseCopies';
import {Kit, type P, type PlaceFinishes} from './shared/kit';
import {cafeHeight, cafeOutline, cafeTables} from './stairCafeLayout';

const iron = 0x242927;
const zinc = 0x575f5b;
const plaster = 0xdb9e96;
const sill = 0x96918a;
const linen = 0xe9e5d8;
const brass = 0x9f8b64;

const stoneShade = `
varying vec2 stoneXZ;
float pebbleHash(vec2 p){
 vec3 a=fract(p.xyx*vec3(.1031,.109,.119));
 a+=dot(a,a.yzx+19.19);
 return fract((a.x+a.y)*a.z);
}
vec2 pebble(vec2 p){
 vec2 q=p*vec2(10.3,11.7)+.066*sin(p.yx*51.)+.028*cos(p*102.);
 vec2 cell=floor(q);
 float first=10.,second=10.,tone=0.;
 for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
  vec2 k=cell+vec2(float(x),float(y));
  vec2 d=q-k-.5-(vec2(pebbleHash(k),pebbleHash(k+vec2(17,51)))-.5)*.75;
  float r=dot(d,d);
  if(r<first){second=first;first=r;tone=pebbleHash(k+31.);}
  else second=min(second,r);
 }
 float width=length(fwidth(q));
 float shape=min(second-first,(.395+.105*tone)-first);
 return vec2(smoothstep(.055,.24+width*.16,shape)*(1.-smoothstep(.52,1.55,width)),tone);
}
`;

function balcony(g: Geography, night: {value: number}) {
 // Short perimeter segments let the foundation follow the surveyed slope.
 const boundary = cafeOutline.flatMap(([x, z], i) => {
  const [u, v] = cafeOutline[(i + 1) % cafeOutline.length];
  const steps = Math.ceil(Math.hypot(u - x, v - z) / 0.32);
  return Array.from({length: steps}, (_, j) => new T.Vector2(x + ((u - x) * j) / steps, -z - ((v - z) * j) / steps));
 });
 const outline = new T.Shape(boundary);
 const surface = new T.ExtrudeGeometry(outline, {depth: 1.1, bevelEnabled: false})
  .rotateX(-Math.PI / 2)
  .translate(0, -1.1, 0);
 const pos = surface.attributes.position;
 for (let i = 0; i < pos.count; i++) {
  const x = pos.getX(i),
   z = pos.getZ(i),
   top = cafeHeight(z);
  pos.setY(i, pos.getY(i) < -0.5 ? Math.min(top - 0.22, sampleHeight(g, x, z, true) - 0.16) : top);
 }
 surface.computeVertexNormals();
 const finish = new T.MeshStandardMaterial({color: 0x8e8474, roughness: 0.94});
 finish.onBeforeCompile = shader => {
  shader.uniforms.cafeDusk = night;
  shader.vertexShader =
   'varying vec2 stoneXZ;\n' +
   shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nstoneXZ=position.xz;');
  shader.fragmentShader =
   'uniform float cafeDusk;\n' +
   stoneShade +
   shader.fragmentShader
    .replace(
     '#include <emissivemap_fragment>',
     `#include <emissivemap_fragment>
    vec2 local=stoneXZ-vec2(-123.58,-148.26);
    float glow=exp(-dot(local,local*vec2(.38,.92)));
    totalEmissiveRadiance+=vec3(1.,.48,.16)*cafeDusk*glow*.28*diffuseColor.rgb;`
    )
    .replace(
     '#include <normal_fragment_maps>',
     `#include <normal_fragment_maps>
    float facing=smoothstep(.22,.85,inverseTransformDirection(normal,viewMatrix).y);
    if(facing>.01){
     vec2 cells=pebble(stoneXZ);
     float speck=pebbleHash(floor(stoneXZ*220.))-.5;
     float grain=speck*(1.-smoothstep(.004,.019,length(fwidth(stoneXZ))));
     vec3 quartz=mix(vec3(.078,.069,.061),vec3(.31,.252,.191),cells.y);
     quartz=mix(quartz,vec3(.179,.203,.211),smoothstep(.47,.67,cells.y)*.57);
     vec3 surface=mix(vec3(.07,.057,.043),quartz*(.88+.17*cells.x+.24*grain),cells.x);
     diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.196,.172,.145),surface,1.-smoothstep(.044,.16,length(fwidth(stoneXZ)))),facing);
     vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);
     float height=.0056*sqrt(cells.x)+.0007*grain;
     vec3 ru=cross(dy,normal),rv=cross(normal,dx);
     float det=dot(dx,ru);
     normal=normalize(abs(det)*normal-sign(det)*(dFdx(height)*ru+dFdy(height)*rv));
    }`
    );
 };
 litGround(finish);
 const mesh = new T.Mesh(surface, finish);
 mesh.name = 'Café balcony cobbles';
 mesh.receiveShadow = true;
 return mesh;
}

function panel(k: Kit, a: P, b: P, c: P, d: P, color: number) {
 const shape = new T.BufferGeometry().setAttribute(
  'position',
  new T.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3)
 );
 shape.computeVertexNormals();
 k.add(shape, [0, 0, 0], color);
}

function metalRoof(k: Kit, left: number, right: number, front: number, rear: number, eave: number, rise: number) {
 const middle = (front + rear) / 2;
 const a: P = [left, eave, front],
  b: P = [right, eave, front],
  c: P = [right, eave, rear],
  d: P = [left, eave, rear],
  r: P = [left + 0.61, eave + rise, middle],
  s: P = [right - 0.61, eave + rise, middle];
 panel(k, a, b, s, r, zinc);
 panel(k, b, c, s, s, 0x48504e);
 panel(k, c, d, r, s, zinc);
 panel(k, d, a, r, r, 0x4c5656);
 k.bar(r, s, 0.029, 0x555d57);
 for (const [u, v] of [
  [a, r],
  [b, s],
  [c, s],
  [d, r],
  [a, b],
  [b, c],
  [c, d],
  [d, a]
 ])
  k.bar(u, v, 0.026, iron);
 for (let i = 1; i < 9; i++) {
  const t = i / 9;
  const x = left + (right - left) * t;
  const ridge = r[0] + (s[0] - r[0]) * t;
  for (const z of [front, rear]) k.bar([x, eave + 0.014, z], [ridge, eave + rise + 0.014, middle], 0.011, 0x4c5554, 4);
 }
 k.box([(left + right) / 2, eave - 0.082, front - 0.036], [right - left, 0.15, 0.17], iron);
}

function lettering(k: Kit) {
 const canvas = document.createElement('canvas');
 canvas.width = 768;
 canvas.height = 100;
 const ctx = canvas.getContext('2d')!;
 ctx.fillStyle = '#332523';
 ctx.font = '500 49px Georgia, serif';
 ctx.textAlign = 'center';
 ctx.textBaseline = 'middle';
 ctx.fillText('CAFÉ DE LA COLLÉGIALE', 384, 52, 744);
 const map = releaseImageAfterUpload(new T.CanvasTexture(canvas));
 map.colorSpace = T.SRGBColorSpace;
 const plate = new T.Mesh(
  new T.PlaneGeometry(1.7, 0.227),
  new T.MeshStandardMaterial({map, transparent: true, depthWrite: false, roughness: 0.84})
 );
 k.attach(plate, [0.85, 1.22, 0.21]);
}

function cafeGlass(night: {value: number}) {
 const glass = new T.MeshStandardMaterial({color: 0x36505a, roughness: 0.23, metalness: 0.31});
 glass.onBeforeCompile = shader => {
  shader.uniforms.cafeDusk = night;
  shader.vertexShader =
   'varying vec2 paneUV;\n' +
   shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\npaneUV=uv;');
  shader.fragmentShader =
   'varying vec2 paneUV; uniform float cafeDusk;\n' +
   shader.fragmentShader.replace(
    '#include <emissivemap_fragment>',
    `#include <emissivemap_fragment>
   float bevel=smoothstep(.0,.11,min(paneUV.x,1.-paneUV.x));
   float shelf=1.-smoothstep(.014,.035,abs(paneUV.y-.31));
   float lamp=exp(-dot((paneUV-vec2(.72,.76))*vec2(4.,2.9),(paneUV-vec2(.72,.76))*vec2(4.,2.9)));
   float objects=step(paneUV.y,.295)*step(.22,fract(paneUV.x*4.3))*step(fract(paneUV.x*4.3),.62);
   totalEmissiveRadiance+=vec3(1.,.605,.233)*cafeDusk*bevel*(.19+.73*lamp)*(1.-.68*max(shelf,objects));
   `
   );
 };
 return glass;
}

function frontage(k: Kit, night: {value: number}) {
 const glass = cafeGlass(night);
 const wallX = -122.91,
  wallZ = -150.61,
  y = cafeHeight(wallZ);
 k.at([wallX, y, wallZ], -1.69, () => {
  // Stucco spans are built around the two openings, with deep jambs and the entrance at deck level.
  k.box([1.58, 2.23, -0.16], [3.16, 0.28, 0.48], plaster);
  for (const [x, w] of [
   [0.12, 0.24],
   [1.51, 0.48],
   [3.05, 0.22]
  ])
   k.box([x, 1.07, -0.16], [w, 2.14, 0.48], plaster);
  k.box([0.755, 0.38, -0.16], [1.17, 0.76, 0.48], plaster);
  k.box([0.775, 0.217, 0.32], [1.53, 0.435, 0.43], plaster);
  k.box([0.775, 0.456, 0.32], [1.61, 0.07, 0.48], sill);
  k.box([0.775, 0.78, 0.105], [1.46, 0.107, 0.32], sill);
  for (const [x, bottom, w, h] of [
   [0.765, 0.82, 1.05, 1.24],
   [2.33, 0.018, 1.13, 2.03]
  ]) {
   for (const side of [-1, 1]) k.box([x + (side * w) / 2, bottom + h / 2, -0.012], [0.065, h + 0.089, 0.17], brass);
   k.box([x, bottom + h, -0.012], [w + 0.09, 0.07, 0.17], brass);
   k.attach(new T.Mesh(new T.PlaneGeometry(w - 0.053, h - 0.058), glass), [x, bottom + h / 2, -0.074]);
   if (bottom > 0.3) {
    k.box([x, bottom + h / 2, -0.017], [0.054, h, 0.09], brass);
    k.box([x, bottom + 0.033, -0.017], [w, 0.058, 0.09], brass);
    k.box([x, bottom + 0.57, -0.051], [w, 0.028, 0.028], 0x7c765f);
    k.box([x - 0.261, bottom + 0.22, -0.072], [0.35, 0.272, 0.014], 0x524537);
    k.box([x + 0.295, bottom + 0.83, -0.074], [0.082, 0.27, 0.02], 0x766645);
   } else {
    k.box([x, 0.225, -0.033], [w, 0.366, 0.089], 0x77776a);
    k.bar([x + 0.424, 0.75, 0.015], [x + 0.424, 1.12, 0.015], 0.021, 0x302823);
    k.box([x, 1.44, -0.064], [0.45, 0.186, 0.012], 0xb3b7a9);
    k.box([x, 0.023, 0.16], [w, 0.047, 0.38], 0xa49b84);
   }
  }
  // The low sign wall turns back with the balcony edge beside the adjoining roof.
  k.at([3.13, 0, 0.115], -1.05, () => {
   k.box([0.86, 0.695, -0.035], [1.74, 1.39, 0.45], plaster);
   k.box([0.86, 1.418, -0.035], [1.79, 0.078, 0.51], sill);
   k.box([0.84, 1.115, 0.2], [1.64, 0.038, 0.035], 0x594441);
   k.box([0.19, 0.815, 0.198], [0.14, 0.37, 0.086], 0x685040);
   lettering(k);
   k.box([1.89, 0.55, -0.018], [0.38, 1.1, 0.43], 0xaaa69d);
   k.box([1.89, 1.11, -0.018], [0.42, 0.04, 0.46], sill);
  });
  metalRoof(k, -0.29, 3.47, 0.35, -2.15, 2.49, 0.57);
  // Copper-toned scalloped tiles beneath the adjoining lower zinc roof.
  const shingle = new T.Shape();
  shingle.moveTo(-0.108, 0.104);
  shingle.lineTo(-0.111, -0.035);
  shingle.quadraticCurveTo(0, -0.17, 0.111, -0.035);
  shingle.lineTo(0.108, 0.104);
  const tile = new T.ShapeGeometry(shingle, 4);
  const colors = [0xae6e50, 0xa77557, 0x945e48, 0xbd8762, 0xa18a70, 0xb67858, 0x96785d];
  k.at([-0.03, 0, -0.12], -0.03, () => {
   k.box([-1.38, 1.1, -0.04], [2.77, 2.2, 0.24], 0x8f7460);
   for (let row = 0; row < 12; row++)
    for (let col = 0; col < 13; col++) {
     const x = -0.108 - col * 0.213 - (row % 2) * 0.106;
     k.add(
      tile,
      [x, 0.22 + row * 0.158, 0.092 + (row % 2) * 0.01],
      colors[(col * 11 + row * 17 + Math.floor(k.random() * 9)) % colors.length]
     );
    }
   panel(k, [-2.92, 2.18, 0.31], [0.17, 2.18, 0.31], [0.17, 2.47, -1.7], [-2.92, 2.47, -1.7], zinc);
   for (let i = 0; i < 10; i++) {
    const x = -2.81 + i * 0.335;
    k.bar([x, 2.19, 0.28], [x, 2.48, -1.7], 0.012, 0x545c56, 4);
   }
   k.box([-1.52, 2.46, -0.69], [0.57, 0.07, 0.57], 0x484948);
   k.box([-1.52, 2.505, -0.69], [0.44, 0.039, 0.43], 0x2e4551, 'glass');
  });
  k.box([2.34, 1.98, -0.056], [0.29, 0.045, 0.012], 0xf6c285, 'lamp');
  k.bar([-0.14, 0.06, -0.06], [-0.14, 2.35, -0.06], 0.034, 0x41423c);
  k.bar([1.49, 1.24, 0.094], [1.49, 2.14, 0.094], 0.007, 0x514840);
 });
 registerLamp(wallX - 0.8, wallZ + 2.11);
}

function parasol(k: Kit, x: number, z: number, radius: number, y = cafeHeight(z)) {
 k.at([x, y, z], 0, () => {
  k.post([0, 1.19, 0], 0.031, 0.026, 2.38, 0x71675d, 8);
  k.post([0, 0.056, 0], 0.235, 0.18, 0.112, iron, 8);
  if (radius < 0.5) {
   const profile = [
    [0.045, 0.05],
    [0.11, 0.38],
    [0.142, 1.57],
    [0.158, 1.84],
    [0.064, 2.18],
    [0.013, 2.27]
   ];
   const cloth = new T.LatheGeometry(
    profile.map(([r, h]) => new T.Vector2(r, h)),
    18
   );
   const p = cloth.attributes.position;
   for (let i = 0; i < p.count; i++) {
    const a = Math.atan2(p.getX(i), p.getZ(i)),
     v = p.getY(i);
    const fold = 1 + 0.11 * Math.sin(a * 6 + v * 1.45) + 0.09 * Math.sin(a * 11 - v * 5);
    p.setXYZ(i, p.getX(i) * fold + 0.029 * Math.sin(v * 2.51), v, p.getZ(i) * fold);
   }
   cloth.computeVertexNormals();
   const cover = new T.Mesh(cloth, new T.MeshStandardMaterial({color: 0xd8d2c2, roughness: 0.94}));
   cover.castShadow = true;
   cover.receiveShadow = true;
   k.attach(cover, [0, 0, 0]);
   k.post([0.006, 1.03, 0], 0.133, 0.135, 0.035, 0xc7c2b3);
   return;
  }
  const corner = (i: number): P => [radius * Math.cos((i * Math.PI) / 4), 2.13, radius * Math.sin((i * Math.PI) / 4)];
  const vertices: number[] = [],
   colors: number[] = [];
  for (let i = 0; i < 8; i++) {
   const a = corner(i),
    b = corner(i + 1);
   const middle: P = [(a[0] + b[0]) * 0.5, 2.089, (a[2] + b[2]) * 0.5];
   const peak: P = [0, 2.55, 0];
   const hemA: P = [a[0], 2.012, a[2]],
    hemB: P = [b[0], 2.012, b[2]],
    hem: P = [middle[0], 1.976, middle[2]];
   vertices.push(
    ...peak,
    ...b,
    ...middle,
    ...peak,
    ...middle,
    ...a,
    ...a,
    ...middle,
    ...hem,
    ...a,
    ...hem,
    ...hemA,
    ...middle,
    ...b,
    ...hemB,
    ...middle,
    ...hemB,
    ...hem
   );
   const tint = new T.Color(i % 2 ? linen : 0xf0ede4);
   for (let j = 0; j < 18; j++) colors.push(tint.r, tint.g, tint.b);
   k.bar([0, 2.516, 0], a, 0.012, 0xdad5c5, 4);
   k.bar([0, 1.85, 0], [a[0] * 0.65, 2.18, a[2] * 0.65], 0.012, 0x8a8173, 4);
  }
  const canopy = new T.BufferGeometry()
   .setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
   .setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  canopy.computeVertexNormals();
  const cloth = new T.Mesh(
   canopy,
   new T.MeshStandardMaterial({vertexColors: true, side: T.DoubleSide, roughness: 0.93})
  );
  cloth.castShadow = true;
  cloth.receiveShadow = true;
  k.attach(cloth, [0, 0, 0]);
  k.post([0, 2.558, 0], 0.043, 0.03, 0.068, linen, 8);
 });
}

function furniture(k: Kit) {
 for (const [x, z, yaw] of cafeTables)
  k.at([x, cafeHeight(z), z], yaw, () => {
   k.post([0, 0.376, 0], 0.044, 0.034, 0.746, iron, 8);
   for (const dx of [-1, 1])
    for (const dz of [-1, 1]) k.bar([0, 0.14, 0], [dx * 0.28, 0.04, dz * 0.28], 0.022, 0x625f58, 6);
   k.box([0, 0.761, 0], [0.78, 0.045, 0.69], 0xa1a09a);
   for (const s of [-1, 1]) {
    k.box([s * 0.137, 0.787, s * 0.19], [0.124, 0.007, 0.189], 0x85332f);
    k.post([-s * 0.073, 0.788, s * 0.2], 0.09, 0.09, 0.012, 0xe8e5d9, 13);
    k.post([s * 0.14, 0.829, s * 0.073], 0.026, 0.036, 0.078, 0x9ba4a0, 9, 'glass');
    k.at([0, 0, s * 0.735], s === 1 ? Math.PI : 0, () => {
     const frame = 0xaaa99f;
     k.box([0, 0.439, 0.022], [0.436, 0.047, 0.415], 0x48423d);
     k.box([0, 0.702, -0.194], [0.397, 0.303, 0.033], 0x66594b);
     for (let i = -8; i <= 8; i++) {
      const u = i * 0.021;
      k.bar([u, 0.561, -0.168], [u, 0.841, -0.168], 0.006, i % 3 ? 0x827669 : 0xa18e77, 4);
     }
     for (const d of [-1, 1]) {
      const a = 0.218 * d;
      k.bar([a, 0.025, 0.222], [a, 0.491, 0.176], 0.015, frame);
      k.bar([a, 0.025, -0.23], [a, 0.862, -0.21], 0.016, frame);
      k.bar([a, 0.577, 0.17], [a, 0.631, -0.206], 0.016, frame);
      k.bar([a, 0.474, 0.22], [a, 0.577, 0.17], 0.015, frame);
     }
     k.bar([-0.218, 0.861, -0.21], [0.218, 0.861, -0.21], 0.017, frame);
    });
   }
  });
 for (const [x, z, r] of [
  [-126.85, -147.2, 1.49],
  [-125.16, -152.41, 0.12],
  [-128.03, -148.77, 0.12]
 ])
  parasol(k, x, z, r);
 // The opposite lawn terrace has smaller ivory parasols over the existing seating.
 for (const [x, z] of [
  [-126.12, -166.97],
  [-126.96, -171.76],
  [-119.66, -168.11]
 ]) {
  const y = terraceHeight(x, z);
  if (y !== undefined) parasol(k, x, z, 1.28, y + 0.026);
 }
}

function streetEdge(k: Kit) {
 const street = cafeOutline.slice(7).concat([cafeOutline[0]]);
 for (let i = 1; i < street.length; i++) {
  const [x, z] = street[i - 1],
   [u, v] = street[i];
  const dx = u - x,
   dz = v - z,
   width = Math.hypot(dx, dz);
  const n = Math.ceil(width / 0.71);
  const corner = (t: number, inward: number): P => {
   const b = z + dz * t + (dx * inward) / width;
   return [x + dx * t - (dz * inward) / width, cafeHeight(b) + 0.008, b];
  };
  for (let j = 0; j < n; j++) {
   const first = (j + 0.009) / n,
    last = (j + 0.991) / n;
   panel(
    k,
    corner(first, 0.018),
    corner(first, 0.29),
    corner(last, 0.29),
    corner(last, 0.018),
    j % 3 ? sill : 0xa5a09a
   );
  }
 }
 k.at([-126.11, cafeHeight(-146.37), -146.37], -0.19, () => {
  k.box([0, 0.22, 0], [1.62, 0.44, 0.37], 0x929390);
  k.box([0, 0.46, 0], [1.69, 0.058, 0.42], 0xa7a8a4);
 });
}

function rails(k: Kit) {
 const segments = [
  [
   [-125.57, -154.72],
   [-121.72, -154.76]
  ],
  [
   [-121.72, -154.76],
   [-121.78, -151.0]
  ],
  [
   [-123.74, -147.66],
   [-125.54, -146.15]
  ]
 ];
 for (const [[x, z], [u, v]] of segments) {
  const y = cafeHeight(z),
   h = cafeHeight(v),
   length = Math.hypot(u - x, v - z);
  k.bar([x, y + 0.102, z], [u, h + 0.102, v], 0.097, 0x676258, 4);
  for (const level of [0.21, 0.98]) k.bar([x, y + level, z], [u, h + level, v], level > 0.5 ? 0.032 : 0.018, iron, 6);
  const count = Math.ceil(length / 0.135);
  for (let i = 0; i <= count; i++) {
   const t = i / count,
    a = x + (u - x) * t,
    b = z + (v - z) * t,
    c = cafeHeight(b);
   k.bar([a, c + 0.106, b], [a, c + 0.98, b], i % 7 === 0 ? 0.021 : 0.011, iron, 4);
  }
 }
 const leaves = new T.IcosahedronGeometry(1);
 for (const [x, z] of [
  [-121.82, -152.37],
  [-124.78, -146.81]
 ]) {
  const y = cafeHeight(z);
  for (let i = 0; i < 63; i++) {
   const a = k.random(),
    b = k.random(),
    c = k.random();
   k.add(
    leaves,
    [x + (a - 0.5) * 0.52, y + 0.24 + c * 0.73, z + (b - 0.5) * 1.36],
    [0x3d5131, 0x526839, 0x677745, 0x39492d][i % 4],
    'leaves',
    [0.08 + a * 0.1, 0.065 + b * 0.095, 0.09 + c * 0.09]
   );
  }
 }
 const x = -125.61,
  z = -154.69,
  y = cafeHeight(z);
 k.lamp(x, y + 0.03, z, 2.79);
 k.at([x, y, z], -0.34, () => {
  const arrow = new T.Shape()
   .moveTo(-1.03, 0)
   .lineTo(-0.88, 0.12)
   .lineTo(0.14, 0.12)
   .lineTo(0.14, -0.12)
   .lineTo(-0.88, -0.12)
   .closePath();
  k.add(new T.ExtrudeGeometry(arrow, {depth: 0.033, bevelEnabled: false}), [0, 2.46, 0.041], 0x387679);
  k.box([-0.42, 2.47, 0.077], [0.61, 0.022, 0.011], 0xbfcac1);
 });
}

export function stairCafe(g: Geography, night: {value: number}, pool: PlaceFinishes) {
 const kit = new Kit(g);
 frontage(kit, night);
 furniture(kit);
 rails(kit);
 streetEdge(kit);
 const group = kit.build('Café de la Collégiale', night, pool);
 group.add(balcony(g, night));
 return group;
}

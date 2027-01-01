import * as T from 'three';
import {type Kit, glass} from '../places/shared/kit';

// Horizontal sections from sill to roof, with clipped corners for the lights.
type Section = [number, number, number, number, number];
function shell(k: Kit, rings: Section[], paint: number) {
 k.add(carShell(rings), [0, 0, 0], paint);
}
export function carShell(rings: Section[]) {
 const vertices: number[] = [];
 for (const [y, a, b, w, c] of rings) {
  vertices.push(
   a,
   y,
   w - c,
   a + c,
   y,
   w,
   b - c,
   y,
   w,
   b,
   y,
   w - c,
   b,
   y,
   c - w,
   b - c,
   y,
   -w,
   a + c,
   y,
   -w,
   a,
   y,
   c - w
  );
 }
 const indices: number[] = [];
 for (let i = 0; i < rings.length - 1; i++)
  for (let j = 0; j < 8; j++) {
   const u = i * 8 + j,
    v = i * 8 + ((j + 1) % 8);
   indices.push(u, v, u + 8, v, v + 8, u + 8);
  }
 const last = vertices.length / 3 - 8;
 for (let j = 1; j < 7; j++) indices.push(last, last + j, last + j + 1, 0, j + 1, j);
 const geo = new T.BufferGeometry();
 geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
 geo.setIndex(indices);
 const flat = geo.toNonIndexed();
 flat.computeVertexNormals();
 return flat;
}

export function motorcar(k: Kit, paint: number, style: number, parked = false) {
 const wheelRanges: [number, number][] = [];
 const trim = 0x272b2c,
  silver = 0xc5c7c6;
 const tail = [-1.54, -1.12, -1.43][style],
  h = [1.53, 1.41, 1.61][style];
 const rear = style === 1 ? -1.73 : -1.94;
 shell(
  k,
  [
   [0.225, -2.01, 1.96, 0.81, 0.17],
   [0.414, -2.122, 2.11, 0.876, 0.163],
   [0.715, -2.095, 2.087, 0.902, 0.165],
   [0.811, -2.065, 1.972, 0.892, 0.173],
   [0.916, -2.01, 1.089, 0.851, 0.131]
  ],
  paint
 );
 shell(
  k,
  [
   [0.917, rear, 1.074, 0.843, 0.109],
   [h - 0.076, tail, 0.319, 0.693, 0.096]
  ],
  glass
 );
 shell(
  k,
  [
   [h - 0.074, tail - 0.038, 0.343, 0.707, 0.096],
   [h, tail + 0.04, 0.238, 0.628, 0.131]
  ],
  paint
 );
 for (const s of [-1, 1]) {
  k.bar([1.006, 0.916, s * 0.818], [0.26, h - 0.047, s * 0.668], 0.048, paint);
  k.bar([rear + 0.05, 0.91, s * 0.823], [tail + 0.05, h - 0.047, s * 0.681], 0.084, paint);
  k.bar([-0.36, 0.913, s * 0.84], [-0.397, h - 0.047, s * 0.685], 0.049, trim);
  k.bar([rear + 0.09, 0.915, s * 0.85], [0.968, 0.915, s * 0.85], 0.021, silver);
  k.box([0.819, 0.945, s * 0.904], [0.081, 0.046, 0.235], trim);
  k.box([0.835, 1.013, s * 1.007], [0.157, 0.109, 0.189], paint);
  k.box([0.75, 1.015, s * 1.007], [0.024, 0.081, 0.155], silver);
  k.box([0, 0.302, s * 0.858], [2.01, 0.09, 0.039], trim);
  for (const x of [-1.186, -0.207]) k.box([x, 0.788, s * 0.901], [0.168, 0.034, 0.028], silver);
  for (const d of [-1, 1]) {
   const x = d * 1.34;
   if (parked) {
    for (const [radius, z, depth, tone] of [
     [0.322, 0.85, 0.205, trim],
     [0.18, 0.959, 0.018, silver]
    ])
     k.add(new T.CylinderGeometry(radius, radius, depth, 12).rotateX(Math.PI / 2), [x, 0.322, z * s], tone);
    k.box([2.094 * d, 0.701, s * 0.557], [0.065, 0.125, 0.371], d > 0 ? 0xe6e2d5 : 0x982219);
    continue;
   }
   k.add(new T.CylinderGeometry(0.343, 0.343, 0.042, 18).rotateX(Math.PI / 2), [x, 0.343, 0.897 * s], trim);
   const start = k.solidVertexCount;
   for (const [r, z, w, color] of [
    [0.322, 0.851, 0.226, 0x191b1e],
    [0.211, 0.967, 0.026, silver],
    [0.163, 0.981, 0.014, trim],
    [0.084, 0.995, 0.025, silver]
   ])
    k.add(new T.CylinderGeometry(r, r, w, 20).rotateX(Math.PI / 2), [x, 0.322, z * s], color);
   for (let i = 0; i < 6; i++) {
    const t = (i * Math.PI) / 3;
    k.bar([x, 0.322, 0.992 * s], [x + 0.185 * Math.cos(t), 0.322 + 0.185 * Math.sin(t), 0.992 * s], 0.025, silver, 5);
   }
   wheelRanges.push([start, k.solidVertexCount]);
   k.box([2.094 * d, 0.701, s * 0.557], [0.065, 0.125, 0.371], d > 0 ? 0xfff7e3 : 0xb82216, d > 0 ? 'lamp' : 'solid');
  }
 }
 k.box([2.099, 0.479, 0], [0.065, 0.161, 1.342], trim);
 k.box([2.101, 0.703, 0], [0.058, 0.148, 0.712], trim);
 k.box([2.14, 0.703, 0], [0.028, 0.076, 0.073], silver);
 for (const s of [-1, 1]) k.box([2.14 * s, 0.515, 0], [0.034, 0.113, 0.405], 0xf4f3ea);
 return wheelRanges;
}

// Wheels stay in the painted body draw. Only the two angle pairs change.
export function bindCarWheels(body: T.Group, ranges: [number, number][]) {
 const mesh = body.getObjectByName('Auto solid') as T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>;
 const mask = new Uint8Array(mesh.geometry.attributes.position.count);
 for (const [start, end] of ranges) mask.fill(1, start, end);
 mesh.geometry.setAttribute('wheel', new T.BufferAttribute(mask, 1));
 const pose = new T.Vector4(1, 0, 1, 0);
 body.userData.wheelPose = pose;
 const material = mesh.material,
  compile = material.onBeforeCompile;
 material.customProgramCacheKey = () => 'place-car-wheels';
 material.onBeforeCompile = (shader, renderer) => {
  compile.call(material, shader, renderer);
  shader.uniforms.uAxles = {value: pose};
  shader.vertexShader =
   `
   attribute float wheel;
   uniform vec4 uAxles;
   vec3 turnWheel(vec3 v) {
    v.xy=mat2(uAxles.x,-uAxles.y,uAxles.y,uAxles.x)*v.xy;
    if(position.x>0.)v.xz=mat2(uAxles.z,-uAxles.w,uAxles.w,uAxles.z)*v.xz;
    return v;
   }
  ` +
   shader.vertexShader
    .replace(
     '#include <beginnormal_vertex>',
     `
    #include <beginnormal_vertex>
    if(wheel>.5)objectNormal=turnWheel(objectNormal);
   `
    )
    .replace(
     '#include <begin_vertex>',
     `
    #include <begin_vertex>
    if(wheel>.5){
     vec3 axle=vec3(sign(position.x)*1.34,.322,sign(position.z)*.851);
     transformed=axle+turnWheel(position-axle);
    }
   `
    );
 };
 return (distance: number, angle: number) => {
  const spin = distance / 0.322;
  pose.set(Math.cos(spin), Math.sin(spin), Math.cos(angle), Math.sin(angle));
 };
}

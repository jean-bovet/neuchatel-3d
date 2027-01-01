import * as T from 'three';
import type {CameraGround} from './cameraGround';
import {randomSequence} from './planting';
import {seasonAppearance} from './season';

// Reuse one half-metre square. Randomly turn it at each location, keeping
// its roots on the local slope. The outer blades arch away from the centre.
export function shortGrass(ground: CameraGround, phone: boolean, lawn: (x: number, z: number) => boolean) {
 const radius = phone ? 7 : 9;
 const rand = randomSequence(3527);
 // A jittered root in every cell keeps adjacent fans overlapping. The
 // shorter blades between the curved ones need just one triangle each.
 const across = phone ? 5 : 6;
 const positions: number[] = [],
  colors: number[] = [],
  normals: number[] = [],
  indices: number[] = [],
  tufts: number[] = [];
 for (let i = 0; i < across * across; i++) {
  const x = (((i % across) + 0.5) / across) * 0.5 - 0.25,
   z = ((Math.floor(i / across) + 0.5) / across) * 0.5 - 0.25;
  const height = 0.094 + 0.027 * rand(),
   phase = rand() * Math.PI * 2;
  const count = phone ? 7 : 10;
  for (let j = 0; j < count; j++) {
   const angle = phase + j * 2.4,
    dx = Math.cos(angle),
    dz = Math.sin(angle);
   const spread = Math.sqrt(j / count),
    h = height * (1 - 0.29 * spread) * (0.89 + 0.21 * rand());
   const tone = 0.82 + 0.34 * rand(),
    width = 0.004 + 0.003 * rand();
   const curved = j % 3 === 1 && !phone;
   const n = positions.length / 3;
   for (let k = 0; k < (curved ? 5 : 3); k++) {
    const t = k < 2 ? 0 : curved && k < 4 ? 0.57 : 1;
    const side = t === 1 ? 0 : k % 2 ? 1 : -1;
    const run = spread * (0.032 + 0.023 * t + 0.038 * t * t);
    const edge = side * width * (1 - 0.54 * t);
    positions.push(x + dx * run - dz * edge, t * h - 0.007 * (1 - t), z + dz * run + dx * edge);
    const light = tone * (0.46 + 0.94 * t);
    colors.push((0.049 + 0.042 * t) * light, 0.154 * light, (0.036 - 0.007 * t) * light);
    normals.push(dx * 0.39, 1, dz * 0.39);
    tufts.push(i);
   }
   indices.push(n, n + 1, n + 2);
   if (curved) indices.push(n + 2, n + 1, n + 3, n + 2, n + 3, n + 4);
  }
 }
 const geo = new T.BufferGeometry();
 geo.setIndex(indices);
 geo.setAttribute('tuft', new T.Float32BufferAttribute(tufts, 1));
 geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
 geo.setAttribute('normal', new T.Float32BufferAttribute(normals, 3));
 geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
 const mat = new T.MeshStandardMaterial({vertexColors: true, side: T.DoubleSide, roughness: 1});
 mat.userData.seasonGrass = '1.';
 mat.onBeforeCompile = s => {
  // Both sides of a thin blade receive the same upward canopy light.
  s.fragmentShader = s.fragmentShader.replace(
   '#include <normal_fragment_begin>',
   '#include <normal_fragment_begin>\nnormal*=faceDirection;'
  );
  s.uniforms.grassRange = {value: radius};
  s.vertexShader =
   'uniform float grassRange; attribute float tuft;\n' +
   s.vertexShader.replace(
    '#include <begin_vertex>',
    `
   vec3 transformed=position;
   vec3 root=instanceMatrix[3].xyz;
   vec3 hash=fract(vec3(root.x,root.z,tuft+1.)*vec3(.1031,.103,.0973));
   hash+=dot(hash,hash.yzx+33.33);
   vec3 jitter=fract((hash.xxy+hash.yzz)*hash.zyx);
   vec2 land=(instanceMatrix*vec4(position,1.)).xz;
   float growth=.9+.12*sin(3.1*land.x+1.5*land.y)*cos(2.8*land.y);
   transformed.xz+=(jitter.xy-.5)*.066;
   transformed.xz+=position.y*vec2(.23,.06)*growth;
   float reach=distance(root,cameraPosition);
   transformed.y=mix(position.y*growth*(.85+.3*jitter.z),-.016,smoothstep(grassRange*.42,grassRange-1.,reach));`
   );
 };
 const mesh = new T.InstancedMesh(geo, mat, 16 * radius * radius);
 mesh.name = 'Short grass';
 mesh.visible = false;
 mesh.count = 0;
 mesh.frustumCulled = false;
 mesh.receiveShadow = true;
 mesh.userData.excludeFromAO = true;
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
 // Cache the ground fits separately so turning only filters the nearby patches.
 const fits = new Float32Array(mesh.instanceMatrix.array.length);
 const m = new T.Matrix4(),
  projection = new T.Matrix4(),
  view = new T.Matrix4();
 const frustum = new T.Frustum(),
  bounds = new T.Sphere(new T.Vector3(), 0.58);
 let count = 0;
 let maskVersion = -1,
  lastY = NaN,
  lastX = NaN,
  lastZ = NaN;
 function update(eye: T.Vector3, travelling: boolean, version: number, camera?: T.PerspectiveCamera) {
  mesh.visible = false;
  if (travelling || seasonAppearance.value.z > 0.85 || Math.abs(eye.y - ground.height(eye.x, eye.z)) > radius + 3)
   return;
  const cx = Math.round(eye.x),
   cz = Math.round(eye.z);
  const refresh = cx !== lastX || cz !== lastZ || Math.abs(eye.y - lastY) > 1 || maskVersion !== version;
  if (refresh) {
   lastX = cx;
   lastY = eye.y;
   lastZ = cz;
   maskVersion = version;
   count = 0;
   for (let x = cx - radius + 0.25; x < cx + radius; x += 0.5)
    for (let z = cz - radius + 0.25; z < cz + radius; z += 0.5) {
     if ((x - cx) ** 2 + (z - cz) ** 2 >= radius * radius || !lawn(x, z)) continue;
     const y = ground.height(x, z);
     if (Math.abs(y - eye.y) > radius + 1 || y < 0.2 || (ground.roofs?.top(x, z) ?? -Infinity) > y) continue;
     const a = 4 * (ground.height(x + 0.25, z) - y),
      b = 4 * (ground.height(x, z + 0.25) - y);
     if (a * a + b * b > 0.55) continue;
     const turn = (Math.imul(x * 4, 73856093) ^ Math.imul(z * 4, 19349663)) >>> 30;
     const u = Math.cos((turn * Math.PI) / 2),
      v = Math.sin((turn * Math.PI) / 2);
     m.set(u, 0, -v, x, a * u + b * v, 1, b * u - a * v, y, v, 0, u, z, 0, 0, 0, 1);
     m.toArray(fits, 16 * count++);
    }
  }
  if (camera) {
   camera.updateMatrixWorld();
   projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
  }
  if (refresh || !projection.equals(view)) {
   view.copy(projection);
   if (camera) frustum.setFromProjectionMatrix(view);
   mesh.count = 0;
   for (let i = 0; i < count; i++) {
    const offset = 16 * i;
    bounds.center.fromArray(fits, offset + 12);
    if (camera && !frustum.intersectsSphere(bounds)) continue;
    mesh.setMatrixAt(mesh.count++, m.fromArray(fits, offset));
   }
   mesh.instanceMatrix.needsUpdate = true;
  }
  mesh.visible = mesh.count > 0;
 }
 return {mesh, update};
}

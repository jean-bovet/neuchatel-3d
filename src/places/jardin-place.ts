import * as T from 'three';
import {randomSequence} from '../ground/planting';
import {Kit, type Place, type XY, cream} from './shared/kit';
import {walk, strip} from './shared/ground';
import {lawn, paths, trees, rows, benches, beds, pond} from './jardinData';
import {fountainWater} from './shared/fountain';
import {gardenFlower} from '../ground/plantDetails';
import {winterBare} from '../ground/season';

export function surface(
 k: Kit,
 ring: XY[],
 lift: number,
 tone: number,
 flowers = false,
 grass = ring === lawn,
 instanced = false
) {
 const points = ring.map(([x, z]) => new T.Vector2(x, z));
 const coords: number[] = [],
  colors: number[] = [];
 const base = new T.Color(tone);
 const blooms = flowers ? [gardenFlower(1, tone), gardenFlower(2, tone), gardenFlower(0, 0xffdf9c)] : [];
 const placements = blooms.map(() => [] as T.Matrix4[]);
 function triangle(a: T.Vector2, b: T.Vector2, c: T.Vector2) {
  const ab = a.distanceToSquared(b),
   bc = b.distanceToSquared(c),
   ca = c.distanceToSquared(a);
  if (Math.max(ab, bc, ca) > 16) {
   if (bc > ab && bc >= ca) return triangle(b, c, a);
   if (ca > ab && ca > bc) return triangle(c, a, b);
   const m = a.clone().lerp(b, 0.5);
   triangle(a, m, c);
   triangle(m, b, c);
   return;
  }
  for (const p of [a, b, c]) {
   coords.push(p.x, k.height(p.x, p.y) + lift, p.y);
   if (grass) {
    const band = Math.sin(p.x * 0.63 - p.y * 1.07);
    const v = 0.85 + 0.081 * band + 0.078 * Math.cos(p.x * 0.24 - p.y * 0.18) + 0.05 * Math.sin(p.y * 2);
    colors.push(base.r * v, base.g * v, base.b * v);
   }
  }
  if (!flowers) return;
  const area = Math.abs(b.clone().sub(a).cross(c.clone().sub(a))) / 2;
  for (let i = Math.floor(area * 2.7 + k.random()); i > 0; i--) {
   const p = a
    .clone()
    .lerp(b, k.random())
    .lerp(c, 1 - Math.sqrt(k.random()));
   const type = k.random() < 0.7 ? Math.floor(k.random() * 2) : 2;
   const y = k.height(p.x, p.y) + lift;
   for (let n = 0; n < 3; n++) {
    const a = p.x + p.y + n * 2.094;
    const scale = 0.86 + 0.33 * Math.sin(a * 3.41) ** 2;
    if (instanced) {
     placements[type].push(
      new T.Matrix4()
       .makeRotationY(a)
       .scale(new T.Vector3(scale, scale, scale))
       .setPosition(p.x + 0.16 * Math.cos(a), y, p.y + 0.16 * Math.sin(a))
     );
     continue;
    }
    k.add(
     blooms[type],
     [p.x + 0.16 * Math.cos(a), y, p.y + 0.16 * Math.sin(a)],
     0xffffff,
     'solid',
     [scale, scale, scale],
     new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), a)
    );
   }
  }
 }
 for (const [i, j, m] of T.ShapeUtils.triangulateShape(points, [])) triangle(points[i], points[m], points[j]);
 if (instanced) {
  const lod = new T.LOD(),
   detail = new T.Group();
  const centre = new T.Box3()
   .setFromPoints(placements.flat().map(m => new T.Vector3().setFromMatrixPosition(m)))
   .getCenter(new T.Vector3());
  const mat = new T.MeshStandardMaterial({vertexColors: true, side: T.DoubleSide});
  placements.forEach((matrices, i) => {
   if (!matrices.length) return;
   const mesh = new T.InstancedMesh(blooms[i], mat, matrices.length);
   matrices.forEach((m, j) => mesh.setMatrixAt(j, m));
   mesh.position.copy(centre).negate();
   // The level of detail switches the group: the season switches each bed.
   detail.add(winterBare(mesh));
  });
  lod.addLevel(detail, 0);
  lod.addLevel(new T.Group(), 165);
  k.attach(lod, [centre.x, centre.y, centre.z]);
 }
 const geo = new T.BufferGeometry();
 geo.setAttribute('position', new T.Float32BufferAttribute(coords, 3));
 geo.computeVertexNormals();
 if (colors.length) geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
 k.pavement.add(geo, [0, 0, 0], flowers && !instanced ? 0x66573d : tone, 'asphalt');
}

export const place: Place = {draw: jardin, live: true};
function jardin(k: Kit) {
 surface(k, lawn, 0.144, 0x758f45);
 for (const [i, path] of paths.entries()) walk(k, path, i === 0 ? 4.65 : 3.25, 0xc7bda8, 0.245 + i * 0.003);
 for (const [i, bed] of beds.entries())
  surface(k, bed, 0.32, [0xc93b55, 0xea6940, 0xe7b487, 0xb5517a][i % 4], true, false, true);
 for (const [x, z] of benches) k.bench(x, k.height(x, z) + 0.22, z, 0.72);
 for (const [x, z] of trees) k.tree(x, z, 3.35, 1.4);
 for (const [a, b, seed] of rows) {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const clipped = seed === null;
  const layout = clipped ? null : randomSequence(seed);
  const n = Math.ceil(len / (clipped ? 5.4 : 10.5));
  if (clipped) strip(k, a, b, 1.42, 0x516435, 0.31);
  for (let j = 0; j < n; j++) {
   const t = (j + 0.5 + (layout ? (layout() - 0.5) * 0.33 : 0)) / n,
    x = a[0] + t * (b[0] - a[0]),
    z = a[1] + t * (b[1] - a[1]);
   layout?.(); // Keep the old radius draw in the spacing pattern, even beside a bench.
   if (benches.some(([u, v]) => Math.hypot(x - u, z - v) < 1.4)) continue;
   k.tree(x, z, clipped ? 1.77 : 3.25, clipped ? 0.16 : 1.65);
  }
 }
 for (const [x, z] of [
  [455, -236],
  [486, -259],
  [508, -274],
  [529, -290],
  [552, -306],
  [579, -323],
  [603, -354],
  [640, -382],
  [675, -391]
 ])
  k.lamp(x, k.height(x, z) + 0.24, z, 3.96);
 // Gravel clearing and tree crowns follow the local overhead image. The
 // surveyed ground slopes through the basin, but the water stays horizontal.
 const x = 602.8,
  z = -390.1;
 const edge = pond.map(([u, v]) => [x + (u - x) * 2.06, z + (v - z) * 2.06] as XY);
 surface(k, edge, 0.263, 0xbdae93);
 walk(
  k,
  [
   [592, -382],
   [599, -387],
   [606, -394],
   [615, -411]
  ],
  3.6,
  0xc7b99d,
  0.302,
  'asphalt'
 );
 const y = Math.max(...pond.map(([u, v]) => k.height(u, v))) + 0.414;
 k.post([x, y - 0.547, z], 3.87, 3.87, 1.07, 0xa49782, 40);
 k.post([x, y, z], 3.68, 3.68, 0.042, 0x48787b, 40);
 for (let i = 0; i < 40; i++) {
  const a = (i * Math.PI) / 20;
  k.at([x, y, z], a, () => k.box([0, 0.041, 3.775], [0.586, 0.223, 0.394], i % 3 ? cream : 0xd6c7a8));
 }
 k.post([x, y + 0.111, z], 0.36, 0.263, 0.256, 0x486357, 14);
 k.post([x, y + 0.286, z], 0.224, 0.137, 0.137, 0x647665, 18);
 for (let j = 0; j < 9; j++)
  k.at([x, y, z], (j * 2 * Math.PI) / 9, () => {
   k.bar([0, 0.188, 0], [0.37, 0.39, 0], 0.039, 0x465648);
   k.bar([0.295, 0.347, 0], [0.36, 0.381, 0], 0.057, 0xb59a64);
  });
 k.details.push(
  fountainWater({
   origin: [x, y + 0.026, z],
   radius: 3.637,
   sides: 40,
   count: 9,
   yaw: 0,
   start: 0.362,
   reach: 1.82,
   height: 0.361,
   lift: 0.58,
   thickness: 0.03
  })
 );
 for (const [u, v, r] of [
  [599, -396, 3.6],
  [610, -395, 4.4],
  [611, -390, 3.45],
  [596, -389, 3.3],
  [603, -380, 3.7],
  [589, -394, 4.1],
  [608, -407, 3.8],
  [621, -398, 4.2]
 ])
  k.trees.push([u, v, r]);
 for (const [u, v] of [
  [596, -393],
  [609, -388],
  [601, -383],
  [612, -398]
 ]) {
  for (let j = 0; j < 14; j++) {
   const a = j * 2.4,
    s = Math.sqrt(j) * 0.5,
    X = u + s * Math.cos(a),
    Z = v + s * Math.sin(a);
   k.add(
    new T.IcosahedronGeometry(0.531, 1).scale(1, 0.71, 1),
    [X, k.height(X, Z) + 0.48, Z],
    j % 2 ? 0x536c34 : 0x496133,
    'leaves'
   );
  }
 }
}

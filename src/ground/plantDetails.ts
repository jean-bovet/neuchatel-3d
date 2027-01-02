import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// One folded petal is a curved surface with a raised central vein and a
// scalloped lip. Radial repetition makes open daisies, cups and layered roses.
// No flat billboards or spherical substitutes for petals.
export function petalCorolla(kind = 0) {
 const points: number[] = [],
  indices: number[] = [];
 const layers = kind === 2 ? 2 : 1;
 for (let layer = 0; layer < layers; layer++) {
  const count = kind === 0 ? 8 : 5 + layer;
  const radius = layer ? 0.69 : 1;
  const cup = kind === 1 ? 0.77 : 0.14 + layer * 0.27;
  for (let petal = 0; petal < count; petal++) {
   const angle = ((petal + layer * 0.49) * 2 * Math.PI) / count;
   const c = Math.cos(angle),
    s = Math.sin(angle);
   const width = kind === 0 ? 0.28 : 0.49;
   const base = points.length / 3;
   for (let j = 0; j < 4; j++) {
    const t = j / 3,
     reach = radius * (0.13 + 0.87 * t);
    const span = width * radius * Math.sin(Math.PI * (0.09 + 0.82 * t));
    for (let side = -1; side <= 1; side++) {
     const lateral = span * side;
     const y = layer * 0.11 + cup * t * t + 0.08 * Math.sin(t * Math.PI) + 0.075 * side * side * t;
     points.push(reach * c - lateral * s, y, reach * s + lateral * c);
    }
    if (j)
     for (let i = 0; i < 2; i++) {
      const n = base + (j - 1) * 3 + i;
      indices.push(n, n + 1, n + 3, n + 1, n + 4, n + 3);
     }
   }
  }
 }
 const mesh = new T.BufferGeometry();
 mesh.setAttribute('position', new T.Float32BufferAttribute(points, 3));
 mesh.setIndex(indices);
 mesh.computeVertexNormals();
 return mesh;
}

// Mesh parts share indexed vertex colours, keeping the stem and pollen
// independent of petal hue. All dimensions are metres.
function colored(geo: T.BufferGeometry, color: number, variation = 0) {
 const p = geo.attributes.position;
 const tint = new T.Color(color);
 const array = new Float32Array(p.count * 3);
 for (let i = 0; i < p.count; i++) {
  const f = 1 + variation * (0.5 * Math.sin(p.getX(i) * 79 + p.getY(i) * 32) + 0.5 * Math.cos(p.getZ(i) * 93));
  array.set([tint.r * f, tint.g * f, tint.b * f], i * 3);
 }
 geo.deleteAttribute('uv');
 return geo.setAttribute('color', new T.BufferAttribute(array, 3));
}
export function gardenFlower(kind: number, hue: number, stem = true) {
 const size = kind === 1 ? 0.07 : 0.083;
 const height = stem ? (kind === 1 ? 0.32 : 0.24) : 0;
 const parts = [
  colored(petalCorolla(kind).scale(size, size, size).translate(0, height, 0), hue, 0.16),
  colored(
   new T.SphereGeometry(size * 0.23, 6, 4).scale(1, 0.57, 1).translate(0, height + size * 0.12, 0),
   kind === 1 ? 0x573d29 : 0xd5a039,
   0.19
  )
 ];
 if (stem) {
  parts.push(colored(new T.CylinderGeometry(0.0035, 0.0055, height, 4, 1, true).translate(0, height / 2, 0), 0x55733a));
  for (const sign of [-1, 1]) {
   const leaf = new T.BufferGeometry();
   const y = height * (sign > 0 ? 0.38 : 0.62);
   leaf.setAttribute(
    'position',
    new T.Float32BufferAttribute(
     [
      0,
      y,
      0,
      sign * 0.042,
      y + 0.032,
      0.024,
      sign * 0.085,
      y + 0.066,
      0,
      sign * 0.042,
      y + 0.032,
      -0.024,
      sign * 0.042,
      y + 0.04,
      0
     ],
     3
    )
   );
   leaf.setIndex([0, 1, 4, 1, 2, 4, 2, 3, 4, 3, 0, 4]);
   leaf.computeVertexNormals();
   parts.push(colored(leaf, sign > 0 ? 0x63864b : 0x456b32));
  }
 }
 return mergeGeometries(parts);
}

// Compact flowers for planted carpets. A folded rim catches the light
// while a second colour makes the pollen visible at terrace scale.
export function beddingFlower(hue: number) {
 const petals: number[] = [0, 0.141, 0];
 const indices: number[] = [];
 const rim = 15;
 for (let i = 0; i < rim; i++) {
  const angle = (i * Math.PI * 2) / rim;
  const radius = i % 3 === 1 ? 0.066 : 0.091;
  petals.push(radius * Math.cos(angle), 0.168 + (i % 3 === 1 ? -0.009 : 0), radius * Math.sin(angle));
  indices.push(0, 1 + ((i + 1) % rim), 1 + i);
 }
 const flower = new T.BufferGeometry();
 flower.setAttribute('position', new T.Float32BufferAttribute(petals, 3));
 flower.setIndex(indices);
 flower.computeVertexNormals();
 const leaves = new T.BufferGeometry();
 leaves.setAttribute(
  'position',
  new T.Float32BufferAttribute(
   [
    0, 0.025, 0, 0.1, 0.065, 0, 0.042, 0.045, 0.04, 0.043, 0.045, -0.04, 0, 0.048, 0, -0.09, 0.085, 0.03, -0.05, 0.068,
    -0.021, -0.031, 0.068, 0.054
   ],
   3
  )
 );
 leaves.setIndex([0, 2, 1, 0, 1, 3, 4, 6, 5, 4, 5, 7]);
 leaves.computeVertexNormals();
 return mergeGeometries([
  colored(flower, hue, 0.19),
  colored(new T.CircleGeometry(0.023, 6).rotateX(-Math.PI / 2).translate(0, 0.149, 0), 0xe9ad43),
  colored(new T.CylinderGeometry(0.003, 0.008, 0.142, 3, 1, true).translate(0, 0.071, 0), 0x59723a),
  colored(leaves, 0x48763b, 0.22)
 ]);
}

// Fruit on illustrative small garden specimens, not a claim that the
// measured crowns have been identified as apple or citrus trees.
export class FruitPlanting {
 private positions: T.Vector3[][] = [[], []];
 add(point: T.Vector3, citrus: boolean) {
  this.positions[Number(citrus)].push(point.clone());
 }
 build(group: T.Object3D) {
  const material = new T.MeshStandardMaterial({vertexColors: true, roughness: 0.46});
  for (const [kind, list] of this.positions.entries()) {
   if (!list.length) continue;
   const skin = kind
    ? new T.SphereGeometry(1, 12, 8)
    : new T.LatheGeometry(
       [
        [0, -0.76],
        [0.35, -0.91],
        [0.68, -0.86],
        [0.91, -0.46],
        [1, 0.13],
        [0.9, 0.56],
        [0.67, 0.76],
        [0.35, 0.79],
        [0, 0.56]
       ].map(([r, y]) => new T.Vector2(r, y)),
       12
      );
   const body = colored(skin, kind ? 0xe89b32 : 0x9bb94c, 0.08);
   if (!kind) {
    const p = body.attributes.position,
     color = body.attributes.color;
    const blush = new T.Color(0xc55e39),
     green = new T.Color(0x9bb94c);
    for (let i = 0; i < p.count; i++) {
     const t = T.MathUtils.smoothstep(p.getX(i) + 0.22 * p.getY(i), -0.2, 0.96);
     const c = green.clone().lerp(blush, t * 0.89);
     color.setXYZ(i, c.r, c.g, c.b);
    }
   }
   const stem = colored(new T.CylinderGeometry(0.055, 0.08, 0.43, 5).translate(0, 0.85, 0), 0x5e482e);
   const mesh = new T.InstancedMesh(mergeGeometries([body, stem]), material, list.length);
   mesh.name = kind ? 'Spring oranges' : 'Spring apples';
   mesh.visible = false;
   mesh.userData.excludeFromAO = true;
   const dummy = new T.Object3D();
   list.forEach((p, i) => {
    dummy.position.copy(p);
    dummy.rotation.set(Math.sin(i * 3.4) * 0.28, i * 2.39996, Math.cos(i * 2.1) * 0.24);
    dummy.scale.setScalar((kind ? 0.049 : 0.044) * (0.83 + 0.31 * (0.5 + 0.5 * Math.sin(i * 12.73))));
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
   });
   group.add(mesh);
  }
 }
}

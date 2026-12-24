import * as T from 'three';

export function portRocks(capacity = 3000) {
 // Fracture a single template. Coincident corners must move together.
 const stone = new T.DodecahedronGeometry(1),
  p = stone.attributes.position;
 for (let i = 0; i < p.count; i++) {
  const x = p.getX(i),
   y = p.getY(i),
   z = p.getZ(i);
  const r = 1 + 0.17 * Math.sin(7 * x + 13 * y + 4 * z);
  p.setXYZ(i, x * r + 0.16 * y, Math.min(0.84, y * r), z * r);
 }
 stone.computeVertexNormals();
 const rocks = new T.InstancedMesh(stone, new T.MeshStandardMaterial({roughness: 0.96}), capacity);
 rocks.name = 'Port riprap';
 rocks.receiveShadow = true;
 rocks.count = 0;
 return rocks;
}

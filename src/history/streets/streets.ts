import * as THREE from 'three';
import type {Geography} from '../../data/geography';
import {type Field, network} from './network.ts';
import {grove, type Plants} from './trees.ts';

// Away from the shoreline the time terrain draws two triangles per
// 20 m square, subdividing in the city insets. Interpolate their plane
// instead of dipping down to undrawn detail in the elevation survey.
function drape(g: Geography, height: Field, phone: boolean): Field {
 const tiles = g.coreTerrain ? [g.coreTerrain, ...(g.districts ?? [])] : [];
 const cache = new Map<number, number>();
 const {minX, minZ} = g.terrain;
 function sample(x: number, z: number) {
  const key = x + z * 65536;
  let h = cache.get(key);
  if (h === undefined) {
   h = height(x, z);
   cache.set(key, h);
  }
  return h;
 }
 return (x, z) => {
  const cx = minX + Math.floor((x - minX) / 20) * 20 + 10;
  const cz = minZ + Math.floor((z - minZ) / 20) * 20 + 10;
  const inset = tiles.some(t => cx > t.minX && cx < t.minX + t.width && cz > t.minZ && cz < t.minZ + t.depth);
  const side = inset ? (phone ? 10 : 5) : 20;
  const a = minX + Math.floor((x - minX) / side) * side;
  const b = minZ + Math.floor((z - minZ) / side) * side;
  const u = (x - a) / side,
   v = (z - b) / side;
  const p = sample(a + side, b),
   q = sample(a, b + side);
  const y =
   u + v <= 1
    ? sample(a, b) * (1 - u - v) + u * p + v * q
    : sample(a + side, b + side) * (u + v - 1) + (1 - v) * p + (1 - u) * q;
  return y < 6 ? height(x, z) : y;
 };
}

export async function createStreets(
 g: Geography,
 height: Field,
 formed: Field,
 phone: boolean,
 signal?: AbortSignal,
 plants?: Plants,
 ground?: THREE.BufferGeometry
) {
 signal?.throwIfAborted();
 const data = plants ?? (await (await import('../../data/cityData')).cityJson<Plants>('/data/vegetation.json'));
 signal?.throwIfAborted();
 const year = {value: 1946};
 const roads = new THREE.Group();
 const surface = drape(g, height, phone);
 const evidence = new THREE.Uniform(false);
 const ribbons = network(g, surface, formed, phone, year, ground, evidence);
 roads.add(ribbons);
 const trees = grove(g, data, surface, formed, phone, year);
 return {
  roads,
  vegetation: trees.group,
  update(value: number, showEvidence = false) {
   year.value = value;
   evidence.value = showEvidence;
  },
  dispose() {
   ribbons.geometry.dispose();
   ribbons.material.dispose();
   trees.dispose();
  }
 };
}

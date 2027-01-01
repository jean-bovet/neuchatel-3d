import * as THREE from 'three';
import {type Geography, sampleHeight, toEdge} from '../../data/geography';
import {
 alreadyDry,
 basinFront,
 coastline,
 colinJetties,
 exposed,
 fillStart,
 port,
 seyonMole,
 sheetWest,
 speed,
 station
} from './coast.ts';
import {grid} from './grid.ts';
import {harbourEdges, jetties, quays} from './quays.ts';
import {createSeyon} from './seyon.ts';
import {groundMaterial, lakeSurface, landing, pontoons} from './surfaces.ts';

export function createShore(g: Geography, phone: boolean) {
 const {lake, west, east, recent, old, changing, formed} = coastline(g.water);
 const terrain = new THREE.Group(),
  water = new THREE.Group();
 const docks = landing(),
  inner = pontoons(false),
  outer = pontoons(true);
 const edges = harbourEdges(lake, west, east);
 const basin = quays([port([149, 143]), port([149, 20]), port([297, 20]), port([297, 155])]);
 const landingWall = quays([port([144, 96]), port([165, 101]), port([191, 112])]);
 const early = jetties(colinJetties),
  mole = jetties([seyonMole]);
 water.add(lakeSurface(lake, west, east));
 function height(x: number, z: number) {
  const h = sampleHeight(g, x, z, true);
  if (toEdge(g.terrain, x, z) <= 0) return h;
  return Math.max(1.7, h);
 }
 function divisions(x: number, z: number) {
  const d = recent(x, z);
  const historic = changing(x, z);
  if (x > 1280 && x < 1450 && z < -560 && z > -680) return 8;
  if (x > 1410 && x < 1500 && z > -530 && z < -490) return 16;
  // Refine cells straddling the early bay or Bassin, even far inland today.
  if (x > sheetWest - 14 && x < 300 && z > -60 && z < 190) {
   const dry = exposed(x, z) === alreadyDry;
   for (const dx of [-10, 10])
    for (const dz of [-10, 10]) if ((exposed(x + dx, z + dz) === alreadyDry) !== dry) return phone && x < 280 ? 8 : 16;
  }
  if (Math.abs(d) < 21 || (historic && Math.abs(old(x, z)) < 21)) {
   if (x >= 280 && x < 490 && z > -130 && z < 130) return 16;
   if (x >= 180 && x < 700 && z > -200 && z < 180) return phone ? 8 : 16;
   if (historic) return 8;
   return phone ? 4 : 8;
  }
  if (d < 0 && (!historic || old(x, z) < 0)) return 0;
  if (historic && old(x, z) < 0) return phone ? 4 : 8;
  if ((g.coreTerrain && toEdge(g.coreTerrain, x, z) > 0) || g.districts?.some(t => toEdge(t, x, z) > 0))
   return phone ? 2 : 4;
  return 1;
 }
 const xyz: number[] = [],
  colours: number[] = [],
  moving: number[] = [],
  gasworks: number[] = [],
  emerging: number[] = [],
  northern: number[] = [];
 const stone = new THREE.Color(0xc4b69d),
  grass = new THREE.Color(0x98aa68),
  woods = new THREE.Color(0x667c50),
  gravel = new THREE.Color(0xb2a28a),
  color = new THREE.Color();
 const parks = (g.parks ?? []).map(r => ({r, min: Math.min(...r.map(p => p[0])), max: Math.max(...r.map(p => p[0]))}));
 function garden(x: number, z: number) {
  for (const {r, min, max} of parks) {
   if (x < min || x > max) continue;
   let inside = false;
   for (let i = 1; i < r.length; i++) {
    const a = r[i - 1],
     b = r[i];
    if (a[1] > z !== b[1] > z && x < a[0] + ((z - a[1]) * (b[0] - a[0])) / (b[1] - a[1])) inside = !inside;
   }
   if (inside) return true;
  }
  return false;
 }
 const geometry = grid(g.terrain, divisions, (x, z) => {
  const n = xyz.length / 3,
   d = recent(x, z),
   before = changing(x, z) ? old(x, z) : d,
   h = height(x, z),
   edge = toEdge(g.terrain, x, z) <= 0;
  const level = edge ? h : bank(d, h);
  xyz.push(x, level, z);
  if (!edge && before !== d && Math.min(before, d) < 2 && Math.max(before, d) > -2) {
   moving.push(n, h, before, d, speed(x, z), before > 0 ? exposed(x, z) : alreadyDry, fillStart(x, z));
   // Parts of the gasworks apron were water again by the aerial.
   // Temporary ground cannot support the modern survey or planting.
   if (before <= 0 && d > 0 && x >= 1290 && x < 1516 && z < -560 && z > -680) {
    const year = exposed(x, z);
    if (year <= 1901) gasworks.push(n, year, h, bank(before, h));
   }
  } else if (!edge && before > 0 && (changing(x, z) || (x > sheetWest && x < 196 && z > -46 && z < 210))) {
   const year = exposed(x, z);
   const [u, v] = station(x, z);
   if (u > 130 && u < 316 && v > -20 && v < 94 && (u <= 297 || year <= 1830))
    // West of the old port the 1776 water waits for its own fill.
    northern.push(n, bank(before, h), Math.max(149 - u, u - 297), v, u >= 149 && u <= 297 ? alreadyDry : year);
   else if (year > alreadyDry) emerging.push(n, bank(before, h), year);
  }
  const meadow = garden(x, z)
   ? 1
   : THREE.MathUtils.smoothstep(x - 0.4 * z, 650, 710) *
     (1 - THREE.MathUtils.smoothstep(before, 3, 14)) *
     (1 - THREE.MathUtils.smoothstep(x, 1420, 1490));
  const hill = THREE.MathUtils.smoothstep(h, 65, 165);
  const fields = 0.5 + 0.21 * Math.sin(0.013 * x + 0.029 * z) + 0.24 * Math.cos(0.019 * x - 0.014 * z);
  color
   .copy(stone)
   .lerp(grass, Math.max(meadow, 0.12 + fields * 0.3 + hill * 0.55))
   .lerp(woods, hill * (0.42 + fields * 0.55));
  if (d < 6) color.lerp(gravel, 1 - THREE.MathUtils.smoothstep(d, 2, 6));
  color.toArray(colours, 3 * n);
  return n;
 });
 const position = new THREE.Float32BufferAttribute(xyz, 3).setUsage(THREE.DynamicDrawUsage);
 geometry.setAttribute('position', position);
 geometry.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
 geometry.computeVertexNormals();
 const mesh = new THREE.Mesh(geometry, groundMaterial());
 mesh.receiveShadow = true;
 terrain.add(mesh, docks, inner, outer, edges.original, edges.inner, edges.outer, basin, landingWall, early, mole);
 const seyon = createSeyon();
 terrain.add(seyon.mesh);
 let previous = -1;
 function update(year: number) {
  const t = THREE.MathUtils.clamp(year - 1960, 0, 10);
  // The shore has no reading before Colin's plan: keep its 1776 state in earlier years.
  const date = THREE.MathUtils.clamp(year, 1776, 1970);
  if (date === previous || (date >= 1924 && date <= 1960 && previous >= 1924 && previous <= 1960)) return;
  // Restore the 1946 bank before applying any later reclamation, even on a direct jump.
  if (date < 1924 || previous < 1924) {
   for (let i = 0; i < emerging.length; i += 3) {
    position.setY(emerging[i], uncover(emerging[i + 1], date - emerging[i + 2]));
   }
   // Keep a linear slope across the coarse phone triangles at the three old quay walls.
   const front = basinFront(date);
   for (let i = 0; i < northern.length; i += 5) {
    const d = Math.max(northern[i + 2], front - northern[i + 3]);
    const h = northern[i + 1];
    const ramp = Math.min(h, Math.max(-2, d * 0.2));
    const y = THREE.MathUtils.lerp(ramp, h, THREE.MathUtils.smoothstep(date, 1890, 1891));
    position.setY(northern[i], uncover(y, date - northern[i + 4]));
   }
  }
  previous = date;
  seyon.update(date);
  for (let i = 0; i < moving.length; i += 7) {
   const h = moving[i + 1],
    a = moving[i + 2],
    b = moving[i + 3];
   const advance = Math.max(0, date - moving[i + 6]) * moving[i + 4];
   const distance = b >= a ? Math.min(b, a + advance) : Math.max(b, a - advance);
   const y = bank(distance, h);
   position.setY(moving[i], date < 1924 ? uncover(y, date - moving[i + 5]) : y);
  }
  if (date < 1923)
   for (let i = 0; i < gasworks.length; i += 4) {
    const y = uncover(gasworks[i + 2], date - gasworks[i + 1]);
    position.setY(gasworks[i], THREE.MathUtils.lerp(y, gasworks[i + 3], THREE.MathUtils.smoothstep(date, 1909, 1923)));
   }
  position.needsUpdate = true;
  // Colin's jetties go with the Bassin, the mole with the former mouth.
  early.visible = date < 1826;
  mole.visible = date < 1848;
  landingWall.position.y =
   -2.5 * (1 - THREE.MathUtils.smoothstep(date, 1844, 1847) + THREE.MathUtils.smoothstep(date, 1886, 1890));
  landingWall.visible = date > 1844 && date < 1890;
  basin.position.y =
   -2.5 * (1 - THREE.MathUtils.smoothstep(date, 1854, 1859) + THREE.MathUtils.smoothstep(date, 1877, 1879));
  basin.visible = date > 1854 && date < 1879;
  const rise = 1 - THREE.MathUtils.smoothstep(date, 1889, 1890);
  docks.position.y = -3 * (rise + THREE.MathUtils.smoothstep(t, 0, 1));
  docks.visible = date > 1889 && t < 1;
  inner.position.y = -1.4 * (1 - THREE.MathUtils.smoothstep(t, 1, 2));
  inner.visible = t > 1;
  outer.position.y = -1.4 * (1 - THREE.MathUtils.smoothstep(t, 9, 10));
  outer.visible = t > 9;
  edges.original.position.y = -2.5 * (rise + THREE.MathUtils.smoothstep(t, 0, 0.18));
  edges.original.visible = date > 1889 && t < 0.18;
  edges.inner.position.y = -2.5 * (1 - THREE.MathUtils.smoothstep(t, 1, 2));
  edges.inner.visible = t > 1;
  edges.outer.position.y = -7 * (1 - THREE.MathUtils.smoothstep(t, 9, 10));
  edges.outer.visible = t > 9;
 }
 function dispose() {
  const materials = new Set<THREE.Material>();
  for (const group of [terrain, water]) {
   group.traverse(child => {
    if (child instanceof THREE.Mesh) {
     child.geometry.dispose();
     materials.add(child.material);
    }
   });
   group.clear();
  }
  for (const material of materials) material.dispose();
 }
 return {terrain, ground: geometry, water, height, formed, update, dispose};
}

function bank(distance: number, h: number) {
 return distance >= 0 ? h * Math.min(1, distance / 1.2) : Math.max(-2, 1.7 * distance);
}

// Short continuous ramp through zero, centred on the same date returned to streets and blocks.
function uncover(y: number, elapsed: number) {
 return Math.min(y, Math.max(-2, elapsed * 12));
}

import type {Geography} from '../data/geography';
import type {CameraGround} from '../ground/cameraGround';
import type {Audit, Batch} from './network';
import {roadOffsets} from './rail';

// One character per OSM segment, classified from the swissALTI3D 2 m
// profile. + climbs, - descends and = connects flights (grade at most
// 12%). The fitted 4 m terrain supplies the actual tread levels.
// Recorbe, Gratte-Semelle, Pierre-qui-Roule, Saint-Jean, Sorcière and
// Immobilière. Leave the separate rail passage and its flight alone.
const flights: Record<number, string> = {
 1237788725: '+',
 1237788726: '+',
 1237788729: '+',
 272460662: '++++=',
 1085570843: '+++=',
 34374794: '--',
 34374796: '=--',
 27157859: '---',
 356065470: '-',
 356065471: '-',
 214802701: '++=+',
 111648397: '=++=',
 373750006: '+++'
};

// A single stepped strip replaces both the long diagonal bedding triangles
// and the isolated flights above them. Adjacent segments share a mitre.
export function centreSteps(
 g: Geography,
 ground: CameraGround,
 batch: Batch,
 radii: Map<string, number>,
 audit?: Audit
) {
 const {positions, colors, edges, indices} = batch;
 if (!g.surfaceAreaIds) return;
 for (const {id, kind, points: axis} of g.roads) {
  if (kind !== 'steps' || !id || !flights[id]) continue;
  // Sorcière has a paved run below the top flight. Estimated breaks
  // on the mapped axis from the 2 m survey and the view downhill.
  const points = id === 214802701 ? [axis[0], axis[1], [-346.62, -436], [-347.14, -443], axis[2]] : axis;
  g.surfaceAreaIds.add(id);
  const offsets = roadOffsets(points, 0.78);
  let distance = 0;
  let previous: number | undefined;
  for (let i = 1; i < points.length; i++) {
   const a = points[i - 1],
    b = points[i],
    dx = b[0] - a[0],
    dz = b[1] - a[1],
    length = Math.hypot(dx, dz);
   // At Recorbe the lane stops square at the last riser. Its junction
   // radius would erase the last 1.7 m of the upper flight.
   const head = radii.get(String(a)) ?? 0,
    tail = id === 1237788725 ? 0 : (radii.get(String(b)) ?? 0);
   const span = length - head - tail;
   distance += length;
   if (span <= 0) continue;
   audit?.(id, 'legacy', span, distance - length + head);
   const direction = flights[id][i - 1];
   const steps = direction !== '=';
   const count = Math.ceil(span / 0.36);
   function section(j: number) {
    const t = (head + (span * j) / count) / length,
     x = a[0] + dx * t,
     z = a[1] + dz * t;
    const u = offsets[i - 1][0] * (1 - t) + offsets[i][0] * t,
     v = offsets[i - 1][1] * (1 - t) + offsets[i][1] * t;
    const left = ground.height(x + u, z + v),
     right = ground.height(x - u, z - v);
    // The high bank can cover an outer edge. Keep the centre close
    // to the surveyed walk, particularly above the rail portal.
    const centre = ground.height(x, z);
    // The inserted breaks are inside the walk, not junctions. Keep
    // the paving clear of the bank across both sides of each break.
    const margin = id === 214802701 && z < -432 && z > -446 ? 0.32 : Math.min(0.15, 0.15 * length * Math.min(t, 1 - t));
    const h = Math.max(centre, Math.min(centre + margin, Math.max(left, right))) + 0.065;
    return {x, z, u, v, h, left, right};
   }
   // Sample both banks first. A crest can lengthen a landing but should
   // never introduce a reverse step. Space risers by height, not distance.
   const rows = Array.from({length: count + 1}, (_, j) => section(j));
   const up = direction === '+';
   if (steps)
    for (let j = 1; j <= count; j++) {
     const k = up ? j : count - j;
     rows[k].h = Math.max(rows[k].h, rows[k + (up ? -1 : 1)].h);
    }
   const gain = rows[count].h - rows[0].h;
   const runs = steps ? Math.max(1, Math.round(Math.abs(gain) / 0.16)) : count;
   let p = rows[0],
    cursor = 1;
   for (let j = 1; j <= runs; j++) {
    let q = steps ? rows[count] : rows[j];
    if (steps && j < runs) {
     const h = rows[0].h + (gain * j) / runs;
     while (cursor < count && (up ? rows[cursor].h < h : rows[cursor].h > h)) cursor++;
     const low = rows[cursor - 1].h;
     q = section(cursor - 1 + (h - low) / (rows[cursor].h - low));
     q.h = h;
    }
    const top = Math.max(p.h, q.h);
    const start = steps ? top : p.h,
     end = steps ? top : q.h;
    const k = positions.length / 3;
    for (const [r, h] of [
     [p, start],
     [q, end]
    ] as const) {
     for (const s of [-1, 1]) {
      positions.push(r.x + s * r.u, h, r.z + s * r.v);
      colors.push(0.39, 0.36, 0.31);
      edges.push(r === p ? 0.245 : 0.675, s * 0.78);
     }
    }
    indices.push(k, k + 1, k + 2, k + 2, k + 1, k + 3);
    // Close each riser and the downhill face against the bank.
    const face = (r: typeof p, bottom: number, top: number) => {
     const n = positions.length / 3;
     for (const h of [bottom, top])
      for (const s of [-1, 1]) {
       positions.push(r.x + s * r.u, h, r.z + s * r.v);
       colors.push(0.2, 0.18, 0.15);
       edges.push(0, 0);
      }
     indices.push(n, n + 1, n + 2, n + 2, n + 1, n + 3);
    };
    if (previous === undefined || Math.abs(previous - start) > 0.001)
     face(p, previous ?? Math.min(p.left, p.right, p.h) - 0.12, start);
    if (i === points.length - 1 && j === runs) face(q, end, Math.min(q.left, q.right, q.h) - 0.12);
    for (const s of [-1, 1]) {
     const n = positions.length / 3;
     for (const [r, h] of [
      [p, start],
      [q, end]
     ] as const) {
      const x = r.x + s * r.u,
       z = r.z + s * r.v;
      positions.push(x, h, z, x, (s > 0 ? r.left : r.right) - 0.12, z);
      colors.push(0.29, 0.27, 0.24, 0.14, 0.13, 0.11);
      edges.push(0, 0, 0, 0);
     }
     indices.push(n, n + 1, n + 2, n + 2, n + 1, n + 3);
    }
    previous = end;
    p = q;
   }
  }
 }
}

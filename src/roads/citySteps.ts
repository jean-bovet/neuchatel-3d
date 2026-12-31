import {inside, sampleHeight, type Geography} from '../data/geography';
import type {CameraGround} from '../ground/cameraGround';
import type {Pavements} from './pavements';
import {evoleWall} from './evoleSteps';

// Flight starts, keyed by rounded local east * 10000 + south. Path
// triangles either enter a tread or leave over 46 cm exposed.
const blocked = new Set([
 5849167, 4899105, 4839083, 319255, 599331, 549322, 3169591, 769703, -27879908, -27879911, -27889913, 18489169, 4419142,
 5239134, 5229130, 20518429, 7339053, 9138994, 9108987, 9588936, 11818809, 12208873, 12188870, 13368769, -2880257,
 649266, 7779351, -3350390, -12160278, -12190288, -12260309, -7710327, -5280457, -5750435, -10420296, -8730213,
 -8341150, -7290335, 19908499, 19848492, -20540029, -26269986, -26229969, -24850029, -29199958, -28569966, -28579970,
 -28870105, -29180067, -29280135, -5160982, -5050014, -11101036, 139739, -12530190, -7549784, 3419225, 3399221, 3299202,
 19798998, 19588971, 2409626
]);

// OSM gives the axis, not the risers. Fit short stone flights to the
// surveyed slope. Keep the existing 2 m path as bedding and landings.
export function citySteps(g: Geography, ground: CameraGround, p: Pavements, radii: Map<string, number>) {
 for (const road of g.roads) {
  if (
   road.kind !== 'steps' ||
   road.bridge ||
   road.tunnel ||
   g.surfaceAreaIds?.has(road.id!) ||
   (road as {layer?: string}).layer
  )
   continue;
  // Vieux-Châtel ends early at the kerb. A pole crosses the next site.
  // The last two have path triangles cutting through the fitted treads.
  if ([215311995, 333462936, 1018237715, 1103895337, 111648398, 363768362].includes(road.id!)) continue;
  const pts = road.points.slice(),
   evole = road.id === 740725168;
  if (evole) evoleWall(p);
  // An inset shows its stairs in the aerial image only, except those with
  // a grade: the tile is level under them, so the flights fit there too.
  if (
   pts.some(
    ([x, z]) =>
     !inside(g.terrain, x, z, 3) ||
     (g.hill && inside(g.hill, x, z, -3)) ||
     (!road.grade && g.districts?.some(t => inside(t, x, z, -3)))
   )
  )
   continue;
  // Join short survey chords only where the shared node lies within
  // 8 cm of the axis and carries no street junction. Measured flights
  // name their segment, so a stair with a rim keeps every point.
  for (let i = 1; i < pts.length - 1 && !road.rim; i++) {
   const [x, z] = pts[i - 1],
    u = pts[i][0] - x,
    v = pts[i][1] - z;
   const dx = pts[i + 1][0] - x,
    dz = pts[i + 1][1] - z;
   if (
    !radii.has(String(pts[i])) &&
    Math.abs(u * dz - v * dx) < 0.08 * Math.hypot(dx, dz) &&
    u * (dx - u) + v * (dz - v) > 0
   )
    pts.splice(i, 1);
  }
  for (let i = 1; i < pts.length; i++) {
   let a = pts[i - 1],
    b = pts[i];
   const h = (x: number, z: number) => sampleHeight(g, x, z) + 0.18;
   // On a wall the ground below says nothing about which end is higher: its
   // own levels do, where a measured flight comes down in the mapped direction.
   const down = road.rim && road.rim[i - 1] > road.rim[i] && road.flights?.some(([k]) => k === i);
   if (down || (!evole && !road.rim && h(a[0], a[1]) > h(b[0], b[1]))) [a, b] = [b, a];
   const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
   const start = (radii.get(String(a)) ?? 0) + 0.85,
    end = length - (radii.get(String(b)) ?? 0) - 0.85;
   const dx = (b[0] - a[0]) / length,
    dz = (b[1] - a[1]) / length;
   const x = (d: number, s: number) => a[0] + dx * d - dz * (evole ? s + 0.5 : s),
    z = (d: number, s: number) => a[1] + dz * d + dx * (evole ? s + 0.5 : s);
   const bed = (d: number, s: number) => h(x(d, s), z(d, s));
   // Set the datum on the uphill edge, allowing the downhill cheek
   // to carry a modest drop without tilting the walking surface.
   const high = (d: number) => Math.max(bed(d, -1), bed(d, 1));
   function draw(
    start: number,
    run: number,
    count: number,
    level: (j: number) => number,
    rise: number,
    lift: number,
    drop: number
   ) {
    for (let j = 0; j < count; j++) {
     const d = start + run * j;
     p.breakPath();
     for (const s of [-0.78, 0.78])
      p.add(x(d, s), level(j) - 0.5, z(d, s), s, dx * run, dz * run, 0.5 + lift + rise, -0.1);
    }
    // A slab over a metre deep is an open step where paths meet.
    if (run > 1) return;
    // Continuous cheek walls retain the stair bedding on the bank.
    // Reverse one edge to keep the profile normal facing up.
    for (const s of [-1, 1]) {
     p.breakPath();
     for (const j of s > 0 ? [count + 1, count, 0, -1] : [-1, 0, count, count + 1]) {
      const tip = j < 0 || j > count;
      const d = j < 0 ? start - 0.36 : j > count ? start + run * count + 0.36 : start + run * j;
      p.add(
       x(d, 0.78 * s),
       level(j) - 0.7,
       z(d, 0.78 * s),
       d,
       -dz * 0.26 * s,
       dx * 0.26 * s,
       tip ? 0.18 : 0.92 + lift,
       -drop
      );
     }
    }
   }
   // Flights with measured levels: segment, distance from its lower end to
   // the first riser, tread depth, number of treads, foot and riser height.
   // Their cheeks reach down to the ground. A single flat tread is a landing.
   // A seventh number is the height of the block under a landing on a bank, an
   // eighth its half width, where it also carries the ends of the cheeks.
   if (road.flights) {
    for (const [k, start, run, count, foot, rise, base, half = 0.78] of road.flights)
     if (k !== i) continue;
     else if (base) {
      // Two crossed slabs close all four sides.
      p.breakPath();
      for (const s of [-half, half]) p.add(x(start, s), foot - base, z(start, s), s, dx * run, dz * run, base, -base);
      p.breakPath();
      for (const d of [start, start + run])
       p.add(x(d, half), foot - base, z(d, half), d, dz * half * 2, -dx * half * 2, base, -base);
     } else draw(start, run, count, j => foot + rise * j, rise, 0, 1.2);
    // Any other segment of the same stair fits its own.
    if (road.flights.some(([k]) => k === i)) continue;
   }
   function fit(start: number, end: number): boolean {
    if (end - start < 1.3) return false;
    const low = high(start),
     gain = high(end) - low;
    const count = Math.round(gain / 0.16),
     run = (end - start) / count;
    if (count < 3 || run < 0.27 || run > 0.78) return false;
    // A coarse terrain cell may hide a cliff or an intervening landing.
    // Check both edges against the rendered triangles before committing.
    const level = (j: number) => low + (gain * j) / count;
    // Allow for the measured clearance deficit on longer path diagonals.
    let valid = true,
     lift = 0.025;
    for (let j = 0; j <= count && valid; j++)
     for (const s of [-1, 0, 1]) {
      const d = start + run * j,
       y = level(j);
      const delta = bed(d, s) - y,
       bank = ground.height(x(d, s), z(d, s)) - y;
      lift = Math.max(lift, delta + 0.025, bank + 0.025);
      if (lift > 0.11 || delta < -0.28 || bank < -0.5) valid = false;
     }
    if (!valid) return false;
    // Keep the original landing where the rendered triangles failed
    // the 5 x 5 clearance check. Do not subdivide a rejected fit.
    if (blocked.has(Math.round(x(start, 0)) * 10000 + Math.round(z(start, 0)))) return true;
    if ([49771173, 326426416, 983018527, 1023641362, 1593960831].includes(road.id!)) lift += 0.045;
    if (road.id === 36336285) lift += 0.01; // neighbouring path triangle
    draw(start, run, count, level, gain / count, lift, 0.15);
    return true;
   }
   // Re-test either side of a landing independently.
   function divide(a: number, b: number) {
    if (fit(a, b) || b - a < 4) return;
    const m = (a + b) / 2;
    divide(a, m - 0.48);
    divide(m + 0.48, b);
   }
   divide(start, end);
  }
 }
 p.breakPath();
}

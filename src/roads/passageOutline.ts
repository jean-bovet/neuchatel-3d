type Spot = [number, number];
type Point = {x: number; y: number; z: number};

/** Whether a point lies inside a closed outline. */
export const within = (outline: Spot[], x: number, z: number) =>
 outline.reduce((odd, [a, b], i) => {
  const [c, d] = outline[(i + 1) % outline.length];
  return b > z !== d > z && x < a + ((z - b) * (c - a)) / (d - b) ? !odd : odd;
 }, false);

/**
 * Keeps a hand-moved camera inside one covered way until it leaves by a mouth.
 * `outline` runs once round the way, bends included, as [x, z] corners in
 * either direction. `mouths` lists its open sides, side i running from corner
 * i to the next: use the real façade lines, however oblique. The camera slides
 * along the other sides, `room` metres off. From `top` upwards the outline does
 * not apply. The function returned goes into `keeps` in `cameraGround.ts` and
 * tells whether it moved the camera.
 */
export function passageKeep(outline: Spot[], mouths: number[], top: (x: number, z: number) => number, room = 0.4) {
 const sides = outline.map(([x, z], i) => {
  const [a, b] = outline[(i + 1) % outline.length],
   length = Math.hypot(a - x, b - z),
   ux = (a - x) / length,
   uz = (b - z) / length;
  return {
   ux,
   uz,
   length,
   open: mouths.includes(i),
   // Metres to the left of this side, and along it.
   off: (e: number, s: number) => (s - z) * ux - (e - x) * uz,
   on: (e: number, s: number) => (e - x) * ux + (s - z) * uz
  };
 });
 const contains = (x: number, z: number) => within(outline, x, z);
 let held: Spot | undefined;
 return (p: Point, free = false, placed = false) => {
  const {x, z} = p,
   was = placed && held && Math.hypot(x - held[0], z - held[1]) > 5 ? undefined : held;
  held = undefined;
  if (p.y >= top(x, z) || (!contains(x, z) && (free || !was))) return false;
  if (!free) {
   for (let tries = 0; was && tries < 4 && !contains(p.x, p.z); tries++) {
    // The first side met on the way from the last point inside.
    let first = 2,
     back = 0,
     met = sides[0];
    for (const s of sides) {
     const from = s.off(...was),
      to = s.off(p.x, p.z),
      t = from / (from - to),
      at = s.on(...was) * (1 - t) + s.on(p.x, p.z) * t;
     if (from * to > 0 || !(t < first) || at < 0 || at > s.length) continue;
     first = t;
     met = s;
     back = Math.sign(from) * room - to;
    }
    if (first > 1 || met.open) {
     // Nobody has checked where a slide goes on outside: end it at the mouth.
     if (tries && first < 1) {
      const [e, s] = was,
       t = Math.min(1, first + 0.3 / Math.hypot(p.x - e, p.z - s));
      p.x = e + (p.x - e) * t;
      p.z = s + (p.z - s) * t;
      // Clear of the corners too: beside one the camera would count as indoors.
      const on = met.on(p.x, p.z),
       edge = Math.min(room, met.length / 2),
       slip = Math.max(edge, Math.min(met.length - edge, on)) - on;
      p.x += met.ux * slip;
      p.z += met.uz * slip;
     }
     return p.x !== x || p.z !== z;
    }
    p.x -= met.uz * back;
    p.z += met.ux * back;
   }
   if (was && !contains(p.x, p.z)) [p.x, p.z] = was;
   // Off the walls, and round their ends.
   for (let tries = 0; tries < 4; tries++)
    for (const s of sides) {
     const on = s.on(p.x, p.z),
      past = on - Math.max(0, Math.min(s.length, on)),
      off = s.off(p.x, p.z),
      gap = Math.hypot(past, off),
      push = room / gap - 1;
     if (s.open || !gap || push < 1e-9) continue;
     p.x += (past * s.ux - off * s.uz) * push;
     p.z += (past * s.uz + off * s.ux) * push;
    }
   // Two walls that meet at a sharp corner may push it out between them. At a
   // mouth it may go: the open side is then the nearest.
   if (was && !contains(p.x, p.z)) {
    const away = (s: (typeof sides)[number]) => {
     const on = s.on(p.x, p.z);
     return Math.hypot(on - Math.max(0, Math.min(s.length, on)), s.off(p.x, p.z));
    };
    if (!sides.some(s => s.open && away(s) < room)) [p.x, p.z] = was;
   }
  }
  if (contains(p.x, p.z)) held = [p.x, p.z];
  return p.x !== x || p.z !== z;
 };
}

// Chemin de la Favarge (© OpenStreetMap contributors, 37300265) leaves
// Avenue du Vignoble level with it and drops 21% beside it. Twelve metres
// down, the avenue's east footway (1482453365) stands 1 to 2 m above the
// street's own, 0.75 m away. The street grades share that drop between the
// two footways: the fine squares hold each level and put it in the gap.
const street = [
 [2314.15, -1808.1],
 [2310.98, -1803.2],
 [2304, -1792.44],
 [2293.76, -1776.75]
];
const unit = (v: number) => Math.max(0, Math.min(1, v));

// Below the wall, the street, its service road (1150954576) and two
// footpaths meet on a 21% slope. Their grades join in creases, and the
// asphalt spans each crease from one cross-section to the next, so the
// ground showed through it. The two squares of the mouth are as fine, and
// round the creases over 1.2 m.
// The short footway to the crossing (1361224771) lies on the carriageway:
// an 8 cm bed keeps it under the asphalt, which is 1.5 cm above it at best.
const ring = [0, 1, 2, 3, 4, 5].map(i => [1.2 * Math.cos(i * 1.0472), 1.2 * Math.sin(i * 1.0472)]);
function mouth(x: number, z: number, h: number, level: (x: number, z: number) => number) {
 const hold = unit(Math.min(x - 2290, 2310 - x, z + 1790, -1750 - z) / 0.6);
 if (!hold) return h;
 let sum = 2 * h;
 for (const [u, v] of ring) sum += level(x + u, z + v);
 const t = unit(((x - 2293.76) * 1.47 + (z + 1776.75) * 5.59) / 33.41),
  bed = unit(3.5 - 2.5 * Math.hypot(x - 2293.76 - 1.47 * t, z + 1776.75 - 5.59 * t));
 return h + hold * (sum / 8 - 0.08 * bed - h);
}

// Roads and paths take their heights from these points and lie 10 cm above
// them. Every square is drawn: `open: false` keeps the terrain from merging
// the nearly flat ones, which moves the drawn ground up to 8 cm off them.
export const favargeWall = {
 way: 37300265,
 minX: 2290,
 minZ: -1810,
 width: 20,
 depth: 60,
 columns: 43,
 rows: 127,
 open: false,
 shape(x: number, z: number, h: number, level: (x: number, z: number) => number) {
  if (z >= -1790) return mouth(x, z, h, level);
  // Metres east of the avenue footway's centreline, and along it.
  const dx = x - 2311.1,
   dz = z + 1810.14,
   east = dx * 0.7415 + dz * 0.6709,
   along = dz * 0.7415 - dx * 0.6709;
  if (east <= 0) return h;
  let near = Infinity,
   fx = 0,
   fz = 0,
   west = 0;
  for (let i = 1; i < street.length; i++) {
   const [a, b] = street[i - 1],
    u = street[i][0] - a,
    v = street[i][1] - b,
    t = unit(((x - a) * u + (z - b) * v) / (u * u + v * v)),
    p = x - a - t * u,
    q = z - b - t * v,
    d = Math.hypot(p, q);
   if (d < near) {
    near = d;
    fx = a + t * u;
    fz = b + t * v;
    west = q * u - p * v;
   }
  }
  if (west < 0) return h;
  // Footway edges: 1.2 m from the avenue's centreline, 4.25 m from the
  // street's. The wall stands 0.3 m wide in the middle of the room between
  // them. Higher up the two overlap: the avenue's keeps its width, until
  // the wall would reach the carriageway and the grades are left alone.
  const room = east + near - 5.45,
   edge = Math.min(x - 2290, 2310 - x, z + 1810, -1790 - z),
   hold = unit(room / 0.6 + 2) * unit(edge / 1.5);
  if (!hold) return h;
  const top = level(2311.1 - along * 0.6709, -1810.14 + along * 0.7415),
   foot = 1.35 + Math.max(0.45, room / 2),
   wall = top + unit((east - foot) / 0.3 + 1) * (level(fx, fz) - top);
  return h + hold * (wall - h);
 }
};

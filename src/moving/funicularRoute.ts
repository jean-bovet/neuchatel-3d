// Metres north of the La Coudre portal, metres above the scene datum.
// Fitted to the rendered triangles. See docs/places/funicular.md.
const profile = [
 [0, 87.6],
 [22, 90.9],
 [80, 96.5],
 [155, 102],
 [200, 110.6],
 [240, 122.6],
 [280, 137],
 [330, 153],
 [375, 169],
 [400, 176],
 [443, 190],
 [461, 195],
 [540, 199],
 [565, 204],
 [750, 268.5],
 [860, 310],
 [1030, 366],
 [1190, 440],
 [1320, 496],
 [1510, 567],
 [1603, 606.5],
 [1820, 655.5],
 [1959, 679]
];
export const end = 1959,
 ratio = 247 / end;
const yaw = Math.atan(ratio),
 scale = Math.hypot(1, ratio);
function height(d: number) {
 // Round each change of gradient over up to 36 metres.
 for (let i = 1; i < profile.length; i++) {
  const [a, h] = profile[i - 1],
   [b, j] = profile[i],
   s = (j - h) / (b - a);
  if (i + 1 === profile.length) return j + (d - b) * s;
  const [c, k] = profile[i + 1],
   r = Math.min(18, (b - a) / 2, (c - b) / 2);
  if (d < b - r) return j + (d - b) * s;
  if (d < b + r) return j + (d - b) * s + (((k - j) / (c - b) - s) * (d - b + r) ** 2) / (4 * r);
 }
 throw Error('Empty profile');
}
export const line = [
 ...new Set([...profile.map(p => p[0]), ...Array.from({length: 246}, (_, i) => 8 * i).filter(d => d < end)])
]
 .sort((a, b) => a - b)
 .map(d => ({d, y: height(d), length: 0}));
for (let i = 1; i < line.length; i++) {
 const a = line[i - 1],
  b = line[i];
 b.length = a.length + Math.hypot((b.d - a.d) * scale, b.y - a.y);
}
export function location(distance: number) {
 const i = line.findIndex(p => p.length >= distance);
 const b = line[i],
  a = line[i - 1] ?? b;
 const t = (distance - a.length) / (b.length - a.length || 1),
  d = a.d + t * (b.d - a.d);
 return {x: 2474 - ratio * d, y: a.y + t * (b.y - a.y), z: -2030 - d, yaw};
}
export const travel = line[line.length - 1].length - 18;
export function carDistance(seconds: number) {
 // Four seconds to reach 4 m/s, four to brake, twelve at each stop.
 const run = travel / 4 + 4,
  leg = run + 12,
  t = seconds % (2 * leg),
  u = Math.min(run, t % leg);
 const s = u < 4 ? (u * u) / 2 : u > run - 4 ? travel - (run - u) ** 2 / 2 : 4 * u - 8;
 return 9 + (t < leg ? travel - s : s);
}

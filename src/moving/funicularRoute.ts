import {bridges, nodes} from './funicularLine.ts';

// Distances d are in plan from the lower portal. See docs/places/funicular.md.
const reach = [0];
nodes.forEach(([x, z], i) => {
 if (i) reach.push(reach[i - 1] + Math.hypot(x - nodes[i - 1][0], z - nodes[i - 1][1]));
});
export const end = reach[reach.length - 1];

// Round each bend, in plan and in height, over up to 36 metres.
function point(d: number) {
 let i = 1;
 while (i < nodes.length - 1 && reach[i] < d) i++;
 const leg = (i: number) => reach[i] - reach[i - 1];
 const slope = (i: number, k: number) => (nodes[i][k] - nodes[i - 1][k]) / leg(i);
 const room = (i: number) => (i && i < nodes.length - 1 ? Math.min(18, leg(i) / 2, leg(i + 1) / 2) : 0);
 // The bend nearest to d, at one end of this leg.
 const b = d - reach[i - 1] < reach[i] - d ? i - 1 : i,
  r = room(b),
  u = d - reach[b];
 return [0, 1, 2].map(k => {
  if (Math.abs(u) >= r) return nodes[i][k] + (d - reach[i]) * slope(i, k);
  const before = slope(b, k),
   after = slope(b + 1, k);
  return nodes[b][k] + u * before + ((after - before) * (u + r) ** 2) / (4 * r);
 });
}

const stops = new Set([0, end, ...bridges.flat(), ...Array.from({length: Math.ceil(end / 8)}, (_, i) => 8 * i)]);
export const line = [...stops]
 .sort((a, b) => a - b)
 .map(d => {
  const [x, z, y] = point(d),
   a = point(Math.max(0, d - 1)),
   b = point(Math.min(end, d + 1));
  return {d, x, y, z, yaw: Math.atan2(a[0] - b[0], a[1] - b[1]), length: 0};
 });
for (let i = 1; i < line.length; i++) {
 const a = line[i - 1],
  b = line[i];
 b.length = a.length + Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
}
function between(value: number, key: 'd' | 'length') {
 const i = Math.max(
  1,
  line.findIndex(p => p[key] >= value)
 );
 const a = line[i - 1],
  b = line[i],
  t = (value - a[key]) / (b[key] - a[key]);
 const mix = (k: 'x' | 'y' | 'z' | 'yaw') => a[k] + t * (b[k] - a[k]);
 return {x: mix('x'), y: mix('y'), z: mix('z'), yaw: mix('yaw')};
}
/** A point by its distance along the rail. */
export const location = (distance: number) => between(distance, 'length');
/** A point by its distance in plan. */
export const place = (d: number) => between(d, 'd');

// Beside the city's 20 m grid the track needs ground of its own: at the lower
// station, and from the first viaduct through the cutting to the city's edge.
// A run has a height every ten metres, so a short one carries the bank on to
// the abutment at 88 m. Beyond it Vy-d'Etra and its footway pass at their level.
const cutTo = line.findIndex(p => p.z < -2490);
const ways = [
 [4, 84],
 [78, 88],
 [284, 10 * Math.ceil((line[cutTo].d - 284) / 10) + 284]
].map(([from, to]) => Array.from({length: Math.round((to - from) / 10) + 1}, (_, i) => place(from + 10 * i)));
const plan = ways.flat().map(p => [p.x, p.z]);
export const trackGrade = {
 kind: 'rail',
 points: plan,
 shelf: 2.9,
 grade: ways.map((way, w) => {
  // Where the run starts along the points, then its heights in decimetres.
  let start = 0;
  for (let i = 1; i <= ways.slice(0, w).flat().length; i++)
   start += Math.hypot(plan[i][0] - plan[i - 1][0], plan[i][1] - plan[i - 1][1]);
  const levels = way.map(p => Math.round(10 * p.y - 6));
  return [start, ...levels.map((h, i) => (i ? h - levels[i - 1] : h))];
 })
};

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

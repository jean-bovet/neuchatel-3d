// One flight through places in the town, as a bird would do it: a smooth path
// through timed waypoints, looking ahead or at a sight, leaning into turns.
//
// Each waypoint gives `d`, the seconds since the one before, and `at`, metres
// east, up and south of the viewer's origin. `hour` is the Swiss local time and
// `fov` the lens; both carry over when left out. `look` is a sight and `hold`
// how much the bird turns to it, from 0, straight ahead, to 1.
export type Waypoint = {
 d: number;
 at: number[];
 look?: number[];
 hold?: number;
 hour?: number;
 fov?: number;
 caption?: string;
 season?: string;
};
const step = 0.1;
// A natural cubic spline: speed and acceleration stay continuous.
function spline(times: number[], values: number[]) {
 const n = times.length - 1,
  h = times.slice(1).map((t, i) => t - times[i]),
  slope = h.map((d, i) => (values[i + 1] - values[i]) / d),
  mu = [0],
  rhs = [0],
  curve: number[] = Array(n + 1).fill(0);
 for (let i = 1; i < n; i++) {
  const pivot = 2 * (times[i + 1] - times[i - 1]) - h[i - 1] * mu[i - 1];
  mu[i] = h[i] / pivot;
  rhs[i] = (6 * (slope[i] - slope[i - 1]) - h[i - 1] * rhs[i - 1]) / pivot;
 }
 for (let i = n - 1; i > 0; i--) curve[i] = rhs[i] - mu[i] * curve[i + 1];
 return (t: number) => {
  let i = 0;
  while (i < n - 1 && t > times[i + 1]) i++;
  const a = (times[i + 1] - t) / h[i],
   b = 1 - a;
  return (
   a * values[i] + b * values[i + 1] + (((a * a * a - a) * curve[i] + (b * b * b - b) * curve[i + 1]) * h[i] * h[i]) / 6
  );
 };
}
// Straight lines with rounded corners, for values that must not overshoot.
const blend = (times: number[], values: number[]) => (t: number) => {
 let i = 0;
 while (i < times.length - 2 && t > times[i + 1]) i++;
 const u = Math.min(1, Math.max(0, (t - times[i]) / (times[i + 1] - times[i])));
 return values[i] + (values[i + 1] - values[i]) * u * u * (3 - 2 * u);
};
const unit = (v: number[]) => v.map(c => c / Math.hypot(...v));
const smooth = (rows: number[][], seconds: number) => {
 const reach = Math.ceil((seconds * 2.5) / step);
 return rows.map((_, i) => {
  const sum = rows[0].map(() => 0);
  let weight = 0;
  for (let k = -reach; k <= reach; k++) {
   const row = rows[Math.min(rows.length - 1, Math.max(0, i + k))],
    w = Math.exp(-0.5 * ((k * step) / seconds) ** 2);
   weight += w;
   row.forEach((v, j) => {
    sum[j] += v * w;
   });
  }
  return sum.map(v => v / weight);
 });
};
export function birdFlight(waypoints: Waypoint[]) {
 let time = 0;
 const times = waypoints.map((w, i) => (time += i ? w.d : 0));
 const carried = <K extends 'look' | 'hour' | 'fov'>(key: K, first: NonNullable<Waypoint[K]>) => {
  let last = first;
  return waypoints.map(w => (last = w[key] ?? last));
 };
 const path = [0, 1, 2].map(k =>
  spline(
   times,
   waypoints.map(w => w.at[k])
  )
 );
 const eye = (t: number) => path.map(f => f(Math.min(time, t)));
 const hour = blend(times, carried('hour', 12)),
  fov = blend(times, carried('fov', 50)),
  hold = blend(
   times,
   waypoints.map(w => w.hold ?? 0)
  ),
  looks = carried('look', waypoints.find(w => w.look)?.look ?? [0, 0, 0]),
  look = [0, 1, 2].map(k =>
   blend(
    times,
    looks.map(l => l[k])
   )
  );
 const count = Math.round(time / step),
  poses = Array.from({length: count + 1}, (_, i) => {
   const t = (i * time) / count,
    here = eye(t),
    before = eye(Math.max(0, t - 0.2)),
    soon = eye(Math.min(time, t + 1.4)),
    after = eye(Math.min(time, t + 0.2)),
    held = hold(t),
    // Along the path a little ahead; at the very end, along the last metres.
    ahead = unit(t > time - 1.4 ? here.map((v, k) => v - eye(t - 1.4)[k]) : soon.map((v, k) => v - here[k])),
    sight = unit(look.map((f, k) => f(t) - here[k])),
    // A bird keeps its head nearer the horizon than its path.
    forward = unit([ahead[0], ahead[1] * 0.6, ahead[2]]),
    gaze = unit(forward.map((v, k) => v * (1 - held) + sight[k] * held)),
    [a, b] = [here.map((v, k) => v - before[k]), after.map((v, k) => v - here[k])],
    turn = (a[0] * b[2] - a[2] * b[0]) / (Math.hypot(a[0], a[2]) * Math.hypot(b[0], b[2]) + 1e-6),
    pull = (turn / 0.2) * (Math.hypot(b[0], b[2]) / 0.2);
   return {here, gaze, lean: 13 * Math.tanh(pull / 14) * (1 - 0.7 * held), hour: hour(t), fov: fov(t)};
  });
 const gazes = smooth(
   poses.map(p => p.gaze),
   0.45
  ),
  leans = smooth(
   poses.map(p => [p.lean]),
   0.6
  );
 return {
  seconds: time,
  // Where a waypoint names a place or starts a season.
  marks: waypoints.map((w, i) => ({time: times[i], caption: w.caption, season: w.season})),
  // `air` is the lean to the right in degrees, the lens and the hour.
  flight: poses.map((p, i) => ({
   eye: p.here,
   target: p.here.map((v, k) => v + 30 * unit(gazes[i])[k]),
   air: [leans[i][0], p.fov, p.hour]
  }))
 };
}

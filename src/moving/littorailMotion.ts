// Distances in metres, times in seconds. Integrate a trapezoidal speed
// profile analytically so a dropped frame cannot skip a platform.
export function service(port: number, champ: number, evole: number, pury: number) {
 const speed = 11,
  ramp = 10,
  run = (speed * ramp) / 2;
 const stops = [port, champ, evole, pury, evole, champ];
 let leg = 0,
  elapsed = 0;
 return (dt: number, ambient: number, eastbound: boolean) => {
  if (!(dt > 0)) {
   leg = eastbound ? 2 : 3;
   const d = Math.abs(ambient - stops[leg]);
   elapsed = d < run ? Math.sqrt((2 * d * ramp) / speed) : d / speed + ramp / 2;
   return {distance: ambient, forward: eastbound};
  }
  elapsed += Math.min(0.1, dt);
  const a = stops[leg],
   b = stops[(leg + 1) % stops.length],
   length = Math.abs(a - b);
  const duration = length / speed + ramp,
   left = duration - elapsed;
  const travelled =
   elapsed < ramp
    ? (speed * elapsed ** 2) / (2 * ramp)
    : left < ramp
      ? length - (speed * Math.max(0, left) ** 2) / (2 * ramp)
      : speed * (elapsed - ramp / 2);
  const dwell = b === pury || b === port ? 18 : 10;
  if (left <= -dwell) {
   elapsed -= duration + dwell;
   leg = (leg + 1) % stops.length;
  }
  return {distance: left <= 0 ? b : a + Math.sign(b - a) * travelled, forward: b > a};
 };
}

import {bird, seasons} from '../src/app/birdRoute.ts';

// The landscape film "Quatre saisons", one flight without a cut, and its tall
// Short, for `record-flight.mjs --film`. Both are recorded once per season, in
// clips that share the clock of the whole flight, so that a clip dissolves into
// the next in register. The route is the one the viewer flies live.
// `steamer` is the seconds of live activity before a clip's first frame, `fade`
// the seconds it dissolves into the next.
const fade = 1.4;
const starts = [0, ...bird.marks.filter(m => m.season).map(m => Math.round(m.time * 10) / 10)];
export const shots = Object.entries(seasons).map(([season, {date, weather}], i) => {
 const start = starts[i],
  end = i < 3 ? starts[i + 1] + fade : bird.seconds;
 return {
  id: `bird-${season}`,
  date,
  weather,
  seconds: Math.round((end - start) * 10) / 10,
  part: [start, bird.seconds],
  fade,
  steamer: 18 + start,
  flight: bird.flight,
  title: i ? '' : 'Neuchâtel, quatre saisons',
  card: i === 3,
  // The places only, in seconds into the clip. A name still showing when the
  // season changes, for 4.5 s in all, started before it.
  captions: bird.marks
   .filter(m => m.caption && m.time > start - 4.5 && m.time < end)
   .map(m => ({time: m.time - start, text: m.caption}))
 };
});
// The tall Short: one shorter flight through the year. Record it with `--reel`.
const whole = 19.2,
 change = 1.2,
 step = (whole - change) / 4;
export const short = Object.entries(seasons).map(([season, {date, weather, name}], i) => ({
 id: `short-${season}`,
 date,
 weather,
 label: name,
 hours: [15, 15.3],
 steamer: 6,
 fov: 46,
 seconds: step + change,
 part: [i * step, whole],
 fade: change,
 title: i ? '' : 'Neuchâtel en 3D',
 card: i === 3,
 flight: [
  {eye: [60, 96, -20], target: [-80, 40, -150]},
  {eye: [0, 88, -60], target: [-118, 44, -186]},
  {eye: [-22, 84, -96], target: [-128, 46, -196]}
 ]
}));

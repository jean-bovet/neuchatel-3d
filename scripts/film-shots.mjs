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
// The tall Short: the same flight at twice the speed. Record it with `--reel`.
// The film is wide: a tall picture opens the lens, as the live flight does on
// a phone, or it shows a narrow strip.
const quick = 2,
 change = 0.8,
 // The seconds a name stays on screen.
 stay = 2.7,
 open = 1.6,
 tall = bird.flight.map(({eye, target, air: [lean, fov, hour]}) => ({
  eye,
  target,
  air: [lean, (Math.atan(Math.tan((fov * Math.PI) / 360) * open) * 360) / Math.PI, hour]
 }));
export const short = Object.entries(seasons).map(([season, {date, weather}], i) => {
 const start = starts[i] / quick,
  end = i < 3 ? starts[i + 1] / quick + change : bird.seconds / quick;
 return {
  id: `short-${season}`,
  date,
  weather,
  seconds: Math.round((end - start) * 10) / 10,
  part: [start, bird.seconds / quick],
  fade: change,
  steamer: 18 + start,
  flight: tall,
  title: i ? '' : 'Neuchâtel en 3D',
  card: i === 3,
  stay,
  captions: bird.marks
   .map(m => ({time: m.time / quick - start, text: m.caption}))
   .filter(c => c.text && c.time > -stay && c.time < end - start)
 };
});

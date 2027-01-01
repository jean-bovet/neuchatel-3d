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

// The landscape film of seven shots, from the lake to street level to the
// Château, each recorded as its own clip with `--film lake` and so on, then
// joined with `join-film.mjs --landscape`. Poses are in the metres of the
// flight in record-flight.mjs. `hours` is the Swiss local time at the start and
// the end of a shot, `label` the place name shown in its corner, `hold` the
// seconds the last view stays under the closing card.
export const landscape = [
 {
  id: 'lake',
  seconds: 11,
  hours: [9.2, 9.8],
  title: 'Neuchâtel en 3D',
  flight: [
   {eye: [-60, 16, 400], target: [-40, 14, 150]},
   {eye: [0, 18, 320], target: [20, 12, 140]},
   {eye: [90, 22, 262], target: [140, 10, 110]}
  ]
 },
 {
  id: 'quay',
  seconds: 10,
  hours: [11, 11.3],
  steamer: 20,
  label: 'Quai Ostervald',
  fov: 48,
  flight: [
   {eye: [169, 7.6, 146.4], target: [208, 6.5, 122]},
   {eye: [186, 7.6, 137.9], target: [225, 6.5, 111]},
   {eye: [202, 7.6, 128.9], target: [241, 7, 100]}
  ]
 },
 {
  id: 'harbour',
  seconds: 15,
  hours: [15, 15.6],
  steamer: 40,
  label: 'Le port',
  flight: [
   {eye: [420, 24, 150], target: [400, 5, -20]},
   {eye: [475, 17, 85], target: [408, 5, -25]},
   {eye: [505, 15, 25], target: [415, 6, -30]}
  ]
 },
 {
  id: 'halles',
  seconds: 10,
  hours: [16, 16.2],
  steamer: 20,
  label: 'Place des Halles',
  fov: 52,
  flight: [
   {eye: [-18, 10, 6], target: [-8, 9, -39]},
   {eye: [-13, 8.6, -12], target: [-6, 10, -55]},
   {eye: [-8, 8.6, -30], target: [-4, 12, -66]}
  ]
 },
 {
  id: 'seyon',
  seconds: 9,
  hours: [16.6, 16.8],
  steamer: 20,
  label: 'Rue du Seyon',
  fov: 56,
  flight: [
   {eye: [43, 8.3, -36], target: [37, 9, -78]},
   {eye: [41, 8.4, -47], target: [35.2, 9.5, -89]},
   {eye: [39.2, 8.6, -58], target: [33, 10, -100]}
  ]
 },
 {
  id: 'croix',
  seconds: 8,
  hours: [14.5, 14.7],
  steamer: 20,
  label: 'Croix-du-Marché',
  fov: 60,
  flight: [
   {eye: [5, 9.5, -133.5], target: [-15, 11.4, -135]},
   {eye: [0.5, 10.6, -136.5], target: [-18, 12.4, -134.8]},
   {eye: [-5, 12, -139.4], target: [-20, 14.4, -134]}
  ]
 },
 {
  id: 'chateau',
  seconds: 24,
  hours: [17.9, 19.6],
  steamer: 20,
  label: 'La Collégiale et le Château',
  card: true,
  hold: 6,
  flight: [
   {eye: [330, 72, -60], target: [150, 20, -30]},
   {eye: [150, 92, 10], target: [-40, 34, -110]},
   {eye: [25, 104, -45], target: [-122, 48, -198]},
   {eye: [-70, 112, -330], target: [-128, 50, -196]},
   {eye: [-250, 104, -330], target: [-110, 44, -150]}
  ]
 }
];
// Seconds two neighbouring shots overlap while one dissolves into the next.
export const dissolve = 0.7;

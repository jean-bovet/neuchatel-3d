import {birdFlight} from './bird-flight.mjs';

// The landscape film "Quatre saisons", one flight without a cut, and its tall
// Short, for `record-flight.mjs --film`. Both are recorded once per season, in
// clips that share the clock of the whole flight, so that a clip dissolves into
// the next in register. Poses are in the metres of the flight in that script.
// `steamer` is the seconds of live activity before a clip's first frame, `fade`
// the seconds it dissolves into the next.
const seasons = {
 spring: {date: '2026-04-24', weather: 'clear', name: 'Printemps'},
 summer: {date: '2026-07-04', weather: 'clear', name: 'Été'},
 autumn: {date: '2026-10-23', weather: 'clear', name: 'Automne'},
 winter: {date: '2026-01-15', weather: 'overcast', name: 'Hiver'}
};
const chateau = [-138, 64, -180],
 facade = [-132, 53, -190],
 steamer = [402, 8, -20],
 town = [-60, 45, -60];
// Part of the turn around the Château: the compass bearing of the bird from it.
const around = (d, bearing, radius, height, more) => {
 const angle = (bearing * Math.PI) / 180;
 return {
  d,
  at: [chateau[0] + radius * Math.sin(angle), height, chateau[2] - radius * Math.cos(angle)],
  look: chateau,
  hold: 1,
  fov: 34,
  ...more
 };
};
const waypoints = [
 // Spring: in from the lake, low, then along the quay at head height.
 {d: 0, at: [-190, 9, 440], hour: 8.6, fov: 52, look: town, hold: 0.8},
 {d: 4, at: [-55, 6.5, 335], look: town, hold: 0.55},
 {d: 3.4, at: [52, 7, 240]},
 {d: 2.4, at: [110, 8.5, 188]},
 {d: 1.9, at: [142, 7.6, 166.5], hour: 9.2, caption: 'Quai Ostervald'},
 {d: 2.8, at: [172, 7, 146.2]},
 {d: 3.4, at: [204, 7, 128.6], hour: 9.6},
 {d: 2.4, at: [238, 9.5, 108], season: 'summer'},
 // Summer: around the harbour and over the roofs, down into the market square.
 {d: 2.8, at: [320, 18, 98], hour: 10.8, look: steamer, hold: 0.35},
 {d: 2.9, at: [410, 21, 102], look: steamer, hold: 0.65, caption: 'Le port'},
 {d: 2.7, at: [468, 18, 58], look: steamer, hold: 0.75},
 {d: 2.8, at: [448, 19, -4], look: [400, 8, -60], hold: 0.4},
 {d: 2.8, at: [375, 27, -30], hour: 11.6},
 {d: 3, at: [270, 42, -15]},
 {d: 3.2, at: [135, 46, 20]},
 {d: 3, at: [30, 40, 50], hour: 13},
 {d: 2.8, at: [-14, 20, 29]},
 {d: 2.8, at: [-14.5, 9.8, -7], caption: 'Place des Halles'},
 {d: 3.2, at: [-8.5, 8.9, -32]},
 {d: 2.4, at: [-3.5, 11.5, -49], hour: 14, look: chateau},
 {d: 2, at: [-1, 24, -66], look: chateau, hold: 0.2, season: 'autumn'},
 // Autumn: up over the roofs and around the Château, the Alps behind it.
 {d: 2.6, at: [8, 44, -105], hour: 15, fov: 46, look: chateau, hold: 0.6},
 around(4.2, 60, 205, 80, {hour: 15.3, fov: 38, hold: 0.95, caption: 'La Collégiale et le Château'}),
 around(3.8, 20, 240, 98),
 around(3.4, -24, 250, 102, {hour: 15.6}),
 around(3.4, -68, 250, 100),
 around(3.4, -112, 245, 98),
 around(3.4, -156, 235, 94, {hour: 16.1}),
 around(3.6, -198, 215, 84, {hour: 15.6, hold: 0.8, fov: 40}),
 {d: 3.2, at: [45, 64, 15], look: chateau, hold: 0.2, fov: 52, season: 'winter'},
 // Winter: down into the snowy square, up its street and over the Château.
 {d: 2.8, at: [102, 49, -66]},
 {d: 2.4, at: [97, 37, -130]},
 {d: 2.2, at: [66, 19, -157], hour: 16},
 {d: 2.2, at: [40, 12.3, -155.5]},
 {d: 2.2, at: [20, 10.2, -150.5], caption: 'Croix-du-Marché'},
 {d: 2.4, at: [5, 10.3, -144]},
 {d: 2.2, at: [-7, 11, -140.5]},
 {d: 2.4, at: [-22, 13.6, -138.4]},
 {d: 1.7, at: [-33, 16.5, -133], hour: 16.6},
 {d: 1.9, at: [-46, 28, -130.5]},
 {d: 2.8, at: [-74, 56, -124], look: facade, hold: 0.45},
 {d: 3, at: [-128, 68, -98], hour: 17, look: facade, hold: 0.9},
 {d: 3.2, at: [-200, 86, -116], look: facade, hold: 1, fov: 46},
 {d: 3.4, at: [-255, 97, -190], hour: 17.4, look: facade, hold: 1},
 {d: 4.2, at: [-256, 103, -258], hour: 17.6, look: facade, hold: 1, fov: 42},
 // Almost still under the closing card.
 {d: 3, at: [-252, 104, -276], hour: 17.7, look: facade, hold: 1}
];
const pace = 0.9;
export const bird = birdFlight(waypoints.map(w => ({...w, d: w.d * pace})));
const fade = 1.4;
const starts = [0, ...bird.marks.filter(m => m.season).map(m => Math.round(m.time * 10) / 10)];
export const shots = Object.entries(seasons).map(([season, {date, weather, name}], i) => {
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
  // Seconds into the clip.
  captions: [
   {time: i ? 1.2 : 3.2, text: name},
   ...bird.marks
    .filter(m => m.caption && m.time >= start && m.time < end)
    .map(m => ({time: m.time - start, text: m.caption}))
  ]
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

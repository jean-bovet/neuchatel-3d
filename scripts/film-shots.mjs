// The shots of the landscape film "Quatre saisons" and of its tall Short, in
// order, for `record-flight.mjs --film`. Poses are in the metres of the flight
// in that script. `hours` is the Swiss local time at the start and the end of a
// shot, `steamer` the seconds of live activity before its first frame, `label`
// the name shown in its corner, `fade` the seconds it dissolves into the next.
const seasons = {
 spring: {date: '2026-04-24', weather: 'clear', name: 'Printemps'},
 summer: {date: '2026-07-04', weather: 'clear', name: 'Été'},
 autumn: {date: '2026-10-23', weather: 'clear', name: 'Automne'},
 winter: {date: '2026-01-15', weather: 'overcast', name: 'Hiver'}
};
const dress = (season, shot) => {
 const {date, weather, name} = seasons[season];
 return {date, weather, ...shot, label: shot.label ? `${name} · ${shot.label}` : name};
};
// One flight recorded once in each season. `part` is where the clip starts and
// how long the whole flight is, so the four clips dissolve in register.
function year(id, whole, fade, shot) {
 const step = (whole - fade) / 4;
 return Object.keys(seasons).map((season, i) =>
  dress(season, {
   ...shot,
   id: `${id}-${season}`,
   seconds: step + fade,
   part: [i * step, whole],
   fade,
   title: i ? '' : shot.title,
   card: i === 3 && shot.card
  })
 );
}
// A full turn around a point, clockwise seen from above. `from` is the compass
// bearing of the camera at the start and the end, in degrees.
function orbit([x, y, z], radius, height, from) {
 return Array.from({length: 25}, (_, i) => {
  const angle = ((from + i * 15) * Math.PI) / 180;
  return {
   eye: [x + radius * Math.sin(angle), height, z - radius * Math.cos(angle)],
   target: [x, y, z]
  };
 });
}
export const shots = [
 ...year('year', 11.8, 1, {
  hours: [15, 15.3],
  steamer: 6,
  title: 'Neuchâtel, quatre saisons',
  flight: [
   {eye: [150, 92, 10], target: [-40, 34, -110]},
   {eye: [60, 96, -20], target: [-95, 42, -160]},
   {eye: [0, 92, -70], target: [-128, 48, -198]}
  ]
 }),
 dress('spring', {
  id: 'lake',
  seconds: 7,
  hours: [10, 10.4],
  steamer: 10,
  label: 'Le lac',
  flight: [
   {eye: [-60, 30, 380], target: [-40, 18, 100]},
   {eye: [0, 28, 320], target: [10, 16, 100]},
   {eye: [70, 26, 272], target: [80, 14, 90]}
  ]
 }),
 dress('spring', {
  id: 'quay',
  seconds: 8,
  hours: [11, 11.3],
  steamer: 20,
  label: 'Quai Ostervald',
  fov: 48,
  flight: [
   {eye: [169, 7.6, 146.4], target: [208, 6.5, 122]},
   {eye: [182, 7.6, 139.8], target: [221, 6.5, 113]},
   {eye: [195, 7.6, 132.6], target: [234, 7, 103]}
  ]
 }),
 dress('summer', {
  id: 'harbour',
  seconds: 10,
  hours: [15, 15.4],
  steamer: 40,
  label: 'Le port',
  flight: [
   {eye: [435, 22, 130], target: [402, 5, -21]},
   {eye: [475, 17, 85], target: [408, 5, -25]},
   {eye: [498, 15, 42], target: [413, 6, -28]}
  ]
 }),
 dress('summer', {
  id: 'halles',
  seconds: 8,
  hours: [16, 16.2],
  steamer: 20,
  label: 'Place des Halles',
  fov: 52,
  flight: [
   {eye: [-17, 9.8, 2], target: [-8, 9, -39]},
   {eye: [-13, 8.6, -12], target: [-6, 10, -55]},
   {eye: [-9, 8.6, -27], target: [-4.5, 12, -64]}
  ]
 }),
 dress('autumn', {
  id: 'collegiale',
  seconds: 30,
  hours: [15.2, 16.5],
  steamer: 20,
  label: 'La Collégiale et le Château',
  // It opens and closes on the Alps, across the lake to the south-east. The
  // long lens from far back makes them larger behind the towers.
  fov: 27,
  flight: orbit([-138, 70, -180], 300, 108, 297)
 }),
 dress('winter', {
  id: 'croix',
  seconds: 9,
  hours: [13, 13.2],
  steamer: 20,
  label: 'Croix-du-Marché',
  fov: 60,
  flight: [
   {eye: [5, 9.5, -133.5], target: [-15, 11.4, -135]},
   {eye: [0.5, 10.6, -136.5], target: [-18, 12.4, -134.8]},
   {eye: [-5, 12, -139.4], target: [-20, 14.4, -134]}
  ]
 }),
 dress('winter', {
  id: 'dusk',
  seconds: 12,
  hours: [16.9, 17.75],
  steamer: 10,
  label: 'Le soir tombe',
  card: true,
  flight: [
   {eye: [150, 92, 10], target: [-40, 34, -110]},
   {eye: [25, 104, -45], target: [-122, 48, -198]},
   {eye: [-70, 112, -330], target: [-128, 50, -196]}
  ]
 })
];
// The tall Short: the year on its own, slower. Record it with `--reel`.
export const short = year('short', 19.2, 1.2, {
 hours: [15, 15.3],
 steamer: 6,
 title: 'Neuchâtel en 3D',
 fov: 46,
 card: true,
 flight: [
  {eye: [60, 96, -20], target: [-80, 40, -150]},
  {eye: [0, 88, -60], target: [-118, 44, -186]},
  {eye: [-22, 84, -96], target: [-128, 46, -196]}
 ]
});
// Seconds two neighbouring shots overlap while one dissolves into the next.
export const dissolve = 0.7;

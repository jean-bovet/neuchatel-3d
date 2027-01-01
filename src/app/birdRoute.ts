import {birdFlight, type Waypoint} from './birdFlight.ts';

// The bird's flight over the city through the four seasons. The viewer plays
// it live and scripts/film-shots.mjs records it as a film. Poses are in metres
// east, up and south of the viewer's origin. A caption stands where its place
// comes into view, before the bird is there.
export const seasons = {
 spring: {date: '2026-04-24', weather: 'clear', name: 'Printemps'},
 summer: {date: '2026-07-04', weather: 'clear', name: 'Été'},
 autumn: {date: '2026-10-23', weather: 'clear', name: 'Automne'},
 winter: {date: '2026-01-15', weather: 'clear', name: 'Hiver'}
};
const chateau = [-138, 64, -180];
// A place on the turn around the Château: the compass bearing of the bird from it.
const around = (bearing: number, radius: number, height: number) => {
 const angle = (bearing * Math.PI) / 180;
 return [chateau[0] + radius * Math.sin(angle), height, chateau[2] - radius * Math.cos(angle)];
};
// A view in a given direction: the compass bearing and the degrees upwards.
const facing = (d: number, at: number[], bearing: number, up: number, more?: Partial<Waypoint>): Waypoint => {
 const angle = (bearing * Math.PI) / 180,
  rise = (up * Math.PI) / 180,
  flat = 60 * Math.cos(rise);
 return {
  d,
  at,
  look: [at[0] + flat * Math.sin(angle), at[1] + 60 * Math.sin(rise), at[2] - flat * Math.cos(angle)],
  hold: 1,
  ...more
 };
};
const waypoints: Waypoint[] = [
 // Spring: high over the lake. The Château stays ahead until the old town, so
 // that the harbour passes by under a steady view. The speed stays the same
 // from here to the roofs, then falls evenly until the lane. Change a place and
 // its time together, or the bird seems to brake and hurry.
 {d: 0, at: [735, 104, 158], hour: 8.8, fov: 42, look: chateau, hold: 1},
 {d: 1.93, at: [648, 82, 122], look: chateau, hold: 1},
 {d: 2.02, at: [558, 61, 80], look: chateau, hold: 1, fov: 47, caption: 'Le port'},
 // Summer: over the harbour, then level above the roofs.
 {d: 1.62, at: [485, 47, 46], hour: 10, look: chateau, hold: 1, fov: 52, season: 'summer'},
 {d: 1.39, at: [420, 39, 22], look: chateau, hold: 1},
 {d: 1.43, at: [350, 36, 9], hour: 11, look: chateau, hold: 1},
 // Autumn: the trees of the town, then the market square and its lane.
 {d: 2.05, at: [248, 38, 10], look: chateau, hold: 1, season: 'autumn'},
 {d: 2.68, at: [128, 41, 25], look: chateau, hold: 1},
 {d: 2.69, at: [37, 34, 38], hour: 13, look: chateau, hold: 0.9},
 {d: 2.03, at: [-6, 21, 25], look: chateau, hold: 0.4, caption: 'Place des Halles'},
 {d: 2.19, at: [-14, 9.9, -6]},
 {d: 2.16, at: [-9, 9, -32]},
 {d: 1.5, at: [-3, 9.7, -49], hour: 14},
 {d: 1.31, at: [5.2, 9.3, -62.5], caption: 'Rue du Trésor'},
 {d: 1.2, at: [6.7, 8.5, -77], hour: 14.6},
 {d: 1.3, at: [8, 8.6, -93]},
 {d: 1.2, at: [7.2, 9, -108]},
 // Winter: past the fountain, up the street and the stairs to the castle.
 {d: 1.1, at: [5.9, 9.6, -121], hour: 15.2, season: 'winter', caption: 'Fontaine du Banneret'},
 {d: 1.1, at: [2.4, 10.3, -132.5]},
 {d: 1, at: [-5.5, 11.2, -138.6], hour: 15.6},
 {d: 1.1, at: [-15.5, 12.4, -139.4]},
 {d: 1.1, at: [-27.5, 14.5, -136.6]},
 {d: 1.1, at: [-40, 16.6, -133.2], hour: 16},
 {d: 1, at: [-52, 18.4, -133.8]},
 {d: 1, at: [-63, 20.2, -138.6], caption: 'Escalier du Château'},
 {d: 1.1, at: [-72, 22.4, -146]},
 // The stairs, two metres and a half above the steps. They are 2.3 m wide at
 // the first house corner: keep to the middle and look along them.
 facing(1.1, [-77.8, 24.6, -151.8], 313, 11),
 facing(0.79, [-81.3, 26, -156.2], 307, 11, {fov: 52}),
 facing(0.68, [-85, 27.7, -159], 303, 11),
 facing(0.79, [-89.7, 29.6, -161.6], 296, 9),
 facing(0.88, [-95.5, 31.4, -164.1], 275, 7),
 facing(0.57, [-99.2, 31.9, -162.8], 264, 10),
 facing(0.77, [-103.9, 32.7, -160.4], 261, 14),
 facing(0.82, [-109.2, 34.4, -157.8], 264, 16, {hour: 16.1, fov: 55}),
 facing(0.72, [-114, 36.5, -156.9], 271, 17),
 // One turn to the right at an even pace, from the last steps to the view from
 // behind. First it draws back from the Collégiale, the Château and its
 // gallery, then it rounds them: the old town, the lake and the Alps beyond.
 facing(0.76, [-119, 38.8, -156.6], 283, 16),
 facing(0.8, [-124, 41.6, -155.6], 300, 14, {fov: 58, caption: 'La Collégiale et le Château'}),
 facing(1, [-129.5, 45.5, -151], 321, 9),
 facing(1.2, [-133.5, 51.5, -140.5], 343, 2, {hour: 16.3, fov: 60}),
 facing(1.35, [-138, 59, -126.5], 3, -5),
 // From here the horizon stays at one height in the picture.
 facing(1.45, [-151, 68, -115], 20, -8.5),
 facing(1.5, [-175, 79, -113], 38, -10.3, {hour: 16.5, fov: 56}),
 facing(1.5, [-207, 88.5, -126], 57, -10.8, {fov: 53}),
 facing(1.6, [-240, 95.5, -158], 77, -10.5, {hour: 16.8, fov: 49}),
 facing(1.9, around(284, 138, 101), 97, -9.6, {hour: 16.9, fov: 45}),
 facing(1.7, around(297, 163, 105), 113, -9, {hour: 17.05, fov: 42.5}),
 // Slower under the closing card.
 facing(1.6, around(303, 178, 107.5), 121, -8.8, {hour: 17.1, fov: 42})
];
const pace = 0.907;
export const bird = birdFlight(waypoints.map(w => ({...w, d: w.d * pace})));

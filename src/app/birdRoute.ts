import {birdFlight, type Waypoint} from './birdFlight.ts';

// The bird's flight over the city through the four seasons. The viewer plays
// it live and scripts/film-shots.mjs records it as a film. Poses are in metres
// east, up and south of the viewer's origin.
export const seasons = {
 spring: {date: '2026-04-24', weather: 'clear', name: 'Printemps'},
 summer: {date: '2026-07-04', weather: 'clear', name: 'Été'},
 autumn: {date: '2026-10-23', weather: 'clear', name: 'Automne'},
 winter: {date: '2026-01-15', weather: 'clear', name: 'Hiver'}
};
const chateau = [-138, 64, -180],
 facade = [-132, 53, -190],
 steamer = [402, 8, -20],
 town = [-75, 45, -115],
 // Over the Château towards the old town and the Alps.
 beyond = [-112, 78, -165];
// Part of the turn around the Château: the compass bearing of the bird from it.
const around = (d: number, bearing: number, radius: number, height: number, more?: Partial<Waypoint>): Waypoint => {
 const angle = (bearing * Math.PI) / 180;
 return {
  d,
  at: [chateau[0] + radius * Math.sin(angle), height, chateau[2] - radius * Math.cos(angle)],
  look: chateau,
  hold: 1,
  ...more
 };
};
const waypoints: Waypoint[] = [
 // Spring: high over the lake, the old town and the Château ahead.
 {d: 0, at: [800, 118, 330], hour: 8.8, fov: 42, look: town, hold: 1},
 {d: 2.9, at: [692, 92, 246], look: town, hold: 1},
 {d: 2.7, at: [585, 56, 158], look: town, hold: 0.8, fov: 48},
 // Summer: low through the harbour, then over the roofs to the market square.
 {d: 2.5, at: [498, 25, 78], hour: 10, look: steamer, hold: 0.5, fov: 52, season: 'summer'},
 {d: 2.2, at: [436, 17, 18], look: steamer, hold: 0.45, caption: 'Le port'},
 {d: 2, at: [368, 25, -24], hour: 11, look: town, hold: 0.3},
 {d: 2.3, at: [262, 42, -14]},
 {d: 2.4, at: [130, 46, 22]},
 {d: 2.2, at: [28, 38, 46], hour: 13},
 {d: 1.9, at: [-14, 19, 26]},
 {d: 2, at: [-14.5, 9.8, -7], caption: 'Place des Halles'},
 // Autumn: on through the square and its lane.
 {d: 2.1, at: [-9, 8.9, -32], season: 'autumn'},
 {d: 1.6, at: [-3, 8.6, -49], hour: 14},
 {d: 1.4, at: [5.2, 8.5, -62.5]},
 {d: 1.3, at: [6.7, 8.5, -77], hour: 14.6, caption: 'Rue du Trésor'},
 {d: 1.4, at: [8, 8.6, -93]},
 {d: 1.3, at: [7.2, 9, -108]},
 // Winter: past the fountain, up the street and the stairs to the castle.
 {d: 1.2, at: [5.9, 9.6, -121], hour: 15.2, season: 'winter'},
 {d: 1.2, at: [2.4, 10.3, -132.5]},
 {d: 1.1, at: [-5.5, 11.2, -138.6], hour: 15.6},
 {d: 1.2, at: [-15.5, 12.4, -139.4], caption: 'Fontaine du Banneret'},
 {d: 1.2, at: [-27.5, 14.5, -136.6]},
 {d: 1.2, at: [-40, 16.8, -133.2], hour: 16},
 {d: 1.1, at: [-52, 19, -133.6]},
 {d: 1.1, at: [-63, 21.4, -138.2]},
 {d: 1.1, at: [-71, 25.5, -143]},
 {d: 1.2, at: [-77.6, 32.5, -151.8], hour: 16.1},
 {d: 1.2, at: [-85.5, 37.5, -160]},
 {d: 1.2, at: [-95, 42.5, -163.8]},
 {d: 1.1, at: [-107, 46, -161.3]},
 {d: 1.4, at: [-122, 49, -156], look: facade, hold: 0.4},
 {d: 1.9, at: [-146, 57, -145], hour: 16.3, look: facade, hold: 0.85, caption: 'La Collégiale et le Château'},
 {d: 2, at: [-184, 74, -140], look: facade, hold: 1, fov: 48},
 {d: 2.1, at: [-226, 90, -160], hour: 16.6, look: facade, hold: 1},
 // Behind the Château: the old town, the lake and the Alps beyond.
 around(2.3, 281, 138, 101, {hour: 16.9, fov: 44}),
 around(2.4, 297, 170, 107, {look: beyond, hour: 17.05, fov: 42}),
 // Slower under the closing card.
 around(2, 303, 182, 109, {look: beyond, hour: 17.1})
];
const pace = 0.915;
export const bird = birdFlight(waypoints.map(w => ({...w, d: w.d * pace})));

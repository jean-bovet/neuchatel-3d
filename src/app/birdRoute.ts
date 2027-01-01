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
 town = [-75, 45, -115];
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
 // Spring: high over the lake, the old town and the Château ahead, then down
 // in one curve to land on the quay.
 {d: 0, at: [540, 118, 400], hour: 8.6, fov: 42, look: town, hold: 1},
 {d: 4, at: [405, 97, 402], look: town, hold: 1},
 {d: 3.4, at: [270, 67, 366], look: town, hold: 0.9, fov: 46},
 {d: 3, at: [162, 36, 306], look: town, hold: 0.6, fov: 52},
 {d: 2.7, at: [100, 16, 247], look: town, hold: 0.25},
 {d: 2.4, at: [104, 8.6, 200]},
 {d: 2.2, at: [142, 7, 166.5], hour: 9.2, caption: 'Quai Ostervald'},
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
 // Autumn: on through the square and its lane.
 {d: 2.8, at: [-9, 8.9, -32], season: 'autumn'},
 {d: 2, at: [-3, 8.6, -49], hour: 14},
 {d: 1.7, at: [5.2, 8.5, -62.5]},
 {d: 1.5, at: [6.7, 8.5, -77], hour: 14.6, caption: 'Rue du Trésor'},
 {d: 1.7, at: [8, 8.6, -93]},
 {d: 1.7, at: [7.2, 9, -108]},
 // Winter: past the fountain, up the street and the stairs to the castle.
 {d: 1.7, at: [5.9, 9.6, -121], hour: 15.2, season: 'winter'},
 {d: 1.5, at: [2.4, 10.3, -132.5]},
 {d: 1.4, at: [-5.5, 11.2, -138.6], hour: 15.6},
 {d: 1.6, at: [-15.5, 12.4, -139.4], caption: 'Fontaine du Banneret'},
 {d: 1.6, at: [-27.5, 14.5, -136.6]},
 {d: 1.6, at: [-40, 16.8, -133.2], hour: 16},
 {d: 1.5, at: [-52, 19, -133.6]},
 {d: 1.5, at: [-63, 21.4, -138.2]},
 {d: 1.4, at: [-71, 25.5, -143]},
 {d: 1.5, at: [-77.6, 32.5, -151.8], hour: 16.1},
 {d: 1.5, at: [-85.5, 37.5, -160]},
 {d: 1.5, at: [-95, 42.5, -163.8]},
 {d: 1.5, at: [-107, 46, -161.3]},
 {d: 1.9, at: [-122, 49, -156], look: facade, hold: 0.4},
 {d: 2.6, at: [-146, 57, -145], hour: 16.2, look: facade, hold: 0.85, caption: 'La Collégiale et le Château'},
 {d: 3, at: [-184, 74, -140], look: facade, hold: 1, fov: 48},
 {d: 3.2, at: [-224, 90, -166], hour: 16.35, look: facade, hold: 1},
 // The turn around the Château: the Alps behind it, then the sunset.
 around(3.2, 300, 150, 103, {hour: 16.5, fov: 42}),
 around(3.4, 333, 205, 108, {hour: 16.7, fov: 40}),
 around(3.5, 4, 235, 107, {hour: 16.9}),
 around(3.5, 31, 245, 103, {hour: 17}),
 // Slower under the closing card.
 around(3.4, 50, 245, 100, {hour: 17.1}),
 around(2.6, 57, 245, 99)
];
const pace = 0.9;
export const bird = birdFlight(waypoints.map(w => ({...w, d: w.d * pace})));

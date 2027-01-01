import {birdFlight, type Waypoint} from './birdFlight.ts';

// The bird's flight over the city through the four seasons. The viewer plays
// it live and scripts/film-shots.mjs records it as a film. Poses are in metres
// east, up and south of the viewer's origin.
export const seasons = {
 spring: {date: '2026-04-24', weather: 'clear', name: 'Printemps'},
 summer: {date: '2026-07-04', weather: 'clear', name: 'Été'},
 autumn: {date: '2026-10-23', weather: 'clear', name: 'Automne'},
 winter: {date: '2026-01-15', weather: 'overcast', name: 'Hiver'}
};
const facade = [-132, 53, -190],
 steamer = [402, 8, -20],
 town = [-60, 45, -60];
const waypoints: Waypoint[] = [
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
 {d: 1.5, at: [-77.6, 32.5, -151.8], hour: 16.3},
 {d: 1.5, at: [-85.5, 37.5, -160]},
 {d: 1.5, at: [-95, 42.5, -163.8]},
 {d: 1.5, at: [-107, 46, -161.3]},
 {d: 1.9, at: [-122, 49, -156], look: facade, hold: 0.4},
 {d: 2.6, at: [-146, 57, -145], hour: 16.6, look: facade, hold: 0.85, caption: 'La Collégiale et le Château'},
 {d: 3, at: [-184, 74, -140], look: facade, hold: 1, fov: 48},
 {d: 3.2, at: [-224, 90, -166], hour: 17.1, look: facade, hold: 1},
 {d: 3.4, at: [-248, 100, -212], hour: 17.4, look: facade, hold: 1, fov: 44},
 // Almost still under the closing card.
 {d: 3.4, at: [-254, 104, -252], hour: 17.7, look: facade, hold: 1, fov: 42},
 {d: 2.6, at: [-252.5, 104.5, -266], look: facade, hold: 1}
];
const pace = 0.9;
export const bird = birdFlight(waypoints.map(w => ({...w, d: w.d * pace})));

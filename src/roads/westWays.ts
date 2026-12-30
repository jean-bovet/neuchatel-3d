import type {Streets} from './street';

export const west: Streets = {
 51870994: {
  j: (_, length, b) => {
   for (let d = 1; d <= 15; d++) b.add(length - d);
  }
 }, // toe of the Stand bank
 36136021: {R: true}, // Grise-Pierre
 35536365: {z: Infinity}, // Pain-Blanc
 40705398: {d: 'roulant'},
 30573024: {d: 'roulant'},
 44680234: {d: 'roulant', W: true, k: (open, length) => open(282, length, 1)}, // Chemin-Vieux wall cap
 44680235: {d: 'roulant', k: (open, length) => open(222, length, 0), x: -1592}, // Martenet
 1593990708: {d: 'roulant', r: 4}, // Tivoli drive
 374018698: {d: 'roulant'},
 157637741: {d: 'serrieres', a: (_, z) => z > 800, k: (_, __, b) => b.add(366.7)},
 157637743: {d: 'serrieres', a: x => x < -2100}, // Troncs
 158080365: {d: 'serrieres', e: 2}, // Papeterie
 35535518: {d: 'serrieres', k: (open, length) => open(length - 4.6, length, 1)}, // Coquemène terrace
 32795606: {k: open => open(0, 6, 1)}, // Farel at Passage du Temple
 736304491: {H: true},
 967355127: {k: open => open(0, 5.54, 0)}, // Gabriel forest track
 44680663: {k: (_, __, b) => b.add(321)} // Maujobia
};

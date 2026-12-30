import type {Streets} from './street';

export const east: Streets = {
 33487161: {d: 'bellevaux', z: -980, a: (_, z) => z <= -980},
 39727171: {d: 'bellevaux', a: x => x > 1330},
 1589223028: {d: 'bellevaux', R: true},
 35567627: {z: Infinity}, // Chantemerle
 35966961: {z: Infinity},
 974776889: {S: -830}, // Mail
 374020233: {S: -1110}, // Mont-Riant
 40189254: {R: true}, // Falaises
 706206931: {R: true},
 35479273: {H: true, X: [1070, 9]}, // Crêt Taconnet
 386334777: {k: (open, length) => open(2.8, length)}
};

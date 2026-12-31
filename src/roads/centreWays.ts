import type {Streets} from './street';

export const centre: Streets = {
 32148543: {X: [-713, 8]}, // Petit-Pontarlier
 1315428528: {H: true, X: [-682, 9]}, // Trois-Portes
 94403168: {B: true}, // Gratte-Semelle
 // Evole: the wall stands at the carriageway on the hill side before the bridge.
 1426896587: {k: open => open(228, 263, 0)}
};

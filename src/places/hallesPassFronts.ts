import * as T from 'three';
import {type Kit, stone} from './shared/kit';
import {front} from './shared/craft';
import {hallesBays, hallesLength, hallesLevels, hallesMouths, hallesPassAt, hallesPassYaw} from '../roads/hallesPass';

// The ground floor of the bay that holds each mouth of the passage: plain
// Hauterive stone around the arch. The places draw everything else.
// Stone slab from x0 to x1 and y0 to y1, open below the arch from c0 to c1.
function portal(k: Kit, end: number, x0: number, x1: number, c0: number, y0: number, y1: number, depth: number) {
 const m = hallesMouths[end ? 'east' : 'west'],
  c1 = c0 + m.to - m.from,
  floor = hallesLevels[end];
 const line = new T.Shape();
 line.moveTo(x0, y0);
 line.lineTo(c0, y0);
 for (let j = 0; j <= 10; j++) {
  const u = j / 10;
  line.lineTo(c0 + (c1 - c0) * u, floor + m.spring + (m.crown - m.spring) * (1 - (2 * u - 1) ** 2));
 }
 line.lineTo(c1, y0);
 line.lineTo(x1, y0);
 line.lineTo(x1, y1);
 line.lineTo(x0, y1);
 k.add(new T.ExtrudeGeometry(line, {depth, bevelEnabled: false}), [0, 0, -0.3], stone);
 // Enamel house number above the arch, as in the photographs.
 k.fine(local => local.box([(c0 + c1) / 2, floor + m.crown + 0.28, depth - 0.29], [0.2, 0.16, 0.02], 0x2c57a0));
}

// Interpreted ceiling lights, shared between the two places.
function lights(k: Kit, ...at: number[]) {
 for (const t of at)
  k.at(hallesPassAt(t * hallesLength, 0, 2.91), hallesPassYaw, () =>
   k.box([0, 0, 0], [1.2, 0.05, 0.14], 0xfff0c8, 'lamp')
  );
}

/** The bay of Place des Halles 11 that terraceFront leaves open. */
export function hallesPassWest(k: Kit) {
 const {wall, from} = hallesMouths.west,
  [north, south] = wall;
 front(k, south, north, () => {
  const base = k.height((north[0] + south[0]) / 2, (north[1] + south[1]) / 2);
  portal(k, 0, 0, hallesBays[0], from, base - 0.3, base + 3.46, 0.46);
 });
 lights(k, 0.14, 0.38);
}

/** The bay of Rue du Seyon 1 that shoppingStreet leaves open. */
export function hallesPassEast(k: Kit) {
 const {wall, to} = hallesMouths.east,
  [north, south] = wall;
 front(k, north, south, L => {
  const y = k.height((north[0] + south[0]) / 2, (north[1] + south[1]) / 2) + 0.23;
  portal(k, 1, L - hallesBays[1], L, L - to, y - 0.5, y + 3.81, 0.5);
 });
 lights(k, 0.62, 0.86);
}

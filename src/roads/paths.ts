import type {Geography} from '../data/geography';
import {crossingRamp} from './crossings';

// OSM centrelines in geography.json. The extract has no width or finish
// tags. Infer a narrow earth trail on the wooded slopes, compacted paths
// lower down and regular paving on urban walks. Use measured corridor estimates where
// available, retaining the narrow defaults on trails and quays.
// A walking way that carries a `width` in geography.json is paved that wide:
// metres from one side to the other, the same key and unit as the lanes the
// network draws (lane-widths.py). Returns half of it, the offset to each side.
export function walkWidth({kind, width}: Geography['roads'][number]) {
 return typeof width === 'number' && /^(pedestrian|footway|path|cycleway)$/.test(kind) ? width / 2 : undefined;
}
export function pathStyle(road: Geography['roads'][number]) {
 const {id, kind, points} = road,
  halfWidth = walkWidth(road);
 const cycle = kind === 'cycleway',
  trail = kind === 'path',
  foot = kind === 'footway';
 if (!cycle && !trail && !foot && kind !== 'pedestrian') return;
 const [x, z] = points[0];
 const loop = id === 44680836 || id === 44680837;
 const wooded = z < -1400 || (x < -450 && z < -700);
 // Clear of the road sheets in the bundled SWISSIMAGE insets. Leave
 // roadside cycle lanes, steps and the Serrières channel to local geometry.
 // The three short links above the Vauseyon switchbacks meet a service
 // drive along their northern edge. Leave its 3.4 m sheet unobstructed.
 const setback = id === 1150184044 || id === 1150184045 ? 2 : id === 33900011 || id === 171768905 ? 5 : 0;
 const fine = id === 86922702 || id === 389767768 || id === 1218245301 || id === 1152408616 || id === 1239579691;
 const inset =
  fine ||
  id === 1125456843 ||
  id === 553052867 ||
  // The fork on the creased bank below Route de Neuchâtel.
  id === 967342300 ||
  id === 145774204 ||
  id === 967643587 ||
  id === 220892596 || // Crosses the road there on a 50% slope.
  setback > 0 ||
  [171768907, 32148542, 389767767, 1150184046, 32890566, 30692325, 31132515, 31133083, 201186838].includes(id!);
 // Crossing links share the asphalt shader so the yellow bars stay visible.
 const paved = !halfWidth && (loop || (!cycle && !trail && !wooded && !points.some(([x, z]) => !crossingRamp(x, z))));
 const width = cycle
  ? id === 43141407
   ? 2.1
   : 1.5
  : loop
    ? 1
    : trail
      ? wooded
       ? 0.68
       : 0.83
      : (halfWidth ?? (inset || wooded ? 0.8 : 1));
 const color = cycle
  ? 0x727474
  : loop
    ? 0xbca786
    : trail
      ? wooded
       ? 0x988369
       : 0xb39f82
      : halfWidth
        ? 0xb6ab99
        : foot
          ? wooded
           ? 0xa39886
           : 0xaaa59c
          : 0xb9ae9e;
 return {width, color, paved, inset, cycle, setback, fine: fine || !!halfWidth, wide: !!halfWidth};
}

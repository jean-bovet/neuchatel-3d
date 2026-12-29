import {unit} from '../ground/streetGrades.ts';

// The lane below Rue des Acacias (© OpenStreetMap contributors, 1379253530)
// goes down to an underground garage between two retaining walls. The footway
// 1152401419 runs level on the south one, 2.8 m from the mapped line, and the
// parking lane on the north one. The 2.9 m grid joins the three in one bank.
// Keep the surveyed level of the lane between the walls and leave the grades
// of its neighbours beyond them.
export const acaciasRamp = {
 way: 1379253530,
 minX: -570,
 minZ: -1130,
 width: 40,
 depth: 20,
 columns: 15,
 rows: 43,
 open: false,
 shape(x: number, z: number, h: number) {
  const dx = x + 572.33,
   dz = z + 1110.11,
   along = 0.9907 * dx - 0.1362 * dz,
   south = 0.1362 * dx + 0.9907 * dz;
  // Level for the first 10 m, then 11% down to the garage door.
  const floor = 195.7 - 0.111 * unit((along - 9.7) / 27) * 27,
   rise = Math.max(unit((south - 1.8) / 0.25), unit((-2.5 - south) / 0.4), unit((along - 37.9) / 0.4));
  return floor + rise * (h - floor);
 }
};

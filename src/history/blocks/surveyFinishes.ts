import type {Finish} from './finishes.ts';

// Which finish a surveyed building names. Sources are in docs/history-finishes.md.
//
// A finish, or one that changes with the year: the first finish, then a year
// and the finish from that year on, as often as needed.
export type Dated = Finish | (Finish | number)[];
export const finishIn = (dated: Dated, year: number) =>
 (typeof dated === 'string'
  ? dated
  : dated.reduce((finish, from, i) => (i % 2 && year >= (from as number) ? dated[i + 1] : finish))) as Finish;

// Named buildings first: the eight characters after ID_ of the survey id,
// then the finish of the walls and of the roofs.
export const surveyFinishes: Record<string, [walls: Dated, roofs: Dated]> = {
 // Maison des Halles: both fronts in yellow stone (Reutter 1879).
 '2C5CB9D9': ['limestone', 'tile'],
 // Walls with a read source for their stone. A roof is named where one is read.
 // Collégiale: three stones, glazed tiles of about 1870 (city report 14-005).
 // Tile before 1870 is an estimate, #273.
 EA00076D: ['limestone', 'tile'],
 // Station of 1936: yellow stone facing (ISOS), tiles in a photograph of 1936, #276
 CC85CE45: ['limestone', 'tile'],
 // Hôtel des Postes: Hauterive stone and Valais slate (Schweizerische Bauzeitung, 1897), #286
 '6AF6CE4B': ['limestone', 'slate'],
 // Roofs with no dated source yet.
 '1FE475E1': ['limestone', 'plain'], // Collège latin: Hauterive stone (city report 12-013), #274
 '9F4BE420': ['limestone', 'plain'], // Hôtel de Ville: Hauterive stone (city report 14-018), #277
 // Château (#275): rubble under render for centuries, and rendered again in
 // 1987 to 1991 (canton leaflet on the façades, 2025). Between the start of
 // the 1905 restoration and 1991 the state of the walls is not read at a
 // source, so they stay plain. Roofs have no dated source.
 '1BFC9017': [['plaster', 1905, 'plain', 1991, 'plaster'], 'plain'],
 // Tour de Diesse: left plain. Rubble shaft and dressed belfry share the record, #285.
 '204BD7AD': ['plain', 'plain'],
 // Faubourg de l'Hôpital 22: rebuilt in 1898, materials not given (INSA), #282
 BA779CA9: ['plain', 'plain']
};

// The old town, as the historical city draws its occupied centre.
export const oldTown = (x: number, z: number) => ((x + 45) / 245) ** 2 + ((z + 125) / 157) ** 2 <= 1;

// The coherent west of the Faubourg de l'Hôpital, with the north side of the
// Faubourg du Lac, from the Place de l'Hôtel-de-Ville to just short of the
// Rue de l'Orangerie.
export const faubourg = (x: number, z: number) => ((x - 315) / 135) ** 2 + ((z + 228) / 99) ** 2 <= 1;

// Then the rules of two districts, for buildings that stand before 1850.
//
// Faubourg (#282). Walls: yellow stone is nowhere more present than on these
// fronts (ISOS 2008, p. 60), so dressed stone, an estimate for each house.
// Roofs: no covering is named, so plain.
//
// Old town.
// Roofs: tiles replaced shingles after the fire of 1450, so a roof the survey
// colours as tile is tile. A roof it colours as slate is an estimate from the
// 2023 aerial image. Other coverings stay plain.
// Walls: houses were rendered as a rule, which is an estimate for each one.
// Records wider than 35 m are not houses and stay plain.
export function surveyFinish(
 id: string,
 roof: boolean,
 [west, , north, east, , south]: number[],
 start: number,
 tint: ArrayLike<number>
): Dated {
 const named = surveyFinishes[id.slice(3, 11)];
 if (named) return named[+roof];
 if (!roof && start < 1850 && faubourg((west + east) / 2, (north + south) / 2)) return 'limestone';
 if (id.length < 11 || start >= 1850 || !oldTown((west + east) / 2, (north + south) / 2)) return 'plain';
 if (!roof) return Math.max(east - west, south - north) > 35 ? 'plain' : 'plaster';
 // Survey colours: tile is red, slate a dark blue grey, gravel and the rest lighter.
 return tint[0] > 1.3 * tint[2] ? 'tile' : tint[2] < 42 ? 'slate' : 'plain';
}

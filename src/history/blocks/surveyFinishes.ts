import type {Finish} from './finishes.ts';

// Surveyed buildings that name a finish: the eight characters after ID_ of
// their survey id, then the finish of the walls and of the roofs.
// Give the source of each material in docs/history-finishes.md.
//
// Croix-du-Marché, a trial of the palette. Every row is an estimate with no
// dated source. Walls: the canton's account of the yellow stone says it was
// mostly rendered before the 18th and 19th centuries, so the houses take
// plaster. Only the dressed front of the Hôtel du Banneret, as it stands
// today, takes limestone. Roofs follow the tile or slate that the survey
// colour already infers from the 2023 aerial image.
export const surveyFinishes: Record<string, [walls: Finish, roofs: Finish]> = {
 '5D78A26F': ['limestone', 'tile'], // Hôtel du Banneret
 '0492DECE': ['plaster', 'slate'], // corner of Rue du Trésor
 E0CEBBA4: ['plaster', 'tile'], // south side
 '99AC0B16': ['plaster', 'tile'], // behind the fountain
 '2DE534BB': ['plaster', 'slate'], // north side, west
 '99A6CAA0': ['plaster', 'tile'], // north side, middle
 BDE97087: ['plaster', 'tile'], // north side, east
 D0258342: ['plaster', 'tile'] // east side
};

export const surveyFinish = (id: string, roof: boolean): Finish => surveyFinishes[id.slice(3, 11)]?.[+roof] ?? 'plain';

// Surveyed surfaces copied into the batch that draws finishes. The program of
// the whole city stays plain, so only these buildings pay for the patterns.
// See the cost in docs/history-finishes.md.
export type Lifted = {positions: number[]; colors: number[]; times: number[]; levels: number[]; facades: number[]};
export const lifting = (): Lifted => ({positions: [], colors: [], times: [], levels: [], facades: []});

import type {Finish} from './finishes.ts';

// Surveyed buildings that name a finish, by the start of their survey id.
// Give the source of each material in docs/history-finishes.md.
type Named = {walls?: Finish; roofs?: Finish};
//
// Croix-du-Marché, a trial of the palette. Every row is an estimate with no
// dated source. Walls: the canton's account of the yellow stone says it was
// mostly rendered before the 18th and 19th centuries, so the houses take
// plaster. Only the dressed front of the Hôtel du Banneret, as it stands
// today, takes limestone. Roofs follow the tile or slate that the survey
// colour already infers from the 2023 aerial image.
export const surveyFinishes: Record<string, Named> = {
 ID_5D78A26F: {walls: 'limestone', roofs: 'tile'}, // Hôtel du Banneret
 ID_0492DECE: {walls: 'plaster', roofs: 'slate'}, // corner of Rue du Trésor
 ID_E0CEBBA4: {walls: 'plaster', roofs: 'tile'}, // south side
 ID_99AC0B16: {walls: 'plaster', roofs: 'tile'}, // behind the fountain
 ID_2DE534BB: {walls: 'plaster', roofs: 'slate'}, // north side, west
 ID_99A6CAA0: {walls: 'plaster', roofs: 'tile'}, // north side, middle
 ID_BDE97087: {walls: 'plaster', roofs: 'tile'}, // north side, east
 ID_D0258342: {walls: 'plaster', roofs: 'tile'} // east side
};

export const surveyFinish = (id: string, part: keyof Named): Finish =>
 surveyFinishes[id.slice(0, 11)]?.[part] ?? 'plain';

// Surveyed surfaces copied into the batch that draws finishes. The program of
// the whole city stays plain, so only these buildings pay for the patterns.
// See the cost in docs/history-finishes.md.
export type Lifted = {positions: number[]; colors: number[]; times: number[]; levels: number[]; facades: number[]};
export const lifting = (): Lifted => ({positions: [], colors: [], times: [], levels: [], facades: []});

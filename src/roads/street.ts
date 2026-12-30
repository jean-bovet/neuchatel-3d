import type {Geography} from '../data/geography';
import {oldTown} from './oldTownWays.ts';
import {waterfront} from './waterfrontWays.ts';
import {stairs} from './stairsWays.ts';
import {station} from './stationWays.ts';
import {centre} from './centreWays.ts';
import {east} from './eastWays.ts';
import {west} from './westWays.ts';
import {north} from './northWays.ts';

type Road = Geography['roads'][number];
type Edit = (road: Road, points: Road['points']) => Road;
type Open = (a: number, b: number, side?: 0 | 1) => void;
// These keys ship verbatim. Keep them short for the compressed startup budget.
export type Street = {
 /** Keep the original surface lift even on a ridge. */
 low?: boolean;
 /** Fit the ribbon approach to the original nodes before measuring. */
 f?: Edit;
 /** Edit the paving copy before the network pass. */
 p?: Edit;
 /** Sample a two-metre footway across its width. */
 w?: boolean;
 /** Paint only these crossing endpoints. */
 b?: number[][];
 /** Number of source nodes painted on the central sheet. */
 c?: number;
 /** Continue the Bercles axis on the surveyed shelf after node four. */
 s?: number[][];
 /** Keep the painted port shoulders under the surveyed ribbon. */
 P?: boolean;
 // The sheet is lower than the ribbon. Ease onto it over the run unless apart.
 /** District sheet name. */
 d?: string;
 /** Leave this part of the way clear of the sheet transition. */
 a?: (x: number, z: number) => boolean;
 /** Southern limit of the survey transition in metres. */
 z?: number;
 /** Length of the transition in metres (default 8). */
 r?: number;
 /** Rate of release of the bank support. */
 e?: number;
 /** Hide the ribbon north of this z coordinate. */
 h?: number;
 // Side 0 is the first cut list, 1 the second. Omit it to clear both.
 /** Keep the wall cap full width and omit the extra break. */
 W?: boolean;
 // Apply cuts before sampling, then junction setbacks after sampling.
 /** Kerb cuts and breaks before regular sampling. */
 k?: (open: Open, length: number, breaks: Set<number>) => void;
 /** Junction setbacks, extra samples and stripe gaps after regular sampling. */
 j?: (open: Open, length: number, breaks: Set<number>, gaps: number[]) => void;
 // Ground sampling across ridges and hillside lanes.
 /** Sample the ridge and keep a centre row. */
 R?: boolean;
 /** Lift the hillside ribbon. */
 H?: boolean;
 /** Sample the service bank across the lane. */
 B?: boolean;
 /** Last segment requiring 1.1 m spacing. */
 F?: number;
 /** Z coordinate of the terrain seam. */
 S?: number;
 /** Keep a centre row on this bend. */
 m?: (x: number) => boolean;
 /** Sample across the bank within this distance of x. */
 X?: [x: number, radius: number];
 /** Use a plain first cross section above this x coordinate. */
 x?: number;
};
export type Streets = Record<number, Street>;

// One entry per mapped way, shared by the sheet, paving and ribbon passes.
export const street: Streets = {
 ...oldTown,
 ...waterfront,
 ...stairs,
 ...station,
 ...centre,
 ...east,
 ...west,
 ...north
};

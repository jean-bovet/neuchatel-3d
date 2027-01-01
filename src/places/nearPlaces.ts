import type {Place} from './shared/kit';

// Production includes the draw-only places in near.json and prepared fronts.
export const files = import.meta.glob<Place>('./*-place.ts', {eager: true, import: 'place'});

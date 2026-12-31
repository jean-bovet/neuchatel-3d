import type {Place} from './shared/kit';

// The production build narrows this glob to the draw-only places in near.json.
export const files = import.meta.glob<Place>('./*-place.ts', {eager: true, import: 'place'});

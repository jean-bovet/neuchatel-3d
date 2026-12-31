import type {Place} from './shared/kit';
import {hopital} from './faubourgs';

// The service loop south of the approach is drawn with the car park.
export const place: Place = {draw: hopital, grade: g => void g.surfaceAreaIds?.add(39607624)};

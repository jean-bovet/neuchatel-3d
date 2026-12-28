import type {Place} from './shared/kit';
import {croix} from './marketLanes';
import {croixSquare, croixSigns} from './croixSquare';
import {gradeCroix} from './croixLevels';

export const place: Place = {
 draw(k) {
  croixSquare(k);
  croix(k);
 },
 signs: croixSigns,
 grade: gradeCroix
};

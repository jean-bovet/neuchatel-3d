import type {Place} from './shared/kit';
import {levelQuay} from './osterwald-place';
import {esplanade, gradeEsplanade} from './utopie';

export const place: Place = {
 draw: esplanade,
 // Quai Osterwald and the esplanade share a few ground cells at their corner.
 // The result depends on the order, so one place levels both, the quay first.
 grade(g) {
  levelQuay(g);
  gradeEsplanade(g);
 }
};

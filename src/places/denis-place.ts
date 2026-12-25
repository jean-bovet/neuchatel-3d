import type {Place} from './shared/kit';
import {paintedDetails} from './paintedDetails';
import {denis} from './schools';

export const place: Place = {draw: denis, signs: () => paintedDetails('denis')};

import type {Place} from './shared/kit';
import {farFacades} from './distantFacades';
import {observatoire} from './science';

export const place: Place = {draw: observatoire, far: farFacades.observatoire};

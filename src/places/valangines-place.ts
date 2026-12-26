import type {Place} from './shared/kit';
import {valangines} from './parcs';

export const place: Place = {draw: valangines, far: k => valangines(k, true)};

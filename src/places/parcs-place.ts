import type {Place} from './shared/kit';
import {paintedClock, parcs} from './parcs';

export const place: Place = {draw: parcs, far: k => parcs(k, true), signs: paintedClock};

import type {Place} from './shared/kit';
import {paintedDetails} from './paintedDetails';
import {suchard} from './serrieres';

export const place: Place = {draw: suchard, signs: () => paintedDetails('suchard')};

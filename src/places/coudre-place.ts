import type {Place} from './shared/kit';
import {paintedDetails} from './paintedDetails';
import {coudre} from './chaumont';

export const place: Place = {draw: coudre, signs: () => paintedDetails('coudre')};

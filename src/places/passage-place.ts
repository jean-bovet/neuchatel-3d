import type {Place} from './shared/kit';
import {paintedDetails} from './paintedDetails';
import {passage} from './historic';

export const place: Place = {draw: passage, signs: () => paintedDetails('passage')};

import type {Place} from './shared/kit';
import {paintedDetails} from './paintedDetails';
import {caves} from './terreaux';

export const place: Place = {draw: caves, signs: () => paintedDetails('caves'), limestone: true};

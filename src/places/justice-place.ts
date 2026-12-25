import type {Place} from './shared/kit';
import {paintedDetails} from './paintedDetails';
import {justice} from './historic';

export const place: Place = {draw: justice, signs: () => paintedDetails('justice'), limestone: true};

import type {Place} from './shared/kit';
import {paintedDetails} from './paintedDetails';
import {patinoires} from './littoral';

export const place: Place = {draw: patinoires, signs: () => paintedDetails('patinoires')};

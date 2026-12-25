import type {Place} from './shared/kit';
import {paintedDetails} from './paintedDetails';
import {funiculaire} from './pavilions';

export const place: Place = {draw: funiculaire, signs: () => paintedDetails('funiculaire')};

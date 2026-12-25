import type {Place} from './shared/kit';
import {paintedDetails} from './paintedDetails';
import {funichaumont} from './chaumont';

export const place: Place = {draw: funichaumont, signs: () => paintedDetails('funichaumont')};

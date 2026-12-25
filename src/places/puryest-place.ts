import type {Place} from './shared/kit';
import {marketDetails, shopLettering} from './oldTown';

export const place: Place = {draw: marketDetails, signs: k => shopLettering(k, 'puryest')};

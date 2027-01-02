import type {Place} from './shared/kit';
import {cercle} from './historic';
import {withoutSides} from './shared/light';

export const place: Place = {facade: true, draw: cercle, light: withoutSides(cercle), limestone: true};

import type {Place} from './shared/kit';
import {paintedDetails} from './paintedDetails';
import {funiculaire} from './pavilions';
import {ecluseGrade} from '../moving/ecluseRoute';

export const place: Place = {
 draw: funiculaire,
 signs: () => paintedDetails('funiculaire'),
 grade: g => ecluseGrade(g.coreTerrain!)
};

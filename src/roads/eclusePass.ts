import type {Passage} from './passages';
import {ecluseCut} from '../moving/ecluseRoute';

// The funicular's cuttings open the centre ground. The line itself is drawn in src/moving.
export const passage: Passage = {cut: [9, 'core', ecluseCut]};

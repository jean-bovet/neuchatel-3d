import type {Kit} from './shared/kit';
import {maladiereCladding} from './maladiereCladding';
import {maladiereEntrance} from './maladiereEntrances';
import {maladiereRoof} from './maladiereRoof';
import {maladiereSurroundings} from './maladiereSurroundings';

export function maladiere(k: Kit) {
  maladiereRoof(k);
  maladiereCladding(k);
  maladiereSurroundings(k);
  k.fine((local) => {
    maladiereEntrance(local, 92, -58, Math.PI, 'la maladière centre');
    maladiereEntrance(local, 33, 56.56, 0, 'NEUCHÂTEL XAMAX');
    maladiereEntrance(local, 109.25, 0, Math.PI / 2, 'SALLES DE SPORT');
  });
}
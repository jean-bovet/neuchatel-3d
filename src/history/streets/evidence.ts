import {firstYear} from '../era.ts';
import {opening} from './early.ts';

// Same order as the building key. See docs/history-road-evidence.md.
export const illustrative = 0,
 bounded = 1,
 documented = 2;

export function routeEvidence(way: Parameters<typeof opening>[0], year = opening(way)) {
 if (!year) return illustrative;
 const {kind, id = 0, name} = way;
 // Even a dated railway opening only establishes the corridor.
 if (kind === 'rail') return bounded;
 if ((id === 40703845 && year === 1991) || (id === 233136626 && year === 2013)) return documented;
 // The Pommier ramp has a recorded year of construction. See docs/history-1769.md.
 if (id === 1195121292 && year === 1776) return documented;
 // Back-projections beyond the market detail and the inferred civic junction.
 if (year === firstYear && ![31976948, 31976953].includes(id)) {
  if ([996075366, 35681662, 866043146, 46734944].includes(id) || opening({kind, name}) === firstYear)
   return illustrative;
 }
 if (year === 1790 && name === "Rue de l'Hôtel-de-Ville") return illustrative;
 // Port spur, stadium approaches and the access to the Utopie deck.
 if ([1007350546, 948721160, 995331939, 32539309, 1188051651, 1188051652].includes(id)) return illustrative;
 if (year === 1859 && ['Avenue de la Gare', 'Faubourg de la Gare', 'Place de la Gare'].includes(name ?? ''))
  return illustrative;
 if (year === 1865 && ['Avenue DuPeyrou', 'Rue de la Serre', 'Avenue Jean-Jacques-Rousseau'].includes(name ?? ''))
  return illustrative;
 // Interpolated district growth, later port aerial and a naming date.
 if (year === 1895 && ['Rue des Beaux-Arts', 'Rue du Musée', 'Quai Léopold-Robert'].includes(name ?? ''))
  return illustrative;
 if (kind === 'archive' || name === 'Avenue des Alpes') return illustrative;
 return bounded;
}

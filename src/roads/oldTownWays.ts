import type {Streets} from './street';
// Estimate the Château apron from the shared axis, including both channels.
export const chateauWalk = (path: number[][]) => path.length === 5 && path[0][0] === -35.73 && path[4][0] === -80.94;

export const oldTown: Streets = {
 24959531: {
  f: (road, points) => {
   // Stop both Pommier kerbs with the asphalt before computing the
   // junction arms. The last leg crosses the paved stair landing.
   return {...road, points: points.slice(0, -1), rim: road.rim!.slice(0, -1)};
  }
 }, // Pommier meets the stair landing
 26700102: {f: (r, p) => ({...r, points: p.slice(9)})}, // Faubourg de l'Hôpital
 26480453: {p: (r, p) => ({...r, points: p.slice(0, -1)})} // Château sett apron
};

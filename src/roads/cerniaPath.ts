// The path west of La Cernia (220892596) crosses Route de Neuchâtel. Its paving needs
// close samples on the three legs that touch the banks of the road.
export const cerniaFine = (id: number | undefined, leg: number) => id === 220892596 && leg > 12 && leg < 16;

// It passes under the asphalt, which reaches 3.6 m from a centreline that is
// straight where they cross.
export function cerniaLift(id: number | undefined, x: number, z: number) {
 if (id === 220892596 && Math.abs((x + 1868.88) * 0.985 - (z + 1893.72) * 0.1726) < 3.6) return 0.05;
}

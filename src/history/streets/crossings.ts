import {roads, type Point} from '../waterfront/trace.ts';

// Southernmost inferred market group. Leave the full early width of
// Flandres open to the bridge. Same local frame and tuple order as lost.ts.
export const hallesCorner = [20, -24, -6, 17, 7] as const;

// Fit the independent 1946 sketch to the survey and predecessor roofs
// present on the slider. Key by the original first quay coordinate.
// Illustrative gaps and bends, not new observations. See docs/history-crossings.md.
const corridors: Record<string, Point[]> = {
 '0,98': [
  [0, 59],
  [85, 61],
  [132, 67],
  [132, 6]
 ],
 '0,57': [
  [85, 61],
  [99, 17],
  [120, 13]
 ],
 '64,38': [
  [85, 61],
  [85, 100]
 ],
 '84,96': [
  [132, 67],
  [215, 68],
  [242, 57],
  [343, 56]
 ],
 '24,100': [
  [24, 107],
  [30, 156]
 ],
 '137,86': [
  [137, 86],
  [199, 86],
  [239, 74],
  [324, 74]
 ],
 '205,6': [
  [210.5, 6],
  [210.5, 35],
  [215, 46],
  [215, 81]
 ],
 '207,13': [
  [207, 13],
  [329, 13],
  [334, 102],
  [550, 102]
 ],
 '183,88': [
  [183, 80],
  [342, 80]
 ],
 '334,90': [
  [334, 102],
  [338, 159]
 ]
};
export const quay = roads.map(([width, ...points]): [number, ...Point[]] => {
 const key = points[0].join(',');
 // The post office and small wing 19 leave only a narrow passage.
 return [key === '205,6' ? 3 : width, ...(corridors[key] ?? points)];
});

// Pass on the uphill side of the Desor estate on the approach to the bend.
export function approach(id: number, from: number, points: Point[]): Point[] {
 if (id !== 26198069 || from !== 1850) return points;
 return [points[0], [891, -511], [909, -535], [926, -549], ...points.slice(1, -1), [1164, -678], points.at(-1)!];
}

// Start the usual four-year widening once the predecessor is gone.
// Keep the remainder of the long footways on their original schedule.
export function cleared(id: number | undefined, x: number, z: number) {
 if ((id === 51571978 || id === 1082406434) && x < 1401 && z > -873 && z < -829) return 2010;
 if ((id === 1245038653 || id === 995325065 || id === 948721162) && x < 1276 && z > -745 && z < -659) return 1967;
 return 0;
}

import {type Kit, type Place, iron, cream} from './shared/kit';
import {cafe} from './shared/craft';

export const place: Place = {draw: numa};
function numa(k: Kit) {
 for (const [x, z, r] of [
  [218, -8, 4.7],
  [226, -12, 5],
  [232, -16, 4.6],
  [239, -21, 5.3],
  [246, -26, 4.4],
  [221, 15, 4.3],
  [233, 10, 4.8],
  [246, -1, 4.7],
  [253, -8, 4.6],
  [184, 6, 2.7],
  [191, -2, 2.9],
  [197, -10, 2.8]
 ])
  k.trees.push([x, z, r]);
 for (const [x, z, a] of [
  [209, -51, 1.3],
  [221, -43, -1.5],
  [238, -39, 2.7],
  [237, -76, -2.1],
  [252, -69, 0.6],
  [231, -81, 2.4]
 ]) {
  k.at([x, k.height(x, z), z], a, () => {
   k.post([0, 1.75, 0], 0.086, 0.056, 3.5, iron);
   k.box([0, 3.09, 0.11], [0.45, 1.25, 0.32], iron);
   for (const [y, c] of [
    [3.48, 0xac2e20],
    [3.09, 0x725630],
    [2.7, 0x19955a]
   ])
    k.box([0, y, 0.287], [0.26, 0.25, 0.045], c);
  });
 }
 for (const [x, z] of [
  [242, -43],
  [210, -51],
  [190, 9],
  [202, -8],
  [221, -25],
  [251, -79],
  [218, -71]
 ])
  k.lamp(x, k.height(x, z), z, 6.4);
 for (const [x, z] of [
  [177, 8],
  [182, 3],
  [187, -3]
 ])
  cafe(k, x, z, 1.92, cream);
}

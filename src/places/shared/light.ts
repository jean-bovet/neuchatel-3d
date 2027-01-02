import {Matrix4, PlaneGeometry} from 'three';
import {unitBox} from './batch';
import {Kit, type Finish, type Maker} from './kit';

const plane = new PlaneGeometry(),
 outer = new Matrix4().makeTranslation(0, 0, 0.5);

/** The same drawing for computers to show from afar: a box under 30 cm deep
 * keeps only its outward face, as its sides are then thinner than a pixel.
 * Only for fronts drawn with +z pointing out of the wall, as `front` does. */
export const withoutSides =
 (draw: Maker): Maker =>
 k => {
  const full = new Kit(k.g);
  draw(full);
  for (const [kind, batch] of Object.entries(full.batches))
   for (const {shape, matrix, color} of batch.pieces) {
    const [, , , , , , , , x, y, z] = matrix.elements;
    if (shape === unitBox && Math.hypot(x, y, z) < 0.3)
     k.batches[kind as Finish].add(plane, matrix.clone().multiply(outer), color);
    else k.batches[kind as Finish].add(shape, matrix, color);
   }
 };

// The switch is read at the field of view of an ordinary view. The body always
// shows within the first distance, and the light version always past the second.
export const lightReach = [430, 470] as const;
/** Whether a front shows its light version, given whether it does already. */
export const showsLight = (distance: number, light: boolean, maximum: boolean) =>
 !maximum && distance > lightReach[light ? 0 : 1];

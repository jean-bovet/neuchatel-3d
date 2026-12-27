import {Box3, Vector3, type PerspectiveCamera} from 'three';
import {front} from './shared/craft';
import {harbourDecks} from './harbour-place';
import {quayRow} from './portEast';
import type {Kit, XY} from './shared/kit';
import {quayOffsets} from './portStages';

// Reuse the marina's seeded moorings. The independently moving steamer
// and its bridge must never be baked into this batch.
export function harbourOverview(k: Kit) {
 harbourDecks(k);
 quayRow(k);
 // Match the two moored launches, down to the cabin setback.
 for (const [i, a, b] of [
  [1, [363.8, -12.3], [341.8, -45.6]],
  [3, [417.4, -46.7], [390, -87.7]]
 ] as [number, XY, XY][])
  front(k, a, b, length => {
   const offset = quayOffsets[i];
   k.at([offset + (length - offset) * 0.56, 0, -5.66], 0, () => {
    k.box([0, 0.26, 0], [28.8, 0.53, 5.86], 0xa53528);
    k.box([0, 0.96, 0], [29, 1, 6.1], 0xf4efe0);
    k.box([-0.75, 2.55, 0], [21.9, 2.2, 4.92], 0x244756);
    k.box([-0.75, 3.78, 0], [23.65, 0.3, 5.98], 0xf4efe0);
    k.box([6, 4.53, 0], [4, 1.3, 3.9], 0xf4efe0);
   });
  });
}

// Projected distance to the whole waterfront, including both entrances.
// Hysteresis keeps a small orbit from changing levels on every frame.
const basin = new Box3(new Vector3(310, 0, -100), new Vector3(690, 15, 90));
export function harbourRange(camera: PerspectiveCamera) {
 return (basin.distanceToPoint(camera.position) * Math.tan((camera.fov * Math.PI) / 360)) / 0.445;
}

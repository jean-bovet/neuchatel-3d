import {BoxGeometry, PlaneGeometry, Shape, ShapeGeometry} from 'three';
import type {Kit} from './shared/kit';
import {sheetPlace, type Sheet, type Wall} from './shared/sheet';

// One south front across two survey footprints. See docs/places/faubourghopital61.md.
export const colours = {
 wall: 0xe9e6dd,
 stone: 0xc9a263,
 shutter: 0x55302a,
 roof: 0x7a4434,
 frame: 0xd9d3c6,
 foot: 0xd5d0c4
};
export const south: Pick<Wall, 'wall' | 'foot'> = {wall: [5.9, 13.4], foot: [5.9, 6.55]};
export const lower = {y: 7.88, w: 0.98, h: 1.72, rise: 0.1, leaf: 0.56, bars: 3},
 upper = {...lower, y: 11.1, h: 1.96};
const weathered = 0x77604a;

export function opening(
 k: Kit,
 x: number,
 y: number,
 w: number,
 h: number,
 centre: number,
 width: number,
 height: number,
 colour = 0x5b3527
) {
 const face = new PlaneGeometry();
 k.add(face, [x, y, 0.13], colours.stone, 'solid', [w, h, 1]);
 k.add(face, [x, centre, 0.155], colour, 'solid', [width, height, 1]);
}

export function dormer(k: Kit, near: Parameters<NonNullable<Sheet['extra']>>[2], x: number) {
 // Omit the back face inside the roof.
 const body = new BoxGeometry();
 body.setIndex(Array.from(body.index!.array.slice(0, 30)));
 k.add(body, [x, 15.05, -1.25], 0x4b3d37, 'solid', [1.25, 1.3, 1.9]);
 near(d => {
  d.box([x, 15.75, -1.2], [1.4, 0.12, 2.1], 0x6f8578);
  d.box([x, 15, -0.28], [0.55, 0.95, 0.04], 0x2c3136);
 });
}

const gable = {w: 0.94, h: 1.72, leaf: 0, bars: 3},
 corner = {from: 6.4, to: 13, w: 0.62, step: 0.52};
export const sheet: Sheet = {
 survey: 'A4473923',
 target: [693.9, 9.8, -479.2],
 colours,
 walls: [
  {
   ...south,
   left: [689.58, -479.77],
   right: [696.52, -478.87],
   bays: [2.7, 5.32],
   rows: [lower, upper],
   corners: [{ends: ['left'], ...corner}],
   pipes: [0.2]
  },
  {
   ...south,
   left: [696.52, -478.87],
   right: [699.25, -478.51],
   bays: [1.62],
   rows: [upper]
  },
  {
   left: [691.66, -494.86],
   right: [689.58, -479.77],
   wall: [5.9, 13.2],
   foot: south.foot,
   bands: [13.28],
   corners: [
    {ends: ['left'], ...corner, w: 0.4},
    {ends: ['right'], ...corner}
   ],
   bays: [2.3, 4.25, 6.22, 8.76, 11.28, 13.94],
   rows: [{...gable, y: 10.86}]
  },
  {
   // Trim the rectangle under both slopes. Keep the bays fixed in the street.
   left: [691.36, -492.68],
   right: [689.96, -482.53],
   wall: [13.36, 15.75],
   bays: [5.12, 7.76, 10.37].map(x => x - 1.4),
   rows: [{...gable, y: 14.65}]
  }
 ],
 extra(k, wall, near) {
  if (wall === 0) {
   // Continuous timber moulding to the east corner of 63.
   const length = Math.hypot(715.02 - 689.58, -476.46 + 479.77);
   k.box([length / 2, 13.3, 0.275], [length, 0.36, 0.55], 0x6b3a2a);
   dormer(k, near, 5.13);
  } else if (wall === 1) {
   dormer(k, near, 1.51);
   opening(k, 1.35, 7.7, 1.9, 2.8, 7.43, 1.3, 2.25);
   // The stack at the boundary is shared with 63.
   for (const x of [0.25, 2.75]) k.box([x, 18.6, -4], [0.9, 4, 0.8], 0xb7ab97);
  } else {
   const face = new PlaneGeometry();
   const {bays, rows} = sheet.walls[wall];
   for (const x of bays!)
    for (const s of [-1, 1]) k.add(face, [x + s * 0.77, rows![0].y, 0.275], weathered, 'solid', [0.5, 1.72, 1]);
   if (wall === 2) {
    opening(k, 14.03, 7.74, 1.5, 2.2, 7.74, 1.24, 1.98, weathered);
    // Painted triangles below the surveyed half-hip.
    for (const [base, tip] of [
     [2.2, 0],
     [12.45, 15.2]
    ]) {
     const slope = new Shape();
     slope.moveTo(base, 13.36);
     slope.lineTo(tip, 13.36);
     slope.lineTo(base, 15.75);
     k.add(new ShapeGeometry(slope), [0, 0, 0.02], colours.wall);
    }
   }
  }
 }
};

export const place = sheetPlace(sheet);

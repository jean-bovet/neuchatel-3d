import {Shape, ShapeGeometry, SphereGeometry} from 'three';
import {iron} from './shared/kit';
import {sheetPlace, type Sheet} from './shared/sheet';

// Survey wall and roof ridge. The photograph gives the proportions below
// the eaves. See docs/places/pommier9.md.
export const sheet: Sheet = {
 survey: '42B3D43B',
 colours: {wall: 0xf0eada, stone: 0xd0ab62, shutter: 0xb2b3a4, roof: 0x8a5238, frame: 0xf4f1e6, foot: 0x9b9a95},
 walls: [
  {
   left: [-134.85, -77.54],
   right: [-128.81, -70.22],
   wall: [15.15, 24.6],
   foot: [12.2, 15.15],
   bands: [17.67, 21.55],
   eaves: {y: 24.55, out: 0.5},
   corners: [
    {ends: ['left', 'right'], from: 15.15, to: 24.25, w: 0.28, step: 0.62, strip: true},
    {ends: ['left', 'right'], from: 15.15, to: 24.25, w: 0.6, step: 0.62},
    {ends: ['right'], from: 12.5, to: 15.15, w: 0.6, step: 0.62}
   ],
   bays: [3.22, 6.22],
   rows: [
    {y: 16.45, w: 1.18, h: 1.52, leaf: 0.62},
    {y: 19.62, w: 1.18, h: 2.2, leaf: 0.62, bars: 3},
    {y: 23.08, w: 1.18, h: 1.45, leaf: 0.62}
   ],
   shut: [[1, 0]],
   pipes: [9.42]
  }
 ],
 extra(k, _, near) {
  // The stone, timber and door share a springing line.
  function arch(left: number, right: number, crown: number, out: number, colour: number) {
   const r = (right - left) / 2,
    shape = new Shape();
   shape.moveTo(-r, 12.3);
   shape.lineTo(r, 12.3);
   shape.lineTo(r, 13.6);
   shape.absellipse(0, 13.6, r, crown - 13.6, 0, Math.PI, false, 0);
   k.add(new ShapeGeometry(shape, 6), [(left + right) / 2, 0, out], colour);
  }
  arch(5.37, 7.91, 14.8, 0.16, 0xbfa066);
  arch(5.68, 7.61, 14.58, 0.18, 0x542d25);
  arch(5.75, 7.54, 14.51, 0.2, 0x2a2a2e);

  // The west end of the bare survey ridge is at 28.89 m.
  k.box([6, 28.25, -3.2], [0.54, 2.1, 0.55], sheet.colours.stone);
  near(d => {
   d.box([6, 29.36, -3.2], [0.65, 0.12, 0.66], sheet.colours.roof);
   d.post([4.835, 29.09, -2.325], 0.045, 0.045, 0.46, iron, 6);
   d.add(new SphereGeometry(0.1, 8, 5), [4.835, 29.39, -2.325], iron);
  });
 }
};

export const place = sheetPlace(sheet);

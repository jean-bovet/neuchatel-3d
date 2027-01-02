import {sheetPlace, type Sheet} from './shared/sheet';

// West wall endpoints from swissBUILDINGS3D. All levels below the eaves,
// openings, stonework and roof furniture are estimates. See docs/places/hochberg19.md.
export const sheet: Sheet = {
 survey: '8EA86092',
 colours: {wall: 0xf0ede4, stone: 0xe3cea2, shutter: 0x82948a, roof: 0x514f50, frame: 0xf6f0e0},
 walls: [
  {
   left: [-420.37, -48.88],
   right: [-414.46, -37.23],
   wall: [27.16, 42.3],
   bands: [35.62, 35.9],
   eaves: {y: 42.2, out: 0.72, brackets: 0.37},
   corners: [
    {ends: ['left', 'right'], from: 36.1, to: 41.9, w: 0.63, step: 0.64, strip: true},
    {ends: ['left', 'right'], from: 27.2, to: 35.5, w: 0.66, step: 0.46}
   ],
   bays: [3.13, 6.53, 9.93],
   rows: [
    {y: 30.9, w: 1.1, h: 1.75, bars: 0},
    {y: 33.75, w: 1.1, h: 1.75, bars: 0},
    {y: 37.15, w: 1.16, h: 2, bars: 0, crown: 'curve'},
    {y: 40.25, w: 1.16, h: 2, bars: 0, crown: 'crest'}
   ],
   dormers: {
    y: 43.36,
    w: 1.52,
    h: 1.8,
    out: 0.5,
    depth: 2,
    list: [{at: 3.13}, {at: 6.53, head: 'curve', blind: true}, {at: 9.93}]
   },
   stacks: [
    {at: 1.61, back: 1.24, from: 43.2, to: 46.5},
    {at: 11.45, back: 1.24, from: 43.2, to: 46.5}
   ],
   pipes: [1.66, 11.3]
  }
 ]
};

export const place = sheetPlace(sheet);

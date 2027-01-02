import {BufferGeometry, CircleGeometry, Float32BufferAttribute, PlaneGeometry} from 'three';
import {glass, iron, type Kit, type P} from './shared/kit';
import {sheetPlace, type Sheet} from './shared/sheet';

// Surveyed wall ends and eaves. The openings, stonework, buttress and colours
// are estimates from photographs. See docs/places/tresor2.md.
const eaves = {y: 17.55, out: 0.35};
const foot: [number, number] = [5.5, 6.55];
const bands = [10.5, 14.45];
const wood = 0x6b4a30;

export const sheet: Sheet = {
 survey: '0492DECE',
 target: [4, 11.5, -98],
 colours: {wall: 0xc79b4e, stone: 0xb89048, shutter: 0xd9cdae, roof: 0x4b3a33, frame: wood, foot: 0xb3ac9c},
 walls: [
  {
   left: [-0.42, -95.06],
   right: [5.73, -94.91],
   wall: [5.5, 17.7],
   foot,
   bands,
   eaves,
   bays: [2.52],
   rows: [
    {y: 11.8, w: 1.9, h: 1.75, leaf: 0.85, bars: 4},
    {y: 15.65, w: 1.9, h: 1.7, leaf: 0.85, bars: 4}
   ],
   // The shop windows stop at the spring of their arches, drawn in `extra`.
   shops: [{at: 2.96, w: 3.1, from: 6.85, to: 7.9, frame: wood}],
   pipes: [0.08]
  },
  {left: [5.73, -94.91], right: [5.11, -96.2], wall: [5.5, 17.7], foot, bands, eaves},
  {
   left: [5.11, -96.2],
   right: [3.68, -108.57],
   wall: [5.5, 17.7],
   foot,
   bands,
   eaves,
   bays: [1.75, 6.06],
   rows: [
    {y: 11.8, w: 1.95, h: 2, leaf: 0.7, bars: 4},
    {y: 15.6, w: 1.95, h: 1.65, leaf: 0.7, bars: 4}
   ],
   shops: [
    {at: 1.32, w: 2.4, from: 6.7, to: 7.9, frame: wood},
    {at: 5.6, w: 2.5, from: 6.55, to: 7.9, frame: wood},
    {at: 9.95, w: 1.6, from: 6.15, to: 8.15}
   ],
   pipes: [12.35]
  }
 ],
 extra(k, wall, near) {
  const {shops = [], bays = [], rows = []} = sheet.walls[wall];
  // The height of each arched head above its spring, by wall and shop.
  for (const [i, rise] of [[0.95], [], [0.7, 0.75]][wall].entries()) arched(k, shops[i], rise);
  // The stone mullion of each cross window.
  for (const x of bays) for (const {y, h} of rows) flat(k, [x, y, 0.27], 0.16, h, sheet.colours.stone);
  buttress(k, wall);
  if (wall !== 2) return;
  // Three narrow stair windows.
  for (const [from, to] of [
   [10.65, 11.75],
   [13.6, 14.4],
   [15.9, 17.05]
  ]) {
   const y = (from + to) / 2;
   flat(k, [9, y, 0.2], 0.69, to - from + 0.14, sheet.colours.stone);
   k.add(plane, [9, y, 0.22], glass, 'glass', [0.55, to - from, 1]);
  }
  // A wrought-iron hanging sign, without lettering.
  near(d => {
   d.box([0.4, 9.08, 0.4], [0.05, 0.05, 0.8], iron);
   d.box([0.4, 8.75, 0.55], [0.04, 0.5, 0.42], iron);
  });
 }
};

const plane = new PlaneGeometry(),
 halfDisc = new CircleGeometry(0.5, 6, 0, Math.PI);
const flat = (k: Kit, p: P, w: number, h: number, colour: number) => k.add(plane, p, colour, 'solid', [w, h, 1]);

/** A stone surround and an arched head above a shop window. */
function arched(k: Kit, {at, w, from, to}: {at: number; w: number; from: number; to: number}, rise: number) {
 flat(k, [at, (from + to) / 2, 0.2], w + 0.3, to - from, sheet.colours.stone);
 k.add(halfDisc, [at, to, 0.22], sheet.colours.stone, 'solid', [w + 0.3, 2 * rise + 0.3, 1]);
 k.add(halfDisc, [at, to, 0.262], wood, 'solid', [w, 2 * rise, 1]);
 k.add(halfDisc, [at, to, 0.272], glass, 'glass', [w - 0.16, 2 * rise - 0.16, 1]);
}

// The corner buttress of pale limestone: battered up to 9.2, then flush quoins
// to the lower band. The two factors mitre its faces round the chamfer.
const pale = [0xbdb6a6, 0xaea797];
const courses = [5.5, 6.1, 6.9, 7.65, 8.4, 9.2, 10.42];
const out = (y: number) => 0.05 + 0.75 * Math.min(1, Math.max(0, (9.2 - y) / 3.1));
const mitre = [1.632, -0.168];

function quad(k: Kit, corners: P[], colour: number) {
 const g = new BufferGeometry();
 g.setAttribute(
  'position',
  new Float32BufferAttribute(
   [0, 1, 2, 0, 2, 3].flatMap(i => corners[i]),
   3
  )
 );
 g.computeVertexNormals();
 k.add(g, [0, 0, 0], colour);
}

function buttress(k: Kit, wall: number) {
 const length = Math.hypot(
  sheet.walls[wall].right[0] - sheet.walls[wall].left[0],
  sheet.walls[wall].right[1] - sheet.walls[wall].left[1]
 );
 // It starts 4.4 m along the south wall and ends 0.7 m along the east wall.
 const start = (z: number) => (wall === 0 ? 4.4 : -mitre[wall - 1] * z),
  end = (z: number) => (wall === 2 ? 0.7 : length + mitre[wall] * z);
 for (let i = 1; i < courses.length; i++) {
  const low = courses[i - 1],
   high = courses[i],
   a = out(low),
   b = out(high),
   colour = pale[i % 2];
  quad(
   k,
   [
    [start(a), low, a],
    [end(a), low, a],
    [end(b), high, b],
    [start(b), high, b]
   ],
   colour
  );
  // The two free sides, back to the wall.
  if (low >= 9.2 || wall === 1) continue;
  const side = wall === 0 ? start : end,
   face: P[] = [
    [side(0), low, 0],
    [side(a), low, a],
    [side(b), high, b],
    [side(0), high, 0]
   ];
  quad(k, wall === 0 ? face : face.reverse(), colour);
 }
}

export const place = sheetPlace(sheet);

import {BufferGeometry, CircleGeometry, Float32BufferAttribute, PlaneGeometry} from 'three';
import {glass, iron, type Kit, type P} from './shared/kit';
import {sheetPlace, type Sheet} from './shared/sheet';

// Surveyed wall ends and eaves. The openings, stonework, buttress and colours
// are estimates from photographs. See docs/places/tresor2.md.
const eaves = {y: 17.55, out: 0.35};
const foot: [number, number] = [5.5, 6.55];
const bands = [10.5, 14.45];
const wood = 0x6b4a30;
const corner = {wall: [5.5, 17.44] as [number, number], foot, bands, eaves: {y: 17.3, out: 0.35}};

export const sheet: Sheet = {
 survey: '0492DECE',
 target: [4, 11.5, -98],
 colours: {wall: 0xcfa968, stone: 0xc09c5c, shutter: 0xd9cdae, roof: 0x4b3a33, frame: wood, foot: 0xb3ac9c},
 walls: [
  {
   left: [-0.422, -95.059],
   right: [4.236, -95.15],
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
  {...corner, left: [4.236, -95.15], right: [4.297, -94.882]},
  {...corner, left: [4.297, -94.882], right: [5.729, -94.914]},
  {...corner, left: [5.729, -94.914], right: [5.543, -96.263]},
  {...corner, left: [5.543, -96.263], right: [5.109, -96.201]},
  {
   left: [5.109, -96.201],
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
    {at: 9.95, w: 1.6, from: 6.55, to: 8.15}
   ],
   pipes: [12.35]
  }
 ],
 extra(k, wall, near) {
  const {shops = [], bays = [], rows = []} = sheet.walls[wall];
  // The height of each arched head above its spring, by wall and shop.
  if (wall === 2 || wall === 3) buttress(k, wall);
  if (!shops.length) return;
  for (const [i, rise] of (wall === 0 ? [0.95] : [0.7, 0.75]).entries()) arched(k, shops[i], rise);
  // The stone mullion of each cross window.
  for (const x of bays) for (const {y, h} of rows) flat(k, [x, y, 0.27], 0.16, h, sheet.colours.stone);
  if (wall === 0) return;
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
   d.box([0.4, 8.81, 0.55], [0.04, 0.5, 0.42], iron);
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

// Pale limestone slopes back to the wall at 9.2 m.
const pale = [0xbdb6a6, 0xaea797];
const courses = [5.5, 6.55, 6.9, 7.65, 8.4, 9.2, 10.42];
// At the mitre the back edge of the overlapping wall slab projects 7.26 cm
// through the other face. Keep the upper stone clear of it.
const out = (y: number) => 0.08 + 0.32 * Math.min(1, Math.max(0, (9.2 - y) / 2.65));
const mitre = 1.12179; // Tangent of half the turn.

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
 // Follow the two short returns, leaving the east shop clear.
 const south = wall === 2,
  back = south ? -0.269 : -0.438,
  start = (z: number) => (south ? 0.20423 * z - 0.05 : -mitre * z),
  end = (z: number) => length + (south ? mitre * z : 0.00488 * z + 0.05);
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
  const side = south ? start : end,
   face: P[] = [
    [side(back), low, back],
    [side(a), low, a],
    [side(b), high, b],
    [side(back), high, back]
   ];
  quad(k, south ? face : face.reverse(), colour);
 }
}

export const place = sheetPlace(sheet);

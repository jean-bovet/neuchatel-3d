import {Kit, type Place, type XY, iron, cream} from './shared/kit';
import {front} from './shared/craft';

// Ease each bend of a kerb line over at most 0.9 m.
function eased(path: XY[]) {
 const out: XY[] = [path[0]];
 for (let i = 1; i < path.length - 1; i++) {
  const [x, z] = path[i];
  const ends = [path[i - 1], path[i + 1]].map(([a, b]): XY => {
   const reach = Math.hypot(a - x, b - z),
    t = Math.min(0.9, reach / 2) / reach;
   return [x + t * (a - x), z + t * (b - z)];
  });
  for (const t of [0, 0.25, 0.5, 0.75, 1]) {
   const u = 1 - t;
   out.push([
    +(u * u * ends[0][0] + 2 * u * t * x + t * t * ends[1][0]).toFixed(2),
    +(u * u * ends[0][1] + 2 * u * t * z + t * t * ends[1][1]).toFixed(2)
   ]);
  }
 }
 return [...out, path.at(-1)!];
}
// Footway corners of the junction with Hôpital, Terreaux and the Faubourg:
// the kerb line on the road side, then the rest of the outline. Read on
// SWISSIMAGE © swisstopo to about 0.3 m.
const corners: [XY[], string][] = [
 // North-west: Terreaux footway, round the corner into Rue de l'Hôpital.
 [
  eased([
   [170.9, -183],
   [169.6, -180.4],
   [169.5, -177.4],
   [168.3, -176.3]
  ]),
  '164 -175.2L164 -183'
 ],
 // North-east: the Terreaux kerb turns along the Faubourg front.
 [
  eased([
   [178.2, -183],
   [179.9, -181.2],
   [182.3, -177.3],
   [183.9, -177.3],
   [190.8, -177.7]
  ]),
  '190.8 -184L178.2 -184'
 ],
 // South-west: square footway head between Hôpital and Hôtel-de-Ville.
 [
  eased([
   [170.1, -167.4],
   [174.9, -167.6],
   [174.8, -164.7],
   [175.8, -162]
  ]),
  '171 -162L170 -166.2'
 ],
 // South-east: rounded tip of the footway before the parking aisle.
 [
  eased([
   [186.7, -161.8],
   [185.3, -165.5],
   [185.1, -169.3],
   [187.1, -169.3],
   [188.9, -163.5]
  ]),
  '188.5 -161.8'
 ]
];

// Use the same projected street texture as the adjoining roads. The centre
// line follows OSM ways 24515447, 44032712 and 44032714.
export function hotelJunction(c: CanvasRenderingContext2D) {
 c.save();
 c.setLineDash([]);
 c.lineJoin = 'round';
 c.lineCap = 'butt';
 const kerb = '#d3cdbb',
  road = '#626568',
  paving = '#aaa397',
  white = '#e6e1d1',
  yellow = '#edcb58';
 function line(d: string, w: number, color: string, dash: number[] = []) {
  c.setLineDash(dash);
  c.lineWidth = w;
  c.strokeStyle = color;
  c.stroke(new Path2D(d));
 }
 function area(d: string, color: string) {
  c.fillStyle = color;
  c.fill(new Path2D(d));
 }
 // Recessed forecourt, side parking bays and the flared entry near the post office.
 area(
  'M168 -179L183 -183L187 -178L190 -179L195 -165L190 -163L198 -139L207 -116L213 -96L224 -90L230 -94L234 -88L223 -80L218 -74L205 -72L196 -90L184 -105L194 -109L188 -121L181 -132L171 -164Z',
  paving
 );
 area('M171 -166L175 -166L185 -136L181 -134Z', '#c1b399');
 const main = 'M173.1 -185L178 -171.9L181.8 -161.3L192.28 -133.72L204.9 -98.64Q209 -86 211.47 -71.79';
 const branches = [
  ['M157 -167L170.23 -171.18L178 -171.9', 5.9],
  ['M177 -128L185.29 -131.08L192.28 -133.72', 5.9],
  ['M205 -99Q209 -94 219 -85L227 -78', 8.1],
  ['M213.8 -90.5L218.4 -93.4L239.8 -111.8', 3.67]
 ] as const;
 for (const w of [0.56, 0]) {
  const color = w ? kerb : road;
  line(main, 10.1 + w, color);
  for (const [d, width] of branches) line(d, width + w, color);
 }
 area('M169 -176L181 -179L185 -167L173 -166Z', road);
 area('M183 -134L189 -136L192 -130L186 -128Z', road);
 area('M203 -94L211 -97L220 -91L222 -82L214 -74L206 -74Z', road);
 line('M194 -109L201 -91L206 -74', 0.29, kerb);
 line('M185 -166L188 -158L196 -137', 2.75, '#777879');
 line('M185 -166L188 -158L196 -137', 0.14, white, [0.4, 0.57]);
 for (const n of [1.6, -1.6]) {
  c.save();
  c.translate(n, -0.36 * n);
  line('M180.8 -164L191 -137 M194 -129L204 -101', 0.16, white, [2.8, 3.7]);
  line('M205 -98L209 -82', 0.15, white);
  c.restore();
 }
 // Junction with Hôpital, Terreaux and the Faubourg, read on SWISSIMAGE
 // © swisstopo: one asphalt surface from kerb to kerb, then the four
 // footway corners with a kerb on their road side only. Its four
 // crossings are bars in crossingData.ts, too fine for this canvas.
 area(
  'M170.5 -183L178.4 -183L183 -179L190.8 -178L190.8 -170.5L188.5 -169.5L186.7 -162.5L175.7 -162.5L170 -166.3L166.9 -175.2L168.3 -176.5L169.5 -178Z',
  road
 );
 for (const [edge, rest] of corners) {
  const d = 'M' + edge.map(p => p.join(' ')).join('L');
  area(d + 'L' + rest + 'Z', paving);
  line(d, 0.5, kerb);
 }
 // Pale stone strip closing the pedestrian street, west of its crossing.
 line('M166.75 -175.6L169.85 -166.5', 0.5, kerb);
 // The two previous diagonal placeholder crossings duplicated mapped ways.
 for (const d of ['M184.11 -134.58L186.08 -128.59', 'M224.1 -74.8L230.4 -80.3']) {
  line(d, 3.16, yellow, [0.55, 0.53]);
 }
 line('M172 -163L182.4 -135.7 M185 -127L196.5 -96', 0.26, kerb);
 line('M200 -116L207.4 -95.8', 0.19, white);
 area('M206.7 -94.7L209.9 -86.3L211.8 -87Z', '#b26350');
 line('M206.7 -94.7L209.9 -86.3L211.8 -87Z', 0.21, white);
 for (const [x, z] of [
  [182, -154],
  [185, -155],
  [188, -156],
  [199, -105],
  [202, -106],
  [205, -107]
 ]) {
  c.save();
  c.translate(x, z);
  c.rotate(-0.35 + (x === 188 || x === 205 ? 0 : Math.PI));
  line('M0 1.6V-1.4 M-.44 -.43L0 -1.5L.44 -.43', 0.22, white);
  c.restore();
 }
 c.restore();
}

export const place: Place = {draw: hotelrue};
function hotelrue(k: Kit) {
 // Kerbstones along the four painted corner lines: the street canvas is
 // too coarse for a clean edge. The 9 cm face is an estimate.
 for (const [edge] of corners)
  for (let i = 1; i < edge.length; i++) {
   const a = edge[i - 1],
    b = edge[i];
   const y = k.height((a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
   front(k, a, b, L => k.box([L / 2, y + 0.01, 0], [L + 0.04, 0.2, 0.3], 0xcfc9b8));
  }
 for (const [x, z] of [
  [171.6, -164.8],
  [181.5, -135.1],
  [187, -126],
  [196.5, -99],
  [201, -92],
  [205.5, -114],
  [193.8, -148]
 ]) {
  const h = k.height(x, z);
  k.lamp(x, h + 0.06, z, 5.68);
 }
 for (const [x, z] of [
  [185.8, -126.8],
  [186.45, -125.1],
  [187.1, -123.4],
  [187.75, -121.7],
  [188.4, -120],
  [189.05, -118.3]
 ]) {
  const y = k.height(x, z);
  k.post([x, y + 0.41, z], 0.087, 0.062, 0.84, iron);
  k.post([x, y + 0.72, z], 0.071, 0.071, 0.085, cream);
 }
}

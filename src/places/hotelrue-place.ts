import {Kit, type Place, iron, cream} from './shared/kit';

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
  ['M213.8 -90.5L218.4 -93.4L239.8 -111.8', 3.67],
  ['M181 -168L186 -169L192 -171', 5.1]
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
 // The two previous diagonal placeholder crossings duplicated mapped ways.
 for (const d of [
  'M168.8 -178.48L181.15 -181.34',
  'M172.94 -166.22L185.99 -166.28',
  'M168.64 -175.9L171.7 -166.81',
  'M186.7 -168.09L183.2 -177.39',
  'M184.11 -134.58L186.08 -128.59',
  'M224.1 -74.8L230.4 -80.3'
 ]) {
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

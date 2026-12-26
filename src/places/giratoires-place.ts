import {roadCanvas} from '../app/phone';
import * as T from 'three';
import {roadSheet} from './shared/ground';
import {Kit, type Place} from './shared/kit';
import {mazelCrossings} from '../roads/eastRoads';
import {releaseImageAfterUpload} from '../rendering/releaseCopies';

// Keep green (a brightness reference) and coverage at marking resolution.
// The colour differences vary less quickly. Average them over 2×2 pixels
// in linear light so filtering never mixes unrelated material IDs.
function compactSheet(k: Kit, canvas: HTMLCanvasElement, c: CanvasRenderingContext2D) {
 const {width: w, height: h} = canvas;
 const detail = new Uint8Array(w * h * 2),
  tint = new Uint8ClampedArray((w * h) / 2);
 const linear = Array.from(
  {length: 256},
  (_, i) => 255 * T.ColorManagement.toWorkingColorSpace(new T.Color(i / 255, 0, 0), T.SRGBColorSpace).r
 );
 for (let y = 0; y < h; y += 96) {
  const rows = Math.min(96, h - y);
  const rgba = c.getImageData(0, y, w, rows).data;
  for (let j = 0; j < rows; j += 2)
   for (let x = 0; x < w; x += 2) {
    let red = 0,
     blue = 0;
    for (let n = 0; n < 4; n++) {
     const p = (j + (n >> 1)) * w + x + (n & 1),
      i = 4 * p,
      d = 2 * (y * w + p);
     const g = linear[rgba[i + 1]];
     detail[d] = Math.round(g);
     detail[d + 1] = rgba[i + 3];
     red += linear[rgba[i]] - g;
     blue += linear[rgba[i + 2]] - g;
    }
    const t = ((y + j) * w) / 2 + x;
    tint[t] = 128 + Math.round(red / 4);
    tint[t + 1] = 128 + Math.round(blue / 4);
   }
 }
 canvas.width = 0;
 function plane(data: Uint8Array, scale: number) {
  const m = new T.DataTexture(data, w / scale, h / scale, T.RGFormat);
  m.flipY = true;
  m.generateMipmaps = true;
  m.anisotropy = 8;
  m.magFilter = T.LinearFilter;
  m.minFilter = T.LinearMipmapLinearFilter;
  m.needsUpdate = true;
  return m;
 }
 const map = plane(detail, 1);
 // The first 120 reference units are empty. Clamp to a transparent row
 // there while preserving the original terrain mesh and world coordinates.
 map.repeat.y = 600 / 480;
 const mesh = roadSheet(k, map, 1295, -655, 150, 150);
 mesh.name = 'Pierre-à-Mazel';
 const mat = Object.assign(mesh.material, {roadTint: releaseImageAfterUpload(plane(new Uint8Array(tint.buffer), 2))});
 const finish = mat.onBeforeCompile.bind(mat);
 mat.customProgramCacheKey = () => 'road-tint';
 mat.onBeforeCompile = (s, r) => {
  finish(s, r);
  s.uniforms.roadTint = {value: mat.roadTint};
  s.fragmentShader =
   'uniform sampler2D roadTint;\n' +
   s.fragmentShader.replace(
    '#include <map_fragment>',
    `
   vec2 detail=texture2D(map,vMapUv).rg;
   vec2 delta=texture2D(roadTint,vMapUv).rg-vec2(128./255.);
   // Yellow crosses neutral asphalt. Use the full-resolution paint
   // coverage at this boundary to avoid spreading gold into the gaps.
   float bar=clamp((detail.r-.1274)/.457,0.,1.);
   vec2 paint=mix(vec2(-.0053,.0138),vec2(.191,-.47),bar);
   // Limit reconstruction to the five crossings. The paved forecourt
   // and warm kerbs elsewhere also have a positive red offset.
   vec2 p=(roadXZ-vec2(1220.,-730.))*4.;
   if(delta.x>-.003 && (${mazelCrossings
    .map(([x, y, a, w]) => {
     const u = Math.cos(a).toFixed(5),
      v = Math.sin(a).toFixed(5);
     return `all(lessThan(abs(mat2(${u},${-Number(v)},${v},${u})*(p-vec2(${x}.,${y}.))),vec2(9.,${(w / 2 + 1).toFixed(1)})))`;
    })
    .join('||')}))
    delta=mix(delta,paint,smoothstep(-.003,.012,delta.x));
   diffuseColor*=vec4(max(vec3(0.),vec3(detail.r)+vec3(delta.x,0.,delta.y)),detail.g);
  `
   );
 };
 return mesh;
}

// Trace in the 600-unit SWISSIMAGE reference frame, four units per metre.
// Paint the connected junction once so shared areas have no coplanar seams.
export const place: Place = {draw: giratoires, sheet: junction, live: true};
function junction(k: Kit) {
 const {canvas, ctx: c} = roadCanvas(2400, 1920, 4, 0, -480);
 const white = '#eee9d7',
  asphalt = '#626469',
  kerb = '#c4c0b7';
 function fill(path: string, color: string) {
  c.fillStyle = color;
  c.fill(new Path2D(path));
 }
 function line(path: string, w: number, color: string, dash: number[] = []) {
  c.strokeStyle = color;
  c.lineWidth = w;
  c.setLineDash(dash);
  c.stroke(new Path2D(path));
 }
 function disc(x: number, y: number, r: number, color: string) {
  c.fillStyle = color;
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fill();
 }
 fill('M84 367L152 216L397 204L455 195L523 249L471 342L539 499L430 546L264 600L180 434L108 337Z', '#999790');
 for (let j = 0; j < 18; j++) line('M' + (170 + j * 15) + ' 379l100 233', 0.53, '#918f89');
 for (let j = 0; j < 13; j++) line('M184 ' + (434 + j * 17) + 'l300 -126', 0.53, '#918f89');
 fill('M132 310L176 240L245 232L400 216L352 275L203 330Z', '#53653b');
 fill('M184 260L207 234L374 219L394 230L266 276Z', '#d0c8ad');
 const routes = [
  ['M-10 454L110 404Q128 386 136 368Q154 337 183 351L369 302Q388 299 405 280L610 151', 36],
  ['M-10 471L155 417Q181 417 208 388Q226 366 244 361L382 322', 30],
  ['M-8 223L108 325Q143 352 158 371', 32],
  ['M66 282Q153 351 222 335L360 296L400 270', 23],
  ['M444 315Q461 358 487 407L531 510', 30],
  ['M404 324Q420 360 430 379L458 450', 31]
 ] as const;
 for (const margin of [9, 1, 0]) {
  const color = margin === 9 ? '#b4afa6' : margin ? kerb : asphalt;
  for (const [d, w] of routes) line(d, w + margin * 2, color);
  disc(170, 375, 39 + margin, color);
  disc(416, 295, 56 + margin, color);
 }
 // Splitter island between the two eastbound lanes.
 fill('M207 353L335 318L359 317L230 353L193 363Z', kerb);
 fill('M80 397L108 383L103 402L90 408Z', '#aba697');
 fill('M417 396L488 369L534 501L466 531Z', '#aaa8a2');
 line('M455 407L490 502', 25, '#646967');
 line('M448 409L483 504 M462 403L497 498', 1.1, white);
 line('M206 351L351 311 M224 370L361 333 M464 248L604 155 M28 431L141 391 M12 239L109 324', 0.68, white, [9, 7]);
 line('M186 360L227 351L198 370Z M345 333L359 327L358 333Z M501 207L514 201L504 212Z', 1, white);
 for (const [x, y, r] of [
  [170, 375, 15],
  [416, 295, 22]
 ]) {
  disc(x, y, r + 1, white);
  disc(x, y, r, kerb);
  disc(x, y, r - 3, '#6c7740');
  c.setLineDash([7, 7]);
  c.lineWidth = 0.74;
  c.strokeStyle = white;
  c.beginPath();
  c.arc(x, y, r + 16, 0, Math.PI * 2);
  c.stroke();
 }
 for (const [x, y, a, w] of mazelCrossings) {
  c.save();
  c.translate(x, y);
  c.rotate(a);
  c.fillStyle = '#e4c95f';
  for (let i = 0; i < 7; i++) c.fillRect(-8, -w / 2 + (i * w) / 7, 16, w / 14);
  c.restore();
 }
 for (const [x, y, a] of [
  [360, 314, 1.12],
  [447, 340, -0.38],
  [466, 258, 1.15],
  [119, 354, 1.06]
 ]) {
  c.save();
  c.translate(x, y);
  c.rotate(a);
  line('M-13 0H13', 2.2, white, [2, 2]);
  c.restore();
 }
 return compactSheet(k, canvas, c);
}

function giratoires(k: Kit) {
 for (const [x, z, r] of [
  [1262.5, -636.25, 3.78],
  [1324, -656.25, 5.52]
 ]) {
  const h = k.height(x, z);
  k.post([x, h + 0.29, z], r, r, 0.38, 0xb3afa5, 48);
  k.post([x, h + 0.48, z], r - 0.72, r - 0.78, 0.17, 0x677240, 48, 'leaves');
  for (let j = 0; j < 37; j++) {
   const t = j * 2.39996,
    d = (r - 1.34) * Math.sqrt(j / 37);
   k.add(
    new T.IcosahedronGeometry(0.7, 1).scale(1, 0.56, 1),
    [x + d * Math.cos(t), h + 0.65, z + d * Math.sin(t)],
    j % 3 ? 0x606f34 : 0x884735,
    'leaves'
   );
  }
 }
 for (const [x, z] of [
  [1262, -651],
  [1283, -651],
  [1302, -656],
  [1338, -649],
  [1326, -640],
  [1252, -626]
 ])
  k.lamp(x, k.height(x, z) + 0.32, z, 6.4);
 for (const [x, z] of [
  [1273.5, -668.5],
  [1278, -669],
  [1280, -666.5],
  [1288, -668],
  [1294, -669],
  [1297, -673],
  [1311, -673.5]
 ]) {
  const h = k.height(x, z);
  k.post([x, h + 0.52, z], 1.06, 1.12, 0.53, 0xc9c5b5, 16);
  k.post([x, h + 0.8, z], 0.92, 0.92, 0.09, 0x62553b, 16);
  k.add(new T.IcosahedronGeometry(0.96, 1), [x, h + 1.33, z], 0x758341, 'leaves');
 }
 for (let i = 0; i < 4; i++) {
  const x = 1297 + i * 5.12,
   z = -611 - i * 1.67,
   h = k.height(x, z);
  k.at([x, h + 0.34, z], 0.32, () => {
   k.box([0, 0.65, 0], [3.85, 1.3, 2.42], 0x8c5948);
   k.box([0, 1.36, 0], [4, 0.14, 2.52], 0xad7357);
   for (let j = -7; j <= 7; j++) k.box([j * 0.24, 0.65, 1.23], [0.07, 1.19, 0.09], 0x694736);
  });
 }
}

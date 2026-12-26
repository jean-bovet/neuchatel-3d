import * as T from 'three';
import {type Kit, type Place, glass, cream} from './shared/kit';

// Place Pury 4. Axes fitted to the swissBUILDINGS3D wall endpoints.
// The entrance projects 2.45 m beyond the wings. Local +z faces the square.
const sand = 0xd0ac72,
 light = 0xe0bf87,
 shade = 0xae8858,
 iron = 0x43494c,
 slate = 0x42454c;
const signs = [-1, 1];

function railing(k: Kit, x: number, y: number, z: number, w: number) {
 for (const h of [0.08, 0.73, 0.83]) k.box([x, y + h, z], [w, 0.042, 0.047], iron);
 const n = Math.round(w / 0.24);
 for (let i = 0; i <= n; i++) k.box([x - w / 2 + (w * i) / n, y + 0.42, z], [0.027, 0.8, 0.03], iron);
 k.fine(d => {
  const loop = new T.RingGeometry(0.117, 0.15, 10).scale(0.72, 1.72, 1);
  for (let i = 0; i < n; i++) d.add(loop, [x - w / 2 + (w * (i + 0.5)) / n, y + 0.41, z], iron);
 });
}

function windowBay(k: Kit, x: number, z: number, balcony: boolean, blind: number) {
 for (const y of [12.32, 16.15]) {
  const upper = y > 16,
   h = upper ? 2.92 : 3.02;
  k.box([x, y + h / 2, z + 0.055], [1.72, h, 0.09], 0x493d2c);
  k.box([x, y + h / 2, z + 0.113], [1.52, h - 0.12, 0.045], glass, upper ? 'glass' : 'pane');
  k.box([x, y + h / 2, z + 0.155], [0.055, h, 0.045], cream);
  k.box([x, y + h - 0.52, z + 0.155], [1.54, 0.053, 0.048], cream);
  for (const side of signs) k.box([x + side * 0.887, y + h / 2, z + 0.115], [0.17, h + 0.11, 0.24], sand);
  k.box([x, y + h + 0.075, z + 0.145], [2.03, 0.18, 0.31], light);
  k.box([x, y - 0.066, z + 0.175], [2.12, 0.15, 0.39], light);
  const drop = upper ? blind : blind * 0.58;
  if (drop > 0.1) {
   k.box([x, y + h - drop / 2, z + 0.184], [1.59, drop, 0.063], 0x928774);
   k.fine(d => {
    for (let dy = 0.055; dy < drop; dy += 0.086) d.box([x, y + h - dy, z + 0.222], [1.59, 0.024, 0.026], 0x645c50);
   });
  }
  if (upper && balcony) {
   k.box([x, y - 0.14, z + 0.43], [2.95, 0.21, 1.09], sand);
   railing(k, x, y, z + 0.91, 2.81);
   for (const s of signs) {
    k.box([x + s * 1.4, y + 0.83, z + 0.48], [0.045, 0.045, 0.89], iron);
    k.box([x + s * 1.08, y - 0.33, z + 0.35], [0.28, 0.28, 0.68], light);
    k.box([x + s * 1.08, y - 0.59, z + 0.19], [0.21, 0.28, 0.39], shade);
   }
  }
 }
}

function cornice(k: Kit, x: number, z: number, w: number, y: number) {
 for (const [dy, height, depth, tone] of [
  [-0.52, 0.16, 0.26, shade],
  [-0.12, 0.21, 0.63, sand],
  [0.05, 0.12, 0.84, light],
  [0.145, 0.072, 0.89, slate]
 ])
  k.box([x, y + dy, z + depth / 2 - 0.045], [w, height, depth], tone);
 const count = Math.round(w / 0.62);
 for (let i = 0; i < count; i++)
  k.box([x - w / 2 + ((i + 0.5) * w) / count, y - 0.33, z + 0.23], [0.21, 0.29, 0.52], light);
}

function dormer(k: Kit, x: number, z: number) {
 k.box([x, 21.59, z - 0.54], [1.52, 1.83, 1.54], sand);
 k.box([x, 21.49, z + 0.244], [1.04, 1.54, 0.05], slate);
 k.box([x, 21.49, z + 0.29], [0.055, 1.54, 0.05], cream);
 k.box([x, 22.43, z + 0.19], [1.88, 0.19, 0.47], light);
 for (const s of signs) k.box([x + s * 0.678, 21.51, z + 0.24], [0.19, 1.8, 0.21], light);
 const hood = new T.TorusGeometry(1.63, 0.109, 5, 12, 1.18).rotateZ(0.98);
 k.add(hood, [x, 21.09, z + 0.248], sand);
}

// Draw the scrolls as open iron tracery over the recessed glazing. One
// transparent sheet serves the three gates, including the open central bay.
function grille() {
 const canvas = document.createElement('canvas');
 canvas.width = 2048;
 canvas.height = 1024;
 const c = canvas.getContext('2d')!;
 c.translate(1024, 975);
 c.scale(146, -146);
 function line(x: number, y: number, a: number, b: number) {
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(a, b);
  c.stroke();
 }
 function curl(x: number, y: number, r: number, flip: number) {
  c.beginPath();
  for (let i = 0; i <= 44; i++) {
   const t = i / 44,
    a = t * 8.5,
    R = r * (1 - 0.88 * t);
   c.lineTo(x + flip * Math.cos(a) * R, y + Math.sin(a) * R);
  }
  c.stroke();
 }
 for (const offset of [-4.58, 0, 4.58]) {
  c.save();
  c.translate(offset, 0);
  c.beginPath();
  c.moveTo(-1.57, 0);
  c.lineTo(1.57, 0);
  c.arc(0, 4.08, 1.57, 0, Math.PI);
  c.closePath();
  if (!offset) c.rect(-1.57, 0, 3.14, 4.03);
  c.clip('evenodd');
  c.strokeStyle = '#767f83';
  c.lineWidth = 0.026;
  if (offset) {
   for (let i = -8; i <= 8; i++) line(i * 0.18, 0, i * 0.18, 3.7);
   for (const s of signs) {
    c.beginPath();
    c.arc(0.77 * s, 0.67, 0.49, 0, Math.PI * 2);
    c.stroke();
    for (let j = 0; j < 10; j++) {
     const a = (j * Math.PI) / 5;
     c.beginPath();
     c.ellipse(0.77 * s + 0.27 * Math.cos(a), 0.67 + 0.27 * Math.sin(a), 0.19, 0.078, a, 0, Math.PI * 2);
     c.stroke();
    }
   }
   for (const y of [0.12, 1.23, 1.33, 3.17, 3.28]) line(-1.6, y, 1.6, y);
  }
  for (const s of signs) {
   for (let i = 0; i < 4; i++) {
    const x = (i + 0.5) * 0.36 * s;
    for (const y of [1.47, 3.58]) curl(x, y, 0.175, s);
    curl(x, 4.1, 0.205, -s);
   }
   for (const [x, y, r] of [
    [0.41, 4.65, 0.43],
    [1.12, 4.58, 0.32],
    [0.69, 5.02, 0.26],
    [0.21, 5.23, 0.16]
   ])
    curl(x * s, y, r, s);
   line(0.028 * s, offset ? 0 : 4, 0.028 * s, 5.53);
   c.beginPath();
   c.moveTo(0, 4.65);
   c.bezierCurveTo(0.72 * s, 4.42, 1.06 * s, 4.18, 1.58 * s, 3.66);
   c.stroke();
   c.beginPath();
   c.moveTo(0, 5.58);
   c.bezierCurveTo(0.12 * s, 4.98, 0.63 * s, 4.92, 1.49 * s, 4.43);
   c.stroke();
  }
  c.strokeStyle = '#ba9558';
  c.lineWidth = 0.05;
  c.beginPath();
  c.ellipse(0, 5.11, 0.165, 0.24, 0, 0, Math.PI * 2);
  c.stroke();
  c.restore();
 }
 return panel(canvas, 2048 / 146, 1024 / 146);
}

function panel(canvas: HTMLCanvasElement, w: number, h: number) {
 const map = new T.CanvasTexture(canvas);
 map.colorSpace = T.SRGBColorSpace;
 map.anisotropy = 4;
 return new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({map, alphaTest: 0.33, roughness: 0.68}));
}

function lettering(text: string, w: number, mark = false) {
 const canvas = document.createElement('canvas');
 canvas.width = 1536;
 canvas.height = 128;
 const ctx = canvas.getContext('2d')!;
 ctx.font = 'bold 110px Helvetica';
 ctx.textAlign = 'center';
 const left = mark ? 156 : 0;
 if (mark) {
  ctx.fillStyle = '#fffdf4';
  ctx.fillRect(6, 4, 136, 120);
  for (const [x, color] of [
   [18, '#609e88'],
   [69, '#bd3946']
  ] as const) {
   ctx.fillStyle = color;
   ctx.beginPath();
   ctx.moveTo(x, 64);
   ctx.lineTo(x + 34, 16);
   ctx.lineTo(x + 63, 16);
   ctx.lineTo(x + 29, 64);
   ctx.lineTo(x + 63, 112);
   ctx.lineTo(x + 34, 112);
   ctx.fill();
  }
 }
 ctx.fillStyle = '#fffdf4';
 ctx.fillText(text, 768 + left / 2, 105, 1526 - left);
 return panel(canvas, w, 0.72);
}

function entrance(k: Kit) {
 const z = 19.62;
 for (let j = 0; j < 12; j++) k.box([0, 5.79 + j * 0.525, z], [14.97, 0.498, 0.153], j % 3 === 0 ? 0xc9a66e : sand);
 for (const x of [-4.58, 0, 4.58]) {
  k.arch(x, 6.24, z + 0.105, 3.16, 5.66, false, 0x1c262b);
  for (const side of signs) {
   k.box([x + side * 1.67, 8.28, z + 0.19], [0.175, 4.11, 0.27], light);
   for (let j = 0; j < 8; j++) k.box([x + side * 1.96, 6.52 + j * 0.509, z + 0.114], [0.47, 0.473, 0.18], sand);
  }
  const arc = new T.TorusGeometry(1.7, 0.109, 7, 32, Math.PI);
  k.add(arc, [x, 10.32, z + 0.18], light);
  k.box([x, 12, z + 0.235], [0.365, 0.42, 0.31], light);
  for (let j = -6; j <= 6; j++) {
   const a = (j * Math.PI) / 14;
   k.add(
    new T.BoxGeometry(0.025, 0.26, 0.038).rotateZ(-a),
    [x + 1.72 * Math.sin(a), 10.32 + 1.72 * Math.cos(a), z + 0.29],
    shade
   );
  }
 }
 k.box([0, 8.12, z + 0.152], [2.84, 3.76, 0.042], glass);
 for (const x of [-1.38, -0.7, 0, 0.7, 1.38]) k.box([x, 8.12, z + 0.199], [0.051, 3.76, 0.06], iron);
 for (const y of [6.31, 9.58, 10.02]) k.box([0, y, z + 0.204], [2.88, 0.058, 0.066], iron);
 k.fine(d => d.attach(grille(), [0, 6.24 + (975 - 512) / 146, z + 0.25], 0));
 k.box([0, 12.19, z + 0.24], [15.37, 0.22, 0.67], light);
 k.box([0, 12.38, z + 0.63], [6.76, 0.59, 0.115], iron);
 k.attach(lettering('Banque Cantonale', 7.55, true), [0, 12.39, z + 0.704], 0);
 for (let i = 0; i < 6; i++) k.box([0, 6.166 - i * 0.14, z + 0.23 + i * 0.317], [14.65, 0.15, 0.71], 0xc0b49f);
 for (const s of signs) {
  const x = s * 2.14;
  k.box([x, 7.21, z + 0.227], [0.92, 1.95, 0.21], 0xcac2ae);
  k.box([x, 7.39, z + 0.345], [0.46, 0.67, 0.05], iron);
  k.box([x, 8.26, z + 0.281], [0.94, 0.17, 0.34], cream);
  k.box([x, 8.56, z + 0.27], [0.81, 0.32, 0.072], cream);
  for (const u of [-4.58, 0, 4.58]) {
   k.add(new T.TorusGeometry(0.2, 0.046, 5, 12), [u + s * 1.54, 11.76, z + 0.219], light);
   k.add(new T.SphereGeometry(0.117, 8, 5), [u + s * 1.54, 11.76, z + 0.22], sand);
  }
  k.bar([x, 7.08, z + 0.35], [x, 6.49, z + 2.04], 0.032, iron);
  for (const [h, d] of [
   [6.24, 0.35],
   [5.65, 2.04]
  ])
   k.post([x, h + 0.42, z + d], 0.03, 0.03, 0.84, iron);
  k.box([s * 6.88, 5.84, z + 1], [1.25, 0.96, 2.24], 0xbab19e);
  k.post([s * 6.88, 6.62, z + 1.44], 0.33, 0.59, 0.62, 0x978e7b, 14);
  k.post([s * 6.88, 7.11, z + 1.44], 0.048, 0.044, 0.56, 0x554438);
  k.add(new T.IcosahedronGeometry(0.49, 1), [s * 6.88, 7.53, z + 1.44], 0x43522b);
  for (let i = 0; i < 14; i++) {
   const a = (i * Math.PI) / 7;
   k.add(
    new T.IcosahedronGeometry(0.094),
    [s * 6.88 + 0.44 * Math.cos(a), 6.98 + 0.056 * Math.sin(4 * a), z + 1.44 + 0.44 * Math.sin(a)],
    i % 3 ? 0xb62630 : 0x556a32
   );
  }
  k.add(new T.IcosahedronGeometry(1, 2).scale(0.44, 1.89, 0.44), [s * 11.32, 7.96, z - 0.48], 0x344d25);
  k.box([s * 11.32, 5.45, z - 0.62], [7.61, 0.73, 2.99], 0x888857);
  railing(k, s * 11.32, 5.81, z + 0.83, 7.59);
 }
}

function wings(k: Kit, z: number) {
 for (const s of signs) {
  const mid = s * 11.32;
  k.box([mid, 15.99, z], [7.82, 8.48, 0.18], 0xeee8d8);
  k.box([mid, 8.39, z], [7.82, 7.1, 0.21], sand);
  for (let j = 0; j < 12; j++)
   k.box([mid, 6.13 + j * 0.495, z + 0.097], [7.8, 0.464, 0.083], j % 3 ? 0xd0ac72 : 0xcba772);
  for (const x of [s * 9.48, s * 13.06]) {
   windowBay(k, x, z + 0.095, false, s > 0 ? 0.6 : 1.22);
   k.box([x, 9.1, z + 0.167], [1.8, 4.17, 0.052], glass);
   k.box([x, 11.3, z + 0.194], [2.12, 0.19, 0.31], light);
   for (let i = -4; i <= 4; i++) k.box([x + i * 0.19, 9.1, z + 0.23], [0.038, 4.19, 0.045], iron);
   for (const y of [7.46, 10.62]) k.box([x, y, z + 0.25], [1.81, 0.055, 0.042], iron);
   dormer(k, x, z - 0.18);
  }
  for (const x of [s * 7.86, s * 14.83]) k.box([x, 16.13, z + 0.126], [0.7, 8.23, 0.23], sand);
  k.box([mid, 11.93, z + 0.17], [7.86, 0.215, 0.34], light);
  k.box([mid, 6.08, z + 0.18], [7.84, 1.38, 0.37], 0xbab4a9);
  cornice(k, mid, z, 7.92, 20.36);
 }
}

function side(k: Kit, lake: boolean) {
 const z = lake ? 15.57 : 15.6;
 k.box([0, 15.94, z], [33.98, 8.36, 0.19], 0xf4ece0);
 k.box([0, 8.4, z], [34, 7.17, 0.23], sand);
 for (const x of [-14.32, -10.69, -7.06, -3.53, 0, 3.53, 7.06, 10.69, 14.32]) {
  windowBay(k, x, z + 0.113, Math.abs(x) < 8 || Math.abs(x) > 12, Math.abs(Math.sin(x * 3)) * 1.65);
  k.arch(x, 6.37, z + 0.17, 1.87, 4.73);
  for (let i = -4; i <= 4; i++) k.box([x + i * 0.19, 8.58, z + 0.23], [0.04, 3.88, 0.045], iron);
  if (Math.abs(x) < 8 || Math.abs(x) > 12) dormer(k, x, z - 0.27);
 }
 k.box([0, 11.93, z + 0.17], [34, 0.22, 0.46], light);
 for (const x of [-16.5, -9, 9, 16.5]) k.box([x, 16.03, z + 0.136], [0.76, 8.12, 0.24], sand);
 cornice(k, 0, z, 34.12, 20.33);
 if (!lake) return;
 k.box([0, 21.98, z - 0.18], [18.98, 3.31, 0.41], sand);
 k.box([0, 23.68, z - 0.09], [19.2, 0.25, 0.6], light);
 railing(k, 0, 20.51, z + 0.62, 18.98);
 for (const x of [-7.06, -3.53, 0, 3.53, 7.06]) {
  k.box([x, 21.89, z + 0.09], [1.39, 1.78, 0.14], glass);
  k.box([x, 21.89, z + 0.19], [0.067, 1.78, 0.08], cream);
  k.box([x, 22.84, z + 0.13], [1.78, 0.19, 0.31], light);
 }
 k.box([0, 5.17, z + 4.03], [19.2, 1.48, 8.16], 0xb8b19d);
 for (const s of signs) {
  k.box([s * 8.8, 5.93, z + 5.82], [14, 0.11, 4.44], 0x778246);
  k.box([s * 8.8, 5.55, z + 8.12], [14, 1.45, 0.32], 0xafa899);
  railing(k, s * 8.8, 6.27, z + 8.12, 14);
  const bush = new T.IcosahedronGeometry(0.52, 1),
   rose = new T.IcosahedronGeometry(0.13);
  k.fine(d => {
   for (let i = 0; i < 27; i++) {
    const x = s * (2.23 + i * 0.495),
     y = 6.76 + 0.26 * Math.sin(i * 1.03);
    d.add(bush, [x, y, z + 7.63], i % 2 ? 0x455e32 : 0x384e28, 'solid', [0.92, 1.62, 0.87]);
    for (let j = 0; j < 8; j++)
     d.add(
      rose,
      [x + 0.27 * Math.sin(j * 4 + i), y + 0.4 + 0.37 * Math.cos(j * 7 + i), z + 8.04 + 0.12 * Math.cos(j)],
      j % 5 ? 0xfff8e9 : 0xdbd8bc
     );
   }
  });
 }
 k.box([0, 11.86, z + 1.57], [18.63, 0.32, 3.26], light);
 railing(k, 0, 12.04, z + 3.08, 18.48);
 k.box([0, 11.78, z + 3.26], [15, 0.71, 0.14], iron);
 k.attach(lettering('Banque Cantonale Neuchâteloise', 14.57), [0, 11.78, z + 3.35], 0);
 for (const x of [-8.82, -5.29, -1.765, 1.765, 5.29, 8.82]) {
  k.post([x, 8.57, z + 2.72], 0.239, 0.194, 6.11, sand, 12);
  for (const y of [6.21, 11.45]) k.box([x, y, z + 2.72], [0.69, 0.36, 0.69], light);
 }
}

export const place: Place = {draw: bank, limestone: true, live: true};
function bank(k: Kit) {
 k.at([-0.94, 0, 57.42], Math.atan2(0.9103, 0.414), () => {
  entrance(k);
  wings(k, 17.19);
  const z = 19.61;
  k.box([0, 16.39, z], [14.94, 8.29, 0.118], sand);
  for (const x of [-4.58, 0, 4.58]) {
   windowBay(k, x, z + 0.062, true, x === 0 ? 0.65 : x < 0 ? 1.22 : 2.09);
   k.box([x, 22.03, z + 0.086], [1.64, 1.26, 0.098], glass);
   k.box([x, 22.72, z + 0.132], [1.94, 0.146, 0.28], light);
   k.box([x, 22.02, z + 0.171], [0.071, 1.26, 0.07], cream);
  }
  for (const x of [-6.86, -2.29, 2.29, 6.86]) {
   k.box([x, 16.25, z + 0.136], [0.73, 7.82, 0.26], sand);
   for (let j = -2; j <= 2; j++) k.box([x + j * 0.123, 16.24, z + 0.269], [0.04, 7.43, 0.042], shade);
   for (const y of [12.69, 19.83]) k.box([x, y, z + 0.162], [0.95, 0.232, 0.416], light);
   for (const s of signs) k.add(new T.TorusGeometry(0.142, 0.048, 5, 12), [x + s * 0.3, 19.74, z + 0.38], sand);
  }
  cornice(k, 0, z, 15.44, 20.66);
  railing(k, 0, 20.86, z + 0.713, 15.18);
  k.box([0, 22.04, z], [14.89, 2.4, 0.123], sand);
  for (const y of [21.16, 22.93, 23.18]) k.box([0, y, z + 0.153], [15.02, 0.174, 0.358], light);
  for (const x of [-7.1, -2.29, 2.29, 7.1]) {
   k.box([x, 22.08, z + 0.154], [0.534, 2.37, 0.28], sand);
   k.box([x, 23.24, z + 0.206], [0.82, 0.243, 0.52], light);
   if (Math.abs(x) > 6) {
    k.post([x, 23.57, z + 0.19], 0.215, 0.134, 0.49, shade);
    k.add(new T.SphereGeometry(0.217, 10, 6), [x, 23.9, z + 0.19], sand);
   }
  }
  k.at([0, 0, 0.65], -Math.PI / 2, () => side(k, true));
  k.at([0, 0, 0.65], Math.PI / 2, () => side(k, false));
  k.at([0, 0, 0], Math.PI, () => {
   wings(k, 16.02);
   for (const x of [-5.8, -2.9, 0, 2.9, 5.8]) {
    windowBay(k, x, 16.68, false, 0.62);
    k.arch(x, 8.1, 16.75, 1.63, 3.15);
    dormer(k, x, 16.77);
   }
   cornice(k, 0, 16.72, 15.56, 20.36);
   railing(k, 0, 8.09, 19.77, 13.86);
  });
 });
}

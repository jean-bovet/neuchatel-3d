import * as T from 'three';
import {type Kit, type P, type Place, iron, cream, glass, stone, oak} from './shared/kit';
import {sash} from './shared/craft';

// Local x climbs from the junction with Grand Rue. Local z is camera-right.
// Survey wall ends projected onto that frame, followed by the measured eave.
const left = [
 [0.69, -4.59, 8.48, -3.23, 20.62],
 [8.48, -3.23, 16.63, -3.43, 21.12],
 [16.63, -3.43, 22.66, -3.3, 24.24],
 [22.66, -3.3, 25.77, -3.03, 24.15],
 [25.77, -3.03, 30.06, -2.88, 23.11],
 [30.06, -2.88, 34.15, -2.77, 24.7],
 [34.15, -2.77, 39.32, -2.63, 22.18],
 [39.35, -2.63, 43.44, -2.6, 24.86],
 [43.44, -2.61, 50.71, -2.77, 28.69],
 [50.71, -2.77, 58.89, -3.04, 28.69],
 [58.89, -3.04, 64.54, -3.35, 30.97],
 [64.54, -3.35, 69.56, -4.12, 31.83],
 [69.9, -4.17, 75.58, -4.82, 32.08]
];
const right = [
 [0.36, 2.26, 7.56, 2.4, 19.7],
 [7.56, 2.4, 15.96, 2.52, 20.78],
 [15.96, 2.52, 22.3, 2.72, 20.55],
 [22.3, 2.72, 28.55, 3, 22.08],
 [28.55, 3, 37.13, 3.38, 24.4],
 [38.01, 3.3, 43.67, 3.3, 23.72],
 [43.67, 3.3, 53.73, 2.98, 25.89],
 [60.76, 3.03, 75.54, 3.2, 30.96]
];
const start: P = [13.9, 0, -218.9],
 yaw = Math.atan2(0.72, 0.694);
const c = Math.cos(yaw),
 s = Math.sin(yaw);
const xz = (u: number, v: number) => [start[0] + c * u + s * v, start[2] - s * u + c * v] as const;
const plaster = [0xded8c9, 0xdbc195, 0xbd785f, 0xf2deba, 0xcabca8, 0xd6a279, 0xe7ceb2];
const shades = [0x6d7875, 0x52606c, 0x93604c, 0x74665c, 0x667463];
const stonework = [0x8a8174, 0xbfa57d, 0xa49280, 0xbaac92];

function climb(k: Kit) {
 const p = k.pavement;
 const grade = (u: number) => k.height(...xz(u, 0));
 // Keep both stair edges above the interpolated terrain on the crossfall.
 const knots = Array.from({length: 21}, (_, i) => {
  const u = i * 4;
  return Math.max(grade(u), k.height(...xz(u, -2)), k.height(...xz(u, 2))) + 0.35;
 });
 function level(u: number) {
  const j = Math.floor(u / 4);
  return T.MathUtils.lerp(knots[j], knots[j + 1], u / 4 - j);
 }
 const axis = (u: number) => -0.47 + 0.006 * u;
 p.at(start, yaw, () => {
  for (let i = 0; i < 152; i++) {
   const a = i * 0.5,
    b = a + 0.5,
    x = a + 0.25,
    y = level(x),
    z = axis(x);
   const angle = Math.atan2(level(b) - level(a), 0.5);
   const slab = (offset: number, w: number, h: number, tone: number, lift = 0, skew = 0) => {
    // Shear the slab so the end faces stay vertical at changes of grade.
    const block = new T.BoxGeometry(b - a, h, w);
    block.applyMatrix4(new T.Matrix4().makeShear(Math.tan(angle), axis(1) - axis(0) + skew, 0, 0, 0, 0));
    p.add(block, [x, y - h / 2 + lift, z + offset], tone, 'asphalt');
   };
   // Original interlocking bands inspired by the changing street murals.
   // Reuse the sloping slabs so the paint follows the grade without a decal.
   const palette = [0x16586b, 0x309898, 0xe9cb88, 0xcb5238, 0x963549, 0x433956];
   const band = Math.floor((x + 1.1 * Math.sin(0.69 * x)) / 1.6);
   const paint = new T.Color(palette[band % palette.length]);
   slab(0, 2.4, 0.23, paint.multiplyScalar(0.95 + k.random() * 0.1).getHex());
   const start = 0.52 * Math.sin(0.55 * a),
    end = 0.52 * Math.sin(0.55 * b);
   const offset = (start + end) / 2,
    skew = (end - start) / (b - a);
   slab(offset, 0.58, 0.024, palette[(band + 2) % palette.length], 0.007, skew);
   slab(-offset, 0.096, 0.024, 0xffebbd, 0.014, -skew);
   for (const side of [-1, 1]) {
    slab(side * 1.215, 0.076, 0.19, 0x615d58);
    // Bed short granite setts in the edge of the painted central ramp.
    for (let j = 0; j < 3; j++) {
     const u = a + (j + 0.5) / 6;
     const tile = new T.BoxGeometry(0.158 / Math.cos(angle), 0.056, 0.212).rotateZ(angle);
     p.add(tile, [u, level(u) - 0.012, axis(u) + side * 1.08], stonework[(i + j + 2 + side) % 4], 'asphalt');
    }
    p.add(
     new T.BoxGeometry(0.507 / Math.cos(angle), 0.042, 0.048).rotateZ(angle),
     [x, y - 0.002, z + side * 0.945],
     0xd4c8b1,
     'asphalt'
    );
   }
  }
  for (const side of [-1, 1]) {
   const walls = side < 0 ? left : right;
   let a = 0;
   while (a < 75) {
    let b = a + 0.52;
    while (b < 75 && level(b) - level(a) < 0.126 && b - a < 1.46) b += 0.04;
    const x = (a + b) / 2,
     y = level(b),
     z = axis(x);
    const segment = walls.find(([l, , r]) => x >= l && x <= r);
    const edge = segment
     ? T.MathUtils.lerp(segment[1], segment[3], (x - segment[0]) / (segment[2] - segment[0]))
     : side * 3.2;
    const w = Math.abs(edge - z) - 1.22 + 0.12;
    p.box([x, y - 0.2, z + side * (1.22 + w / 2)], [b - a + 0.012, 0.4, w], 0x706862);
    const tiles = Math.max(2, Math.round(w / 0.54));
    for (let j = 0; j < tiles; j++) {
     const v = z + side * (1.22 + (w * (j + 0.5)) / tiles);
     const surface = [0x877f76, 0x8e857c, 0x857e77, 0x93897f][(j + Math.floor(a * 2)) % 4];
     p.box([x, y - 0.027, v], [b - a - 0.012, 0.082, w / tiles - 0.009], surface, 'asphalt');
     p.box([a + 0.032, y - 0.031, v], [0.081, 0.097, w / tiles - 0.008], 0xbfb49f, 'asphalt');
    }
    a = b;
   }
  }
  for (const x of [0.65, 8.4, 27, 46, 63]) {
   const y = level(x),
    z = axis(x);
   const pitch = Math.atan2(level(x + 0.2) - level(x - 0.2), 0.4);
   p.add(new T.BoxGeometry(0.28, 0.027, 0.42).rotateZ(pitch), [x, y + 0.009, z], iron);
   for (let i = -4; i <= 4; i++)
    p.add(new T.BoxGeometry(0.24, 0.023, 0.013).rotateZ(pitch), [x, y + 0.026, z + i * 0.042], 0xaaa49c);
  }
  const slope = Math.atan2(level(3.5) - level(2.5), 1);
  p.add(new T.CylinderGeometry(0.29, 0.29, 0.038, 24).rotateZ(slope), [3, level(3), axis(3) - 0.23], 0x666665);
  p.add(
   new T.CylinderGeometry(0.267, 0.267, 0.038, 24).rotateZ(slope),
   [3, level(3) + 0.008, axis(3) - 0.23],
   0x93968b
  );
 });
 return level;
}

export const place: Place = {draw: chavannes, signs: shopSigns, live: true};
function chavannes(k: Kit) {
 const level = climb(k);
 k.at(start, yaw, () => {
  for (const [side, walls] of [
   [-1, left],
   [1, right]
  ] as const) {
   walls.forEach(([a, v, b, t, top], i) => {
    const L = Math.hypot(b - a, t - v),
     mid = (a + b) / 2;
    const base = level(mid),
     trim = stonework[(i + (side > 0 ? 2 : 0)) % 4];
    k.at([mid, 0, (v + t) / 2], Math.atan2(v - t, b - a) + (side > 0 ? Math.PI : 0), () => {
     const height = top - level(a) + 0.45;
     k.box([0, top - height / 2, 0.034], [L, height, 0.105], plaster[(i + (side > 0 ? 4 : 0)) % 7]);
     const count = Math.max(2, Math.round(L / 2.52)),
      step = L / count;
     const lintel = base + 3.26;
     k.box([0, lintel, 0.16], [L, 0.19, 0.29], trim);
     k.box([0, top - 0.19, 0.19], [L, 0.15, 0.42], stone);
     k.box([0, top - 0.063, 0.32], [L, 0.13, 0.25], oak);
     for (let x = -L / 2 + 0.23; x < L / 2; x += 0.53) k.box([x, top - 0.34, 0.23], [0.14, 0.18, 0.45], oak);
     for (let j = 0; j < count; j++) {
      const x = (j + 0.5) * step - L / 2;
      const rows = Math.max(1, Math.round((top - lintel) / 3.15));
      for (let row = 0; row < rows; row++) {
       const y = lintel + ((row + 0.5) * (top - lintel)) / rows;
       const width = Math.min(step * 0.48, 1.075),
        paint = step > 2.21 ? shades[i % 5] : 0;
       sash(k, x, y, 0.088, width, 1.73, paint);
       // The wall stays on its survey line. Bring the surround past the sash.
       k.fine(detail => {
        detail.box([x, y + 0.943, 0.224], [width + 0.31, 0.156, 0.268], trim);
        detail.box([x, y + 1.05, 0.272], [width + 0.42, 0.058, 0.31], stone);
        detail.box([x, y - 0.883, 0.285], [width + 0.38, 0.055, 0.265], cream);
        for (const sign of [-1, 1]) {
         detail.box([x + sign * (width / 2 + 0.074), y, 0.23], [0.092, 1.73, 0.25], stone);
         if (!paint) continue;
         const sx = x + sign * (width * 0.75 + 0.148);
         for (const edge of [-1, 1]) {
          detail.box([sx + edge * width * 0.198, y, 0.291], [0.054, 1.73, 0.053], paint);
          detail.box([sx, y + edge * 0.815, 0.29], [width * 0.36, 0.1, 0.05], paint);
         }
        }
       });
      }
      const floor = level(mid - side * x),
       h = lintel - floor;
      const doorway = j === Math.floor(count / 2),
       w = step - 0.38;
      k.box([x, floor + h / 2 - 0.2, 0.11], [step, h + 0.4, 0.12], trim);
      if (doorway && i % 3 === 1) {
       k.arch(x, floor, 0.19, Math.min(w, 1.68), h - 0.25, false, oak);
       k.box([x, floor + 1.08, 0.217], [Math.min(w, 1.68) * 0.78, 1.86, 0.054], glass);
      } else {
       k.box([x, floor + h / 2, 0.19], [w, h - 0.18, 0.09], doorway ? oak : iron);
       k.box([x, floor + h / 2 + 0.12, 0.25], [w - 0.17, h - 0.62, 0.05], doorway ? 0x24323a : 0x324244, 'solid');
       if (doorway) {
        k.box([x + w * 0.32, floor + 1.17, 0.34], [0.035, 0.45, 0.067], 0xc2aa75);
       } else {
        const raised = side > 0 && i === 0;
        k.box([x, floor + (raised ? 0.596 : 0.35), 0.31], [w, raised ? 0.91 : 0.34, 0.18], trim);
        const shelves = raised ? [] : (j + i) % 2 ? [0.6] : [0.59, 1.19];
        for (const shelf of shelves) {
         k.box([x, floor + shelf, 0.306], [w - 0.15, 0.054, 0.088], oak);
         for (let n = 0; n < 4; n++) {
          const h = 0.18 + 0.21 * k.random();
          const px = x + ((n - 1.5) * (w - 0.18)) / 4;
          const tones = [0xb28750, 0x6c4340, 0x4a695c, 0xaca586, 0xb4a387];
          k.box([px, floor + shelf + h / 2, 0.308], [w * 0.132, h, 0.034], tones[(i + j + n) % 5]);
          k.box([px, floor + shelf + 0.095, 0.329], [w * 0.077, 0.033, 0.012], cream);
         }
        }
       }
       k.box([x, lintel - 0.63, 0.3], [w, 0.064, 0.075], trim);
       k.box([x, floor + h / 2, 0.3], [0.047, h - 0.17, 0.079], trim);
      }
      k.box([x, floor - 0.033, 0.246], [w, 0.18, 0.39], stone);
      for (let r = 0; r < 7; r++)
       k.box([x - step / 2 + 0.105, lintel - 0.36 - r * 0.475, 0.2], [0.24, 0.458, 0.19], trim);
     }
     const drain = L / 2 - 0.127;
     if ([0, 3, 6, 9].includes(i)) {
      const x = -L / 2 + 0.44,
       h = level(mid - side * x);
      k.post([x, h + 0.29, 0.62], 0.19, 0.27, 0.48, 0x864f36, 10);
      k.post([x, h + 0.53, 0.62], 0.29, 0.29, 0.078, 0xb57049, 10);
      for (let j = 0; j < 8; j++) {
       const u = x + 0.195 * Math.cos(j * 2.4),
        v = 0.62 + 0.195 * Math.sin(j * 2.4);
       k.add(
        new T.IcosahedronGeometry(0.18, 1).scale(0.84, 1.23, 0.92),
        [u, h + 0.64 + 0.06 * (j % 3), v],
        j % 2 ? 0x3e5e32 : 0x66763c,
        'leaves'
       );
       k.add(new T.DodecahedronGeometry(0.067), [u, h + 0.85 + 0.06 * (j % 3), v], j % 3 ? 0xbd3742 : cream, 'leaves');
      }
     }
     if (i === 0 && side > 0) {
      k.box([0, lintel + 0.236, 0.14], [L, 0.255, 0.144], 0xb3a085);
      for (let row = 0; row < 6; row++)
       for (let j = 0; j <= count; j++)
        k.box([(j * L) / count - L / 2, lintel - 0.38 - row * 0.442, 0.22], [0.38, 0.425, 0.175], 0xb3a085);
     }
     if (i === 0 || i % 3 === 2) {
      for (const end of [-1, 1])
       for (let j = 0; j < 6; j++)
        k.box([end * (L / 2 - 0.18), lintel - 0.35 - j * 0.495, 0.199], [0.365, 0.48, 0.184], trim);
     }
     if (i === 2 || i === 5) {
      const width = L * 0.52;
      k.add(new T.BoxGeometry(width, 0.07, 1.01).rotateX(0.44), [0, lintel - 0.29, 0.69], cream);
      k.box([0, lintel - 0.61, 1.13], [width, 0.19, 0.06], 0xcabb91);
     }
     k.bar([drain, base - 0.42, 0.33], [drain, top - 0.22, 0.33], 0.049, 0x56483e);
     for (let y = base + 0.6; y < top - 0.4; y += 2.15) k.box([drain, y, 0.33], [0.14, 0.054, 0.15], iron);
     if (i % 3 === 2) {
      k.box([0, top - 3.06, 0.58], [L - 0.62, 0.18, 1.07], stone);
      k.box([0, top - 2.16, 1.09], [L - 0.62, 0.055, 0.059], iron);
      for (let j = 0.35; j < L - 0.3; j += 0.143) k.box([j - L / 2, top - 2.6, 1.09], [0.022, 0.89, 0.021], iron);
     }
    });
   });
  }
  // Four gently sagging strands, following the seasonal photograph.
  for (const v of [-1.8, -0.83, 0.16, 1.13]) {
   const pos = (u: number): P => [u, level(u) + 6.6 - 0.52 * Math.sin((Math.PI * (u % 16)) / 16), v];
   for (let i = 0; i < 136; i++) {
    const u = i * 0.47;
    k.bar(pos(u), pos(u + 0.47), 0.012, iron, 4);
    const [, y] = pos(u);
    k.box([u, y - 0.06, v], [0.033, 0.12, 0.033], iron);
    k.box([u, y - 0.13, v], [0.048, 0.078, 0.048], cream, 'lamp');
   }
  }
  for (const u of [0, 16, 32, 48, 64]) k.bar([u, level(u) + 6.6, -4], [u, level(u) + 6.6, 3.25], 0.017, iron);
  for (const u of [13, 34, 55]) {
   const h = level(u) + 5.78;
   k.bar([u, h + 0.48, -3.5], [u, h + 0.48, 3.3], 0.021, iron);
   k.bar([u, h + 0.48, 0], [u, h, 0], 0.023, iron);
   k.post([u, h, 0], 0.24, 0.055, 0.169, iron);
   k.post([u, h - 0.239, 0], 0.126, 0.19, 0.331, cream, 6, 'lamp');
   k.post([u, h - 0.425, 0], 0.155, 0.111, 0.067, iron);
  }
 });
 // The crown is visible above the upper landing in the uphill reference.
 k.trees.push([68.7, -279.4, 3.19, 1]);
}

// Separate faces keep the lettering readable from either direction.
function shopSigns(k: Kit) {
 const group = new T.Group();
 group.position.set(...start);
 group.rotation.y = yaw;
 for (const [u, v, side, kind] of [
  [10, 2.43, 1, 'book'],
  [6, -3.68, -1, 'oval'],
  [19, -3.33, -1, 'round'],
  [21, 2.65, 1, 'oval'],
  [32, -2.8, -1, 'oval']
 ] as const) {
  const z = v - side * 0.91,
   h = k.height(...xz(u, 0)) + 3.69;
  k.at(start, yaw, () => {
   k.bar([u, h + 0.52, v], [u, h + 0.52, z - side * 0.59], 0.035, iron);
   k.bar([u, h + 0.9, v], [u, h + 0.52, z], 0.024, iron);
   for (const dx of [-0.29, 0.29]) k.bar([u, h + 0.52, z + dx], [u, h + 0.21, z + dx], 0.015, iron);
  });
  const cv = document.createElement('canvas');
  cv.width = 384;
  cv.height = 272;
  const ctx = cv.getContext('2d')!;
  ctx.fillStyle = kind === 'book' ? '#163f40' : kind === 'round' ? '#e9e5d4' : '#242728';
  ctx.beginPath();
  if (kind === 'book') ctx.roundRect(3, 3, 378, 266, 18);
  else ctx.ellipse(192, 136, kind === 'oval' ? 189 : 132, 132, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#bda268';
  ctx.lineWidth = 7;
  ctx.stroke();
  ctx.fillStyle = kind === 'round' ? '#8e764e' : '#edd395';
  ctx.textAlign = 'center';
  if (kind === 'book') {
   ctx.font = '53px Georgia';
   ctx.fillText('BOUTIQUE', 192, 72);
   ctx.font = '38px Georgia';
   ctx.fillText('DU', 192, 131);
   ctx.font = '87px Georgia';
   ctx.fillText('LIVRE', 192, 222);
  } else {
   ctx.font = '118px Georgia';
   ctx.fillText(kind === 'oval' ? '❦' : '◎', 192, 179);
  }
  const texture = new T.CanvasTexture(cv);
  texture.colorSpace = T.SRGBColorSpace;
  const material = new T.MeshStandardMaterial({map: texture, alphaTest: 0.45});
  for (const d of [-1, 1]) {
   const mesh = new T.Mesh(new T.PlaneGeometry(1.08, 0.765), material);
   mesh.position.set(u + d * 0.026, h, z);
   mesh.rotation.y = (d * Math.PI) / 2;
   group.add(mesh);
  }
 }
 return group;
}

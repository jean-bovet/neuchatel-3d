import * as T from 'three';
import {type Kit, iron, cream, glass} from './shared/kit';
import {front} from './shared/craft';
import type {Geography} from '../data/geography';
import {walk} from './shared/ground';

export function restaurantGrade(g: Geography) {
 for (const id of [1150981910, 1535833950]) g.surfaceAreaIds?.add(id);
 const t = g.coreTerrain;
 if (!t) return;
 for (let j = 0; j < t.rows; j++) {
  const z = t.minZ + (j * t.depth) / (t.rows - 1);
  if (z < -65 || z > 8) continue;
  for (let i = 0; i < t.columns; i++) {
   const x = t.minX + (i * t.width) / (t.columns - 1),
    index = j * t.columns + i;
   const u = 0.883 * (x - 733) - 0.47 * (z + 33),
    v = 0.47 * (x - 733) + 0.883 * (z + 33);
   if (Math.abs(u) > 34 || v < -18 || v > 15 || t.waterMask?.[index]) continue;
   const blend = T.MathUtils.smoothstep(Math.max(Math.abs(u) - 28, -v - 10, v - 10), 0, 6);
   const height = 3.029 - 0.107 * Math.max(v, 0);
   t.heights[index] = T.MathUtils.lerp(429 + height, t.heights[index], blend);
  }
 }
}

const pine = 0xc19262,
 larch = 0xa67449,
 trim = 0x675441;

export function cafebain(k: Kit) {
 front(k, [1049.1, -240.1], [1035.8, -232.1], L =>
  k.at([L / 2, 3.239, 0], 0, () => {
   // Open piles below the lake facade and a gravel terrace on the west.
   k.box([-12.62, -2.004, -9.44], [9.88, 3.876, 21.65], 0x918977);
   for (let i = -3; i <= 3; i++)
    for (const z of [0, -5, -10, -15, -20]) k.post([i * 2.48, -1.93, z], 0.19, 0.19, 3.76, 0x686761, 8);
   k.box([-4.59, -0.16, -9.44], [26.12, 0.316, 21.732], 0xbdb39f);
   for (let i = 0; i < 9; i++)
    k.box([-15.16, -1.982 - i * 0.191, 1.585 + i * 0.337], [4.8, 3.95, 0.34], i % 2 ? 0xbda987 : 0xc2b190);
   for (let j = 0; j <= 7; j++) k.post([-8 + j * 2.3, 0.48, 1.29], 0.05, 0.05, 1, iron, 6);
   for (const h of [0.44, 0.96]) k.box([0.05, h, 1.29], [16.2, 0.08, 0.09], pine);
   for (let i = 0; i < 8; i++) {
    k.post([-16.65, 0.38 - i * 0.214, 1.275 + i * 0.38], 0.048, 0.048, 1.01, iron, 6);
   }
   k.bar([-16.65, 0.873, 1.275], [-16.65, -0.627, 3.935], 0.051, iron);
   k.box([0, 3.454, -10], [15.237, 6.91, 19.72], larch);
   for (let j = 0; j < 4; j++) {
    const wide = j % 2 === 0,
     span = wide ? 15.41 : 19.88,
     count = wide ? 9 : 12;
    k.at([0, 0, -10], (j * Math.PI) / 2, () =>
     k.at([0, 0, wide ? 9.92 : 7.668], 0, () => {
      k.box([0, 1.61, 0], [span, 3.13, 0.134], j === 0 ? pine : glass, j === 0 ? 'solid' : 'pane');
      if (j === 0)
       for (let n = -2; n <= 2; n++) k.box([(n * span) / count, 1.68, 0.09], [1.49, 1.67, 0.07], glass, 'pane');
      k.box([0, 5.146, 0], [span, 3.162, 0.105], pine);
      for (let i = 0; i <= count; i++) {
       const x = span * (i / count - 0.5);
       k.box([x, 1.653, 0.116], [0.137, 3.291, 0.167], larch);
       k.box([x, 5.071, 0.136], [0.143, 3.33, 0.198], trim);
       if (i === count) break;
       if ((j === 0 && i >= 2 && i <= 6) || (j === 3 && i < 6))
        k.box([x + span / count / 2, 5.18, 0.073], [span / count - 0.157, 2.248, 0.071], glass, 'pane');
       else
        for (let b = 0; b < 7; b++)
         k.box([x + ((span / count) * (b + 0.5)) / 7, 5.141, 0.102], [0.126, 3.112, 0.111], b % 2 ? larch : 0xb78756);
      }
      for (const y of [0.184, 2.701, 3.344, 6.783]) k.box([0, y, 0.119], [span + 0.292, 0.155, 0.256], pine);
     })
    );
   }
   k.box([0, 3.433, -10], [16.319, 0.298, 20.69], trim);
   for (const side of [-1, 1]) {
    k.add(new T.BoxGeometry(8.83, 0.291, 21.943).rotateZ(-side * 0.214), [side * 4.286, 7.669, -10], 0x665e51);
    for (const z of [0.615, -20.615]) {
     const gable = new T.Shape([new T.Vector2(-8.18, 0), new T.Vector2(8.18, 0), new T.Vector2(0, 1.934)]);
     if (side === 1) k.add(new T.ShapeGeometry(gable), [0, 6.719, z], pine);
     k.bar([0, 8.609, z + 0.143], [side * 8.577, 6.788, z + 0.143], 0.14, larch, 5);
    }
    for (let j = 0; j <= 12; j++) {
     const z = -19.9 + j * 1.65;
     k.bar([side * 7.68, 6.02, z], [side * 8.51, 6.64, z], 0.093, larch, 4);
    }
    k.post([side * 3.113, 8.541, -14], 0.223, 0.223, 2.628, iron);
    k.post([side * 3.113, 9.863, -14], 0.321, 0.286, 0.153, iron);
   }
   for (let j = 0; j < 5; j++) for (const x of [-10.4, -14.69]) table(k, x, -1.785 - j * 3.25);
  })
 );
 // Two landing fingers appear in the mapped outline of the lake.
 for (const [x, z, a, b] of [
  [1043.5, -214.98, 1034.22, -231.03],
  [1066.4, -230.1, 1057.5, -245.3]
 ]) {
  front(k, [x, z], [a, b], L => {
   const start = a < 1050 ? 3.24 : 2.23;
   for (let i = 0; i < 58; i++) {
    const u = ((i + 0.5) * L) / 58,
     h = start - ((start - 0.59) * u) / L;
    k.box([u, h - 0.136, 0], [L / 58 - 0.007, 0.272, 3.74], i % 3 ? 0xab8e6b : 0xc0a581);
   }
   for (const s of [-1, 1]) {
    for (let j = 0; j <= 6; j++) {
     const h = start - ((start - 0.59) * j) / 6;
     k.post([(L * j) / 6, h * 0.5, s * 1.71], 0.087, 0.084, h + 1.81, iron, 7);
    }
    k.bar([0, start + 0.902, s * 1.71], [L, 1.492, s * 1.71], 0.059, pine);
   }
  });
 }
}
function table(k: Kit, x: number, z: number) {
 k.at([x, 0, z], 0, () => {
  k.post([0, 0.38, 0], 0.073, 0.073, 0.76, iron, 7);
  k.post([0, 0.044, 0], 0.29, 0.29, 0.066, iron, 8);
  k.box([0, 0.772, 0], [1.26, 0.079, 0.751], 0xdfb87c);
  for (const side of [-1, 1])
   for (const dx of [-0.353, 0.353]) {
    k.box([dx, 0.439, side * 0.621], [0.432, 0.061, 0.423], 0x87573a);
    for (const leg of [-0.171, 0.171]) {
     k.bar([dx + leg, 0, side * 0.403], [dx + leg, 0.44, side * 0.491], 0.022, iron, 4);
     k.bar([dx + leg, 0, side * 0.842], [dx + leg, 0.88, side * 0.822], 0.024, iron, 4);
    }
    for (const h of [0.701, 0.819]) k.box([dx, h, side * 0.823], [0.432, 0.09, 0.047], pine);
   }
  k.fine(local => {
   local.post([0, 0.91, 0], 0.091, 0.074, 0.207, cream, 8);
   local.post([0, 1.065, 0], 0.054, 0.131, 0.163, 0x638247, 7, 'leaves');
  });
 });
}

// The measured footprint runs from the western corner along the park side.
export function restaurant(k: Kit) {
 lakefront(k);
 front(k, [754, -50], [707, -25], L =>
  k.at([L / 2, 3.33, 5.1], 0, () => {
   k.box([0, -1.94, 1.45], [55, 3.78, 15.23], 0xaaa395);
   k.box([0, -0.086, 1.45], [55.2, 0.166, 15.29], 0xc9b698);
   for (let i = 0; i < 7; i++) k.box([0, -1.503 - i * 0.198, 9.28 + i * 0.369], [54.95, 3, 0.389], 0xc5b99f);
   k.box([0, -0.292, -6.356], [54.95, 0.252, 0.448], 0xc5b99f);
   k.box([0, 1.811, -1.249], [51.98, 3.62, 7.03], larch);
   k.box([0, 1.846, 2.305], [23.947, 3.575, 0.132], glass, 'pane');
   k.box([0, 1.86, -4.8], [23.947, 3.57, 0.131], glass, 'pane');
   for (const side of [-1, 1]) {
    const face = side > 0 ? 2.402 : -4.881;
    for (let j = -8; j <= 8; j++) {
     k.box([j * 1.5, 1.83, face], [0.111, 3.66, 0.143], pine);
     if (j % 2 === 0) k.box([j * 1.5, 1.83, face], [0.047, 3.66, 0.212], trim);
    }
    for (const h of [0.146, 2.887, 3.591]) k.box([0, h, face], [24, 0.091, 0.148], pine);
    for (let i = 0; i < 54; i++) {
     const x = side * (12.15 + i * 0.257);
     for (const z of [2.295, -4.793]) k.box([x, 1.782, z], [0.231, 3.564, 0.144], i % 3 ? pine : 0xbd8b5e);
    }
    for (let i = 0; i < 27; i++)
     k.box([side * 26, 1.782, -4.6 + 0.26 * i], [0.184, 3.564, 0.224], i % 2 ? pine : 0xba8455);
    k.box([side * 26.12, 1.67, -1.2], [0.147, 3.22, 4.54], glass, 'pane');
    for (let i = -2; i <= 2; i++) k.box([side * 26.235, 1.68, -1.2 + 1.085 * i], [0.108, 3.36, 0.088], pine);
   }
   for (const x of [-21, -15.8, 17.5]) {
    k.box([x, 1.946, 2.415], [4.457, 2.073, 0.125], trim);
    k.box([x, 1.946, 2.493], [4.185, 1.844, 0.048], glass, 'pane');
    k.box([x, 0.967, 2.677], [4.693, 0.143, 0.723], pine);
    k.box([x, 2.968, 2.778], [4.732, 0.157, 0.943], 0x72624d);
   }
   // The long ridge and two roof slopes share the same support grid.
   for (const sign of [-1, 1]) {
    const angle = sign * 0.194;
    const slope = (w: number, h: number, d: number, x: number, z: number, lift: number, c: number) =>
     k.add(new T.BoxGeometry(w, h, d).rotateX(angle), [x, 5.559 - Math.tan(angle) * z + lift, z], c);
    slope(55.66, 0.256, 7.96, 0, sign * 3.898, 0, 0xb49a78);
    slope(55.75, 0.1, 7.996, 0, sign * 3.898, 0.167, 0x736e65);
    for (let i = -10; i <= 10; i++) {
     const x = i * 2.678;
     slope(0.161, 0.337, 7.912, x, sign * 3.898, -0.263, pine);
     k.box([x, 1.974, sign * 6.75], [0.187, 3.948, 0.197], pine);
     for (const d of [-1, 1]) k.bar([x, 2.823, sign * 6.75], [x + d * 0.891, 3.762, sign * 6.75], 0.081, larch, 4);
    }
    k.box([0, 3.863, sign * 6.75], [54.04, 0.242, 0.331], larch);
    k.box([0, 4.034, sign * 7.828], [55.78, 0.363, 0.16], 0x90714c);
    if (sign === 1)
     for (let i = -23; i <= 23; i++)
      for (let j = 0; j < 4; j++)
       slope(1.112, 0.072, 1.818, i * 1.151, 0.96 + 1.884 * j, 0.265, (i + j) % 3 ? 0x394a58 : 0x364651);
    for (const x of [-25.985, 25.985]) {
     const face = new T.Shape([new T.Vector2(-5.66, 3.481), new T.Vector2(5.66, 3.481), new T.Vector2(0, 5.544)]);
     if (sign === 1) k.add(new T.ShapeGeometry(face).rotateY(Math.PI / 2), [x, 0, 0], larch);
    }
   }
   k.box([0, 5.777, 0], [55.86, 0.132, 0.317], trim);
   // North takeaway terrace under the park eave.
   k.box([-17, -0.12, -6.45], [17, 0.23, 3.17], 0xc9b698);
   k.box([-17, 1.86, -4.92], [5.13, 1.77, 0.12], glass, 'pane');
   k.box([-17, 0.96, -5.12], [5.47, 0.12, 0.56], pine);
   for (const i of [-9, -8, -5, -4, -3]) table(k, i * 2.678 + 1.339, -6.53);
   for (let j = -9; j <= 9; j++) {
    const x = j * 2.676;
    k.bar([x, 4.325, 4.649], [x, 3.124, 4.649], 0.019, iron);
    k.post([x, 3.103, 4.649], 0.196, 0.081, 0.225, trim);
    k.post([x, 2.973, 4.649], 0.139, 0.139, 0.067, 0xffdea7, 9, 'lamp');
    table(k, x, 4.616);
   }
  })
 );
}

function lakefront(k: Kit) {
 const edge = [
  [685, 19],
  [721.4, -2.5],
  [723.7, -4],
  [765, -38.3],
  [790.7, -59.6]
 ];
 const rocks = new T.InstancedMesh(new T.DodecahedronGeometry(1), new T.MeshStandardMaterial({roughness: 0.94}), 850);
 const stone = new T.Object3D(),
  colour = new T.Color();
 rocks.count = 0;
 rocks.name = 'Jeunes-Rives shore';
 rocks.receiveShadow = true;
 for (let i = 1; i < edge.length; i++) {
  const [a, b] = edge[i - 1],
   [x, z] = edge[i],
   d = Math.hypot(x - a, z - b);
  for (let j = 0.2; j < d; j += 1.014)
   for (let row = 0; row < 4; row++) {
    const u = j + k.random() * 0.61,
     v = row * 0.929 - 1.91;
    stone.position.set(
     a + ((x - a) * u - (z - b) * v) / d,
     1.254 - 0.456 * row + k.random() * 0.228,
     b + ((z - b) * u + (x - a) * v) / d
    );
    stone.scale.set(0.76 + k.random() * 0.454, 0.62 + k.random() * 0.361, 0.88);
    stone.rotation.set(k.random(), k.random() * 4, k.random() * 0.713);
    stone.updateMatrix();
    rocks.setMatrixAt(rocks.count, stone.matrix);
    rocks.setColorAt(rocks.count++, colour.setHSL(0.085, 0.106, 0.139 + k.random() * 0.139 - row * 0.018));
   }
 }
 k.attach(rocks, [0, 0, 0]);
 walk(
  k,
  [
   [686.3, 12.3],
   [704, 1.6],
   [715, -5.4],
   [719, -8]
  ],
  5.17,
  0xbaae98,
  0.362
 );
 walk(
  k,
  [
   [686.3, 12.3],
   [704, 1.6],
   [715, -5.4],
   [719, -8]
  ],
  4.55,
  0x918e87,
  0.436,
  'asphalt'
 );
 front(k, [723.7, -4], [721.4, -2.5], L => {
  k.box([L / 2, 0.275, 2.01], [L + 0.43, 1.72, 4.68], 0x857c6f);
  k.box([L / 2, 1.136, 3.57], [L + 0.484, 0.162, 1.611], 0xbcb09b);
  for (let j = 0; j < 6; j++) {
   const h = 2.094 - j * 0.156;
   k.box([L / 2, h - 0.538, 0.468 + j * 0.416], [L + 0.41, 1.076, 0.422], 0xd3c5ac);
  }
  for (const s of [-1, 1]) {
   const u = L / 2 + s * (L / 2 + 0.073);
   k.bar([u, 3.019, 0.526], [u, 2.137, 2.911], 0.038, iron);
   k.bar([u, 2.137, 2.911], [u, 2.137, 4.31], 0.038, iron);
   for (const z of [0.526, 2.911, 4.31]) k.post([u, z < 1 ? 2.539 : 1.682, z], 0.034, 0.034, 0.973, iron, 6);
   k.post([L / 2 + s * 0.309, 0.724, 4.58], 0.038, 0.038, 2.111, iron, 7);
  }
  for (let j = 0; j < 5; j++)
   k.bar([L / 2 - 0.307, 0.074 + 0.258 * j, 4.58], [L / 2 + 0.307, 0.074 + 0.258 * j, 4.58], 0.029, iron);
 });
 front(k, [754, -50], [707, -25], L =>
  k.at([L / 2, 2.097, 5.1], 0, () => {
   // The measured lake edge converges with the eastern end of the building.
   const rim = (u: number) => 17.148 - 0.205 * u;
   for (let j = 0; j < 220; j++) {
    const x = -27.375 + j * 0.25,
     z = rim(x);
    k.box([x, -0.102, (z + 11.57) / 2], [0.246, 0.2, z - 11.57 + 0.043], j % 4 === 0 ? 0xb29775 : 0xbca786);
   }
   k.box([-27.515, -0.176, 17.19], [0.142, 0.324, 11.28], trim);
   for (let i = 0; i <= 25; i++) {
    const x = -27.5 + 2.2 * i,
     z = rim(x);
    k.post([x, -1.15, z - 0.151], 0.131, 0.13, 2.168, trim, 8);
    if (i === 25) break;
    k.bar([x, -0.17, z], [x + 2.2, -0.17, rim(x + 2.2)], 0.182, larch, 5);
    if (i === 1) continue;
    k.post([x, 0.473, z - 0.155], 0.039, 0.039, 0.991, iron, 6);
    for (const h of [0.26, 0.571, 0.926])
     k.bar([x, h, z - 0.155], [x + 2.2, h, rim(x + 2.2) - 0.155], h > 0.9 ? 0.039 : 0.018, h > 0.9 ? pine : iron, 5);
   }
   k.post([27.5, 0.473, rim(27.5) - 0.155], 0.039, 0.039, 0.991, iron, 6);
   for (let j = 0; j < 6; j++) {
    const x = -23 + j * 4.815;
    table(k, x, 14.094);
    if (j >= 4) continue;
    table(k, x, 16.987);
    k.post([x + 1.58, 1.29, 15.411], 0.046, 0.046, 2.58, iron);
    k.post([x + 1.58, 2.52, 15.411], 1.762, 0.056, 0.584, cream, 10);
    k.post([x + 1.58, 2.186, 15.411], 1.762, 1.762, 0.113, 0xe0cfaa, 10);
   }
   for (const x of [9, 15]) k.bench(x, 0, 12.777, 0);
  })
 );
}

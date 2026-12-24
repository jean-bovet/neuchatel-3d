import * as T from 'three';
import {type Kit, type XY, cream, iron} from './shared/kit';
import {cylinder, unitBox} from './shared/batch';

// Piscines and Port du Nid-du-Crô. Plan positions are traced on the 2023
// SWISSIMAGE 10 cm flight. Heights, colours and fittings follow the 2024
// photographs listed in docs/places/nid-du-cro.md and are estimates.
const concrete = 0xc6bca6,
 tower = 0xb5ab98,
 water = 0x2f9fd0,
 shallow = 0x86cfe2,
 line = 0x1f5f8b,
 metal = 0x465967,
 hedge = 0x3f6a2e,
 yellow = 0xe9d94a,
 red = 0xd9342b,
 green = 0x5fb548,
 sand = 0xd9c79a,
 footbath = 0x8fc9e0,
 rock = 0x8d8a80,
 quay = 0xbdb6a6,
 pontoon = 0xa9a59b;
const turn = (axis: 'x' | 'z', angle: number) =>
 new T.Quaternion().setFromAxisAngle(axis === 'x' ? new T.Vector3(1, 0, 0) : new T.Vector3(0, 0, 1), angle);

// Local x runs from a to b. Local +z is on the right when seen from above.
function along(k: Kit, a: XY, b: XY, y: number, draw: (length: number) => void) {
 const dx = b[0] - a[0],
  dz = b[1] - a[1];
 k.at([a[0], y, a[1]], Math.atan2(-dz, dx), () => draw(Math.hypot(dx, dz)));
}
// Boxes following an arc. Angles in degrees from east towards south.
function arc(k: Kit, r: number, from: number, to: number, n: number, draw: (chord: number, i: number) => void) {
 const step = (((to - from) / n) * Math.PI) / 180,
  chord = 2 * r * Math.sin(Math.abs(step) / 2);
 for (let i = 0; i < n; i++) {
  const a = (from * Math.PI) / 180 + (i + 0.5) * step;
  k.at([r * Math.cos(a), 0, r * Math.sin(a)], -a, () => draw(chord, i));
 }
}

// The 50 m pool is 21 m wide: eight 2.5 m lanes and two half-metre margins.
function basins(k: Kit) {
 for (const [x, z, w, d] of [
  [0, 0, 21, 50],
  [27.4, -17.2, 20.4, 15.4]
 ]) {
  k.box([x, 0.038, z], [w + 1, 0.11, d + 1], cream);
  k.box([x, 0.11, z], [w, 0.036, d], water);
 }
 for (let i = 0; i < 8; i++) {
  const x = -8.75 + i * 2.5;
  k.box([x, 0.137, 0], [0.22, 0.019, 46.4], line);
  for (const s of [-1, 1]) k.box([x, 0.139, s * 23.1], [1.12, 0.019, 0.23], line);
 }
 k.fine(f => {
  for (let i = 0; i < 8; i++) {
   const x = -8.75 + i * 2.5;
   for (const s of [-1, 1]) f.box([x, 0.35, s * 25.48], [0.7, 0.7, 0.7], cream);
   if (i < 7) f.box([x + 1.25, 0.196, 0], [0.108, 0.098, 50], i % 3 ? cream : 0xaf4235);
  }
 });
}

// Four round columns on the south edge of the diving pool. Platform levels
// are the standard 10, 7.5, 5 and 3 m, with 1 m and 3 m springboards.
function divingTower(k: Kit) {
 const edge = -9.5;
 const columns: [number, number, number, number][] = [
  [31.2, 9.2, 7.5, 0],
  [28.4, 11.2, 0, 0],
  [25.7, 13.6, 10, 1.35],
  [22.5, 5.6, 5, 0]
 ];
 for (const [x, h] of columns) k.post([x, h / 2, -7.6], 0.55, 0.55, h, tower, 14);
 k.post([20.6, 1.5, -7.9], 0.42, 0.42, 3, tower, 12);
 k.fine(f => {
  const platform = (x: number, level: number, w: number) => {
   f.box([x, level - 0.13, edge + 0.2], [w, 0.26, 5.2], tower);
   for (const s of [-1, 1]) {
    f.box([x + s * (w / 2 - 0.03), level + 1, edge + 1.3], [0.045, 0.045, 3], iron);
    f.box([x + s * (w / 2 - 0.03), level + 0.5, edge + 1.3], [0.03, 0.03, 3], iron);
    for (const z of [-0.2, 1.3, 2.8]) f.box([x + s * (w / 2 - 0.03), level + 0.5, edge + z], [0.04, 1, 0.04], iron);
   }
   f.box([x, level + 1, edge + 2.8], [w, 0.045, 0.045], iron);
  };
  for (const [x, , level, shift] of columns) if (level) platform(x + shift, level, level === 10 ? 3.2 : 2);
  platform(20.6, 3, 1.8);
  // Springboards: 3 m beside the low platform, 1 m at both ends.
  for (const [x, level] of [
   [19.3, 3],
   [17.9, 1],
   [33.6, 1]
  ]) {
   f.box([x, level, edge - 0.4], [0.5, 0.06, 4.6], 0x6fae9a);
   f.box([x, level / 2, edge + 1.5], [0.7, level, 0.5], tower);
   for (const s of [-1, 1]) f.box([x + s * 0.32, level + 0.5, edge + 1.4], [0.035, 1, 0.035], iron);
  }
  // Spiral stair: treads cantilever from the tallest column under a
  // continuous outer handrail on balusters.
  const outer = (i: number): [number, number, number] => [
   25.7 + 1.55 * Math.cos(i * 0.52),
   0.35 + i * 0.325,
   -7.6 - 1.55 * Math.sin(i * 0.52)
  ];
  for (let i = 0; i < 30; i++) {
   f.at([25.7, 0.35 + i * 0.325, -7.6], i * 0.52, () => f.box([1.05, 0, 0], [1, 0.07, 0.5], iron));
   const [x, y, z] = outer(i),
    [u, v, w] = outer(i + 1);
   f.bar([x, y + 1, z], [u, v + 1, w], 0.025, iron, 5);
   if (i % 2 === 0) f.bar([x, y, z], [x, y + 1, z], 0.02, iron, 5);
  }
  // Straight flight from the deck to the 3 m platform, on a solid stringer.
  const run = 3.6,
   rise = 2.9,
   pitch = Math.atan2(rise, run),
   flight = Math.hypot(run, rise);
  f.add(unitBox, [20.6, rise / 2 + 0.05, -6.7 + run / 2], tower, 'solid', [0.9, 0.14, flight], turn('x', pitch));
  for (const s of [-1, 1])
   f.add(
    unitBox,
    [20.6 + s * 0.45, rise / 2 + 1.05, -6.7 + run / 2],
    iron,
    'solid',
    [0.04, 0.04, flight],
    turn('x', pitch)
   );
  for (const s of [-1, 1])
   for (const t of [0, 0.5, 1]) f.box([20.6 + s * 0.45, rise * (1 - t) + 0.55, -6.7 + run * t], [0.04, 1, 0.04], iron);
 });
}

// Glazed hall: flat grid roof, glass sloping to the terraces on the east.
// Older concrete block on the west under six transverse frames.
function buildings(k: Kit) {
 const floor = 1.4,
  top = floor + 10;
 for (let i = 0; i < 4; i++)
  k.box([-18.5 + (7.5 - i * 1.75) / 2, (i + 1) * 0.175, 0.75], [7.5 - i * 1.75, (i + 1) * 0.35, 45.5], concrete);
 k.box([-35, floor / 2 - 2, 1], [33, floor + 4, 42], concrete);
 k.box([-37, floor + 4.9, 1], [28.6, 9.8, 41.6], metal);
 k.box([-36.4, top, 1], [31, 0.4, 43], 0x7d8a8f);
 for (let i = 0; i <= 12; i++) k.box([-36.4, top + 0.25, -20 + i * 3.5], [31, 0.14, 0.16], 0xabb8b9);
 for (let i = 0; i <= 8; i++) k.box([-51.4 + i * 3.75, top + 0.26, 1], [0.16, 0.14, 43], 0xabb8b9);
 for (const [z, face] of [
  [-20, -1],
  [22, 1]
 ])
  for (let i = 0; i < 10; i++)
   k.box([-49.95 + i * 2.9, floor + 4.9, z + face * 0.12], [2.65, 9.3, 0.12], 0x8fb3c2, 'pane');
 // 4 m of plan for 8.5 m of height, above a 1.5 m glazed base.
 const slope = Math.atan2(4, 8.5),
  length = Math.hypot(4, 8.5);
 for (let i = 0; i < 14; i++) {
  const z = -18.5 + i * 3;
  k.add(unitBox, [-20.5, floor + 5.75, z], 0xc9dde3, 'pane', [0.12, length, 2.8], turn('z', slope));
 }
 k.box([-18.45, floor + 0.75, 1], [0.12, 1.5, 41.8], 0x8fb3c2, 'pane');
 for (const z of [-20, 22])
  for (let i = 0; i < 4; i++)
   k.box([-22.5 + (4 - i) / 2, floor + 1.5 + i * 2.125 + 1.06, z], [4 - i, 2.125, 0.3], metal);
 k.box([-20.5, floor + 0.75, 1], [4, 1.5, 41.8], metal);

 k.box([-62.5, floor / 2 + 2, 0], [20, floor + 14, 47], 0x8c8a84);
 k.box([-62.5, floor + 9.2, 0], [20.6, 0.5, 47.6], 0x4b4f50);
 for (let i = 0; i < 6; i++) {
  const z = -21.6 + i * 8.35;
  k.box([-62.2, floor + 10.3, z], [23.4, 1.3, 0.7], tower);
  for (const x of [-73.5, -51.9]) k.box([x, floor / 2 + 3, z], [1.2, floor + 16, 1], 0xdad6cb);
 }
 for (let i = 0; i < 5; i++) k.box([-52, floor + 7, -17.4 + i * 8.35], [1.6, 5, 3.2], 0x3f6f9f);
 // Entrance block to the north.
 k.box([-63, floor / 2, -32.5], [25, floor + 10, 11], 0xb9b4a8);
 k.box([-63, floor + 5.2, -32.5], [25.6, 0.4, 11.6], 0x77797a);
}

function complex(k: Kit) {
 k.at([2217, 5.19, -884], -0.316, () => {
  // Deck: a trapezoid whose south-east side follows the lake wall.
  for (const [x, z, w, d] of [
   [0.25, -0.5, 36.5, 57],
   [31.75, -21.5, 26.5, 15],
   [26.25, -8, 15.5, 12],
   [-35, -25.5, 34, 7],
   [-24, 25.3, 12, 6.5]
  ])
   k.box([x, -2.95, z], [w, 5.88, d], concrete);
  k.at([28, 0, -0.1], -0.608, () => k.box([0, -2.95, 0], [16, 5.88, 56.4], concrete));
  basins(k);
  divingTower(k);
  buildings(k);
  // Hedges on the north and lake sides, foot baths at the lawn gates.
  for (const [a, b] of [
   [
    [-16, -29.3],
    [-2.5, -33.5]
   ],
   [
    [2.7, -33.5],
    [14, -30.4]
   ],
   [
    [14, -30.4],
    [45, -30.4]
   ],
   [
    [45, -30.4],
    [52, -18.5]
   ],
   [
    [52, -18.5],
    [20, 28.6]
   ],
   [
    [-3, 32.8],
    [-15.5, 29.6]
   ]
  ] as [XY, XY][])
   along(k, a, b, 0, length => k.box([length / 2, -1.2, 0], [length, 4.2, 1.2], hedge));
  for (const [x, z] of [
   [-36.4, -24.4],
   [-20.5, -27.2],
   [0.7, -31.6],
   [-0.5, 31.2]
  ])
   k.box([x, 0.05, z], [2.6, 0.08, 2.2], footbath);
 });
}

// Round leisure pool. Water 35.4 m across in a 43 m deck.
function leisure(k: Kit) {
 k.at([2228.5, 4.5, -1002.5], 0, () => {
  k.post([0, -2.5, 0], 21.5, 21.5, 5, concrete, 40);
  k.post([0, 0.02, 0], 17.7, 17.7, 0.05, shallow, 40);
  k.post([0, 0.03, 0], 15.4, 15.4, 0.05, water, 40);
  // Dividing rail with floats, either side of the central island.
  for (const [a, b] of [
   [
    [5.2, -16.8],
    [1.7, -5.5]
   ],
   [
    [-1.5, 5],
    [-5, 16.8]
   ]
  ] as [XY, XY][])
   along(k, a, b, 0, length => {
    k.box([length / 2, 0.3, 0], [length, 0.12, 0.12], line);
    for (const x of [1.4, length - 1.4]) k.box([x, 0.28, 0], [2.4, 0.46, 0.5], 0xe2572b);
   });
  k.at([-3.8, 0, -1.5], -0.3, () => {
   k.add(cylinder(20), [0, 0.2, 0], 0xd9d2c0, 'solid', [2.6, 0.45, 4.6]);
   for (const z of [-1.6, 1.4]) {
    k.post([-0.4, 1, z], 0.07, 0.07, 1.6, metal, 6);
    k.post([-0.4, 1.8, z], 0.6, 0.6, 0.12, metal, 10);
   }
  });
  // Yellow shallow lagoon along the east rim, ending in two spirals.
  arc(k, 14.6, -30, 65, 8, chord => {
   k.box([0, 0.07, 0], [4, 0.06, chord + 0.25], yellow);
   k.box([-2, 0.22, 0], [0.3, 0.36, chord + 0.25], yellow);
  });
  for (const [x, z] of [
   [12, -8],
   [5, 13]
  ]) {
   k.post([x, 0.2, z], 2.3, 2.3, 0.4, yellow, 16);
   k.post([x, 0.22, z], 1.6, 1.6, 0.4, shallow, 16);
  }
  k.fine(f => {
   f.at([0, 0, 0], (-18.4 * Math.PI) / 180, () => {
    f.box([17.2, 0.45, 0], [2.6, 0.12, 1.2], 0x8f948f);
    for (const s of [-1, 1]) f.box([17.2, 0.95, s * 0.58], [2.6, 0.04, 0.04], iron);
   });
   arc(f, 18.1, -80, 100, 18, chord => {
    f.box([0, 1, 0], [0.04, 0.04, chord], iron);
    f.box([0, 0.5, chord / 2], [0.04, 1, 0.04], iron);
   });
  });
  for (const [from, to] of [
   [205, 305],
   [70, 172]
  ])
   arc(k, 23.2, from, to, 8, chord => k.box([0, -0.3, 0], [1.3, 3, chord + 0.3], hedge));
 });
 for (const [x, z] of [
  [2233.5, -1031],
  [2206, -1011],
  [2232.8, -974.5]
 ])
  k.box([x, k.height(x, z) + 0.02, z], [4, 0.3, 3], footbath);
}

// Paddling area rebuilt as a splash pad. Its west side stands above the lawn.
function splashPad(k: Kit) {
 k.at([2182.2, 4.35, -1018.2], 0, () => {
  k.post([0, -1.2, 0], 10.3, 10.3, 2.4, 0xc9c3b4, 40);
  k.post([0, 0.02, 0], 10, 10, 0.05, 0x86d0cc, 40);
  arc(k, 10.55, 185, 275, 6, chord => k.box([0, 0.25, 0], [0.5, 0.5, chord + 0.1], 0xc9c3b4));
  k.fine(f => {
   arc(f, 10.95, 185, 275, 6, chord => {
    f.box([0, 1.1, 0], [0.04, 0.04, chord], iron);
    f.box([0, 0.55, chord / 2], [0.04, 1.1, 0.04], iron);
   });
   // Play frame with the small slide: the only slide on the site.
   f.at([1, 0, -0.5], 0.5, () => {
    for (const x of [-0.8, 0.8]) for (const z of [-0.8, 0.8]) f.post([x, 1.3, z], 0.06, 0.06, 2.6, green, 6);
    f.box([0, 1.1, 0], [1.7, 0.14, 1.7], 0xe98a2b);
    f.box([0, 1.75, -0.82], [1.6, 1.1, 0.05], 0x7fb5d9);
    for (let i = 0; i < 3; i++) f.box([-1.15 - i * 0.4, 0.78 - i * 0.3, 0], [0.4, 0.3, 1.2], 0xe98a2b);
    f.add(unitBox, [0, 0.56, 2.25], 0x2f8fd6, 'solid', [0.7, 0.1, 3.1], turn('x', 0.36));
    for (const s of [-1, 1])
     f.add(unitBox, [s * 0.38, 0.68, 2.25], 0x2f8fd6, 'solid', [0.07, 0.26, 3.1], turn('x', 0.36));
   });
   for (const [x, z, h, color] of [
    [-4, -3, 3.6, red],
    [4.6, -4.4, 2.2, red],
    [-5, 1.5, 1.7, yellow],
    [-2.6, -5.6, 1.5, yellow],
    [-1.2, 3.2, 1.9, yellow],
    [6, 2, 1.6, 0xd2358f]
   ]) {
    f.post([x, h / 2, z], 0.06, 0.06, h, color === 0xd2358f ? color : green, 6);
    if (color !== 0xd2358f)
     f.add(cylinder(8), [x, h, z], color, 'solid', color === red ? [0.3, 0.5, 0.3] : [0.3, 0.22, 0.3]);
   }
  });
 });
 // Sand play area with its shade canopy.
 const y = k.height(2177, -1005);
 k.box([2177, y, -1005], [15, 0.3, 11], sand);
 k.box([2177.5, y + 2.6, -1004.6], [5.4, 0.12, 4.4], 0xf1efe8);
 for (const x of [-2.5, 2.5])
  for (const z of [-2, 2]) k.post([2177.5 + x, y + 1.3, -1004.6 + z], 0.06, 0.06, 2.6, metal, 6);
}

// Stepped round terrace, buvette tables and the yellow lake deck.
function terrace(k: Kit) {
 k.at([2223.5, 0, -1071], 0, () => {
  for (const [r, y, color] of [
   [17, 2.3, 0xb3ab99],
   [15.5, 2.6, 0xbbb3a1],
   [14, 2.9, 0xc4bcaa]
  ])
   k.post([0, y - 1.5, 0], r, r, 3, color, 32);
  for (const [r, y] of [
   [5.5, 3.3],
   [4.2, 3.7],
   [3, 4.1]
  ])
   k.post([1, y - 0.3, 0], r, r, 0.6, 0xb3ab99, 20);
  k.box([-4.5, 1.3, 15], [24, 2.6, 9], 0xc4bcaa);
  k.box([6, 3.9, 8.5], [6, 2.6, 3], 0xb9b4a8);
  k.fine(f => {
   for (let i = 0; i < 8; i++) {
    const x = -12 + (i % 4) * 3.6 + (i > 3 ? 1.5 : 0),
     z = 13.2 + (i > 3 ? 3.2 : 0);
    f.post([x, 2.97, z], 0.04, 0.04, 0.74, metal, 6);
    f.post([x, 3.36, z], 0.6, 0.6, 0.05, red, 8);
   }
  });
 });
 k.at([2243, k.height(2243, -1051) + 0.35, -1051], 0.54, () => k.box([0, -1.2, 0], [9.5, 3, 9.5], 0xe3b93c));
}

// Straight concrete walk from the terrace to the entrance yard, sand court,
// rock groynes and the swimmers' pontoon.
function grounds(k: Kit) {
 const a: XY = [2215.5, -1051],
  b: XY = [2180, -944],
  n = 20;
 for (let i = 0; i < n; i++) {
  const p = (t: number): XY => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const from = p(i / n),
   to = p((i + 1) / n);
  const y = Math.max(k.height(...from), k.height(...to)) + 0.06;
  along(k, from, to, y, length => k.box([length / 2, -0.25, 0], [length + 0.1, 0.5, 3], 0xcfc8b6));
 }
 k.at([2174, k.height(2174, -958) + 0.1, -958], 0.3, () => k.box([0, -0.2, 0], [16, 0.5, 24], sand));
 for (const [from, to] of [
  [
   [2259.5, -1025.5],
   [2269.5, -1031]
  ],
  [
   [2261, -992],
   [2276.5, -987.5]
  ]
 ] as [XY, XY][])
  along(k, from, to, 0, length => {
   k.box([length / 2, -0.45, 0], [length, 1.7, 1.6], rock);
   k.box([length / 2, -0.65, 0], [length + 1.2, 1.4, 2.8], 0x7c7a72);
  });
 along(k, [2232.5, -953.5], [2244, -952.5], Math.max(k.height(2232.5, -953.5), k.height(2244, -952.5)), length =>
  k.box([length / 2, 0, 0], [length, 0.3, 1.4], pontoon)
 );
 k.trees.push(
  [2193.5, -1077, 4],
  [2188, -1092.5, 3.5],
  [2199, -1045, 2.5],
  [2204.5, -1043.5, 2.5],
  [2219, -1033.5, 2.5]
 );
}

// One pointed hull, scaled for every berth. The bow faces local +z.
const hull = (() => {
 const outline = [
   [-0.5, -0.5],
   [0.5, -0.5],
   [0.5, 0.15],
   [0, 0.5],
   [-0.5, 0.15]
  ],
  position: number[] = [],
  normal: number[] = [];
 const face = (points: number[][], n: number[]) => {
  for (const p of points) {
   position.push(...p);
   normal.push(...n);
  }
 };
 for (let i = 0; i < 5; i++) {
  const [ax, az] = outline[i],
   [bx, bz] = outline[(i + 1) % 5];
  const length = Math.hypot(bx - ax, bz - az),
   n = [(bz - az) / length, 0, (ax - bx) / length];
  // Hulls narrow to 80 % at the keel.
  const A = [ax * 0.8, -0.5, az],
   B = [bx * 0.8, -0.5, bz],
   C = [bx, 0.5, bz],
   D = [ax, 0.5, az];
  face([A, C, B, A, D, C], n);
 }
 for (let i = 1; i < 4; i++)
  face(
   [0, i + 1, i].map(j => [outline[j][0], 0.5, outline[j][1]]),
   [0, 1, 0]
  );
 const geometry = new T.BufferGeometry();
 geometry.setAttribute('position', new T.Float32BufferAttribute(position, 3));
 geometry.setAttribute('normal', new T.Float32BufferAttribute(normal, 3));
 return geometry;
})();
const about = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), Math.PI);

// Port du Nid-du-Crô: five floating pontoons, the east mole and the
// breakwater. Berth spacing is measured. Each boat is illustrative.
export function nidDuCroPort(k: Kit) {
 const tarp = [0x2f4a78, 0xf2f0ea, 0x9aa3a8, 0x35589a, 0xd8c9a8];
 const berths = (
  f: Kit,
  length: number,
  start: number,
  pitch: number,
  sides: number[],
  clear: number,
  fill: number
 ) => {
  for (const side of sides)
   for (let x = start; x < length - 1; x += pitch) {
    const size = 5.6 + f.random() * 3.4,
     beam = 2 + size * 0.07,
     pick = f.random(),
     mast = f.random();
    if (f.random() > fill) continue;
    const z = side * (clear + size / 2);
    f.add(hull, [x, 0.42, z], 0xf2f0ea, 'solid', [beam, 0.85, size], side < 0 ? about : undefined);
    if (pick < 0.62)
     f.box([x, 0.98, z - side * size * 0.08], [beam * 0.62, 0.3, size * 0.5], tarp[Math.floor(pick * 8)]);
    if (mast < 0.22) f.post([x, 0.85 + size * 0.6, z + side * size * 0.08], 0.05, 0.05, size * 1.2, 0xd9d9d6, 5);
   }
 };
 const pontoons: [XY, XY][] = [
  [
   [1546, -626.4],
   [1579.6, -510]
  ],
  [
   [1573.6, -633.6],
   [1605, -523.6]
  ],
  [
   [1598.4, -640.8],
   [1628.6, -536.4]
  ],
  [
   [1621.6, -648],
   [1649.6, -548]
  ],
  [
   [1649, -656],
   [1676, -562]
  ]
 ];
 for (const [a, b] of pontoons)
  along(k, a, b, 0, length => {
   k.box([length / 2, 0.38, 0], [length, 0.34, 2], pontoon);
   k.fine(f => berths(f, length, 5, 2.9, [-1, 1], 1.15, 0.9));
  });
 // East mole with berths on the basin side.
 along(k, [1707, -661], [1727, -585], 0, length => {
  k.box([length / 2, 0.1, -3.5], [length, 3, 7], quay);
  k.fine(f => berths(f, length, 6, 3.2, [1], 0.3, 0.92));
 });
 along(k, [1727, -585], [1738, -572], 0, length => k.box([length / 2, 0.1, -1], [length + 5, 3, 6], quay));
 // Breakwater: walkway on the basin side, rock armour towards the lake.
 const wall = (a: XY, b: XY, lake: number, moor: boolean) =>
  along(k, a, b, 0, length => {
   k.box([length / 2, 0.1, 0], [length, 3, 4.5], quay);
   k.box([length / 2, -0.5, lake * 4.2], [length + 3, 3, 5], rock);
   k.box([length / 2, -0.9, lake * 7], [length + 5, 3, 3], 0x7c7a72);
   if (moor) k.fine(f => berths(f, length, 8, 3.6, [-lake], 2.4, 0.85));
  });
 wall([1738, -572], [1570, -472], -1, true);
 wall([1738, -572], [1779, -607], 1, false);
 wall([1570, -472], [1555, -477], -1, false);
 for (const [x, z] of [
  [1553, -479],
  [1780, -608]
 ]) {
  k.post([x, 0.1, z], 3.4, 3.4, 3, quay, 14);
  k.post([x, -0.5, z], 6.2, 6.2, 3, rock, 14);
 }
}

export function nidDuCro(k: Kit) {
 complex(k);
 leisure(k);
 splashPad(k);
 terrace(k);
 grounds(k);
}

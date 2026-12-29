import * as T from 'three';
import {packColors, smoothNormals} from '../rendering/vertexStorage';
import type {Geography} from '../data/geography';
import type {CameraGround} from '../ground/cameraGround';
import {bellerocheLanding, clearance, hiddenTunnel, muletsBox, openPassage, stationAngle, type Section} from './rail';
import {prebarreauTunnel} from './prebarreau';
import {falaisesPassage} from './falaisesPassage';
import {lineRailBores} from './railBores';
import {champCoco} from './champCoco';
import {tunnelEst} from './tunnelEst';
import {monruz} from './monruz';
import {monruzPass} from './monruzPass';
import {monruzSlip} from './monruzSlip';
import {champCocoRamps} from './champCocoRamps';
import {immobiliere} from './immobiliere';
import {corbetsPass} from './corbetsPass';
import {collegialeGlow, collegialePass, collegialeShut} from './collegialePass';
import {buildingNight} from '../rendering/evening';
import {hallesPass} from './hallesPass';
import {donjonPass, donjonReach} from './donjonPass';
import {amandiersPass, amandiersReach} from './amandiersPass';
import {meuronPass} from './meuronPass';
import {poteauxPass, poteauxReach} from './poteauxPass';
import {puryPass} from './puryPass';
import {stationPass} from './stationPass';
import {sablonsPass} from './sablonsPass';
import {prebarreauPath} from './prebarreauPath';
import {universityPass} from './universityPass';
import {favargePath} from './favargePath';
import {casseBrasPass} from './casseBrasPass';
import {poudrieresPass} from './poudrieresPass';
import {saarsPass} from './saarsPass';
import {mailleferPass} from './mailleferPass';
import {bouvierPass} from './bouvierPass';
import {hippAbutments, hippPass} from './hippPass';
import {marvalPass} from './marvalPass';
import {ravinesPass} from './ravinesPass';
import {martenetPass} from './martenetPass';
import {sourcePass} from './sourcePass';
import {usinesPass} from './usinesPass';
import {chablePass} from './chablePass';
import {chateauEvolePass, evoleRock, evoleStone} from './chateauEvolePass';
import {tertrePass} from './tertrePass';
import {vauseyon} from './vauseyon';
import {portRoulant} from './portRoulant';
import {tunnelOuest} from './tunnelOuest';
import {nidRamp} from './nidRamp';
import {falaises as falaisesWest} from './falaisesWest';
import {serrieresTunnel, serrieresWall} from './serrieresTunnel';
import {seyon} from './seyon';
import {jeanrenaud} from './jeanrenaud';
import {perrierPass} from './perrierPass';
import {lineGibet} from './gibet';
import {groundCover} from '../ground/green';
import {champreveyres} from './champreveyres';

type Point = [number, number, number];
type Way = {id: number; points: number[][]};

// Collect spans while building the bed. No independent resampling of a
// parallel route, and no extrapolation through a tunnel or a missing way.
export function railDetails(g: Geography & {railFeatures?: Way[]}, ground: CameraGround) {
 const group = new T.Group(),
  blocks = clearance();
 const vertices: number[] = [],
  colors: number[] = [],
  index: number[] = [];
 const wires = new Map<number, number[]>(),
  supports: Section[] = [];
 const ends = new Map<string, Section>();
 let latest: Section | undefined;
 const endKey = (x: number, z: number) => x.toFixed(2) + ',' + z.toFixed(2);
 const stone = new T.Color(0x908979),
  dark = new T.Color(0x292826),
  iron = new T.Color(0x454946);
 const steel = new T.Color(0xc8c7c0);
 const into =
  (list: number[]) =>
  (a: Point, b: Point, c: Point, d: Point, tint = stone) => {
   const i = vertices.length / 3;
   vertices.push(...a, ...b, ...c, ...d);
   for (let j = 0; j < 4; j++) colors.push(tint.r, tint.g, tint.b);
   list.push(i, i + 1, i + 2, i, i + 2, i + 3);
  };
 const face = into(index);
 // The castle gate twice: its leaves folded back, and shut. They come first and
 // last in the mesh, and the range drawn leaves out one or the other.
 const folded: number[] = [],
  shut: number[] = [],
  // Small parts of the lift entrance, drawn within 300 m of it.
  close: number[] = [];
 function line(a: Point, b: Point) {
  const key = Math.floor(a[0] / 500);
  if (!wires.has(key)) wires.set(key, []);
  wires.get(key)!.push(...a, ...b);
 }
 function nearDeck(x: number, z: number) {
  // Short and long road bridges above the eastern lines.
  return Math.min(
   Math.hypot(x - 1895, z + 1331),
   Math.max(Math.abs(0.921 * (x - 1641) - 0.39 * (z + 1185)), Math.abs(z + 1234) - 50)
  );
 }
 function contact({x, z, y}: Section): Point {
  const h = 4.75 + 1.654 * T.MathUtils.smoothstep(nearDeck(x, z), 8, 85);
  return [x, y + h, z];
 }
 const corner = (p: Section, s: number, h: number): Point => [p.x + s * p.nx, p.y + h, p.z + s * p.nz];
 function span(a: Section, b: Section) {
  hippAbutments(a, b, face);
  line(contact(a), contact(b));
  // Keep both running edges readable where the two sleeper textures
  // overlap at a turnout, including the converging frog.
  if (a.fan && b.fan)
   for (const side of [-1, 1]) {
    const l = (side * 0.7175 - 0.04) / 1.78,
     r = (side * 0.7175 + 0.04) / 1.78;
    face(corner(a, l, 0.012), corner(a, r, 0.012), corner(b, r, 0.012), corner(b, l, 0.012), steel);
   }
  // Each group of three tracks above the road and path shares a slab.
  const common =
   (a.x > 40 && a.x < 78 && a.z < -467 && a.z > -484) || (a.x > 103 && a.x < 116 && a.z < -498 && a.z > -517);
  if (a.deck && b.deck && !common) {
   for (const side of [-1, 1]) {
    face(corner(a, side, -0.04), corner(b, side, -0.04), corner(b, side, -0.68), corner(a, side, -0.68));
    line(corner(a, side, 0.75), corner(b, side, 0.75));
    line(corner(a, side, 0), corner(a, side, 0.75));
   }
   face(corner(a, -1, -0.68), corner(a, 1, -0.68), corner(b, 1, -0.68), corner(b, -1, -0.68), iron);
  }
  blocks.add([a.x, a.z], [b.x, b.z], 2.05);
  // Along a run each span starts at the end just stored.
  if (a !== latest) ends.set(endKey(a.x, a.z), a);
  ends.set(endKey(b.x, b.z), b);
  latest = b;
  if (
   a.shade === undefined &&
   !a.deck &&
   !a.fan &&
   Math.floor(a.d / 42) !== Math.floor(b.d / 42) &&
   nearDeck(a.x, a.z) > 12
  )
   supports.push(a);
 }
 // A battered retaining face, coping and a return into the bank.
 const cap = new T.Color(0xbcb6a5),
  lining = new T.Color(0x726d61),
  earth = new T.Color(0x796f5b);
 type Frame = (u: number, y: number, d: number) => Point;
 function wall(at: Frame, side: number, anchors: number[][], bench = false) {
  const rows = [anchors[0]];
  for (let i = 1; i < anchors.length; i++) {
   const a = anchors[i - 1],
    b = anchors[i],
    steps = Math.ceil(Math.abs(a[0] - b[0]));
   for (let j = 1; j <= steps; j++) rows.push(a.map((v, k) => v + ((b[k] - v) * j) / steps));
  }
  let prev: Point[] = [];
  for (const [d, w, h, back] of rows) {
   const row: Point[] = [],
    base = at(0, 0, d)[1];
   for (const [u, y] of [
    [w, -5],
    [w + 0.2, h - 0.18],
    [w + 0.09, h - 0.18],
    [w + 0.09, h],
    [w + 0.58, h],
    [w + 0.58, h - 0.19]
   ])
    row.push(at(side * u, y, d));
   // Cap the fill at coping height. A high hillside sampled on the
   // return would otherwise drag spikes of gravel up the slope.
   const [x, , z] = at(side * (w + back), 0, d),
    tie = Math.min(h, ground.height(x, z) - base);
   // The fill is linear across each row. Keep its midpoint and both
   // boundaries, without subdividing the two halves again.
   for (const blend of [0.5, 1]) {
    const u = w + 0.58 + (back - 0.58) * blend;
    row.push(at(side * u, (1 - blend) * (h - 0.2) + blend * tie - 0.12 * blend, d));
   }
   row.push(at(side * (w + back), -5, d));
   if (prev.length)
    for (let i = 1; i < row.length; i++) {
     face(prev[i - 1], prev[i], row[i], row[i - 1], i === 1 ? stone : i <= 5 ? cap : earth);
    }
   if (!prev.length || d === rows.at(-1)![0]) face(row[0], row[1], row[7], row[8], stone);
   if (bench) {
    // At the double portal both bores share a floor. A flat apron
    // at the higher track's rim can cover the other track's sleepers.
    const bed = at(0, 0, d),
     level = bed[0] < 0 ? 44.5 + 0.018 * (bed[2] - 122) - base : -0.02;
    const toe = at(side * w, level, d),
     inner = at(0, level, d);
    if (prev.length) face(prev[9], prev[10], toe, inner, lining);
    row.push(inner, toe);
   }
   prev = row;
  }
 }
 // All rail mouths now meet a lined bore.
 function arch(x: number, y: number, z: number, dx: number, dz: number, width: number) {
  const single = width < 3,
   mouth = Math.abs(x + 999) < 3;
  const at: Frame = (u, h, d) => [x + dx * d - dz * u, y + h, z + dz * d + dx * u];
  const crown = mouth ? 9.8 : 8.46,
   outer = width + 1.86;
  for (const side of [-1, 1]) {
   const a = width * side,
    b = (width + 0.65) * side;
   const c = outer * side;
   face(at(a, -4, 0), at(b, -4, 0), at(b, 4, 0), at(a, 4, 0), cap);
   face(at(b, -4, 0.08), at(c, -4, 0.08), at(c, crown, 0.08), at(b, crown, 0.08));
   face(at(c, -4, 0.08), at(c, -4, 6), at(c, crown, 6), at(c, crown, 0.08));
   if (!mouth && !single)
    wall(at, side, [
     [0.15, width, 8.4, 3],
     [-5, width, side < 0 ? 6.8 : 4, 3],
     [-12, 5.5, 0.3, 2]
    ]);
   if (mouth)
    wall(
     at,
     side,
     [
      [0.15, 4.72, 9.1, 3.6],
      [-5, 4.65, 8.7, 4.6],
      [-14, 4.61, 7, 4.9],
      [-24, 4.56, 5.7, 4.8],
      [-33, 4.66, 4.6, 4.5],
      [-43, 5.12, 2.1, 3.5],
      [-50, 6, 0.3, 2.9]
     ],
     true
    );
   if (single && x > -2000 && x < 0)
    wall(at, side, [
     [0.1, 2.8, 7.2, 3],
     [-4, 2.8, 4, 3],
     [-10, 2.8, 1.7, 3],
     [-18, 2.8, 0.35, 2]
    ]);
  }
  face(at(-outer, crown, 0.08), at(outer, crown, 0.08), at(outer, crown, 6), at(-outer, crown, 6), lining);
  face(
   at(-outer, crown - 0.34, -0.1),
   at(outer, crown - 0.34, -0.1),
   at(outer, crown, -0.1),
   at(-outer, crown, -0.1),
   cap
  );
  face(at(-outer, crown, -0.1), at(outer, crown, -0.1), at(outer, crown, 0.1), at(-outer, crown, 0.1), cap);
  for (let i = 0; i < 16; i++) {
   const arc = (j: number, r: number, d: number) =>
    at((width + r) * Math.cos((j * Math.PI) / 16), 4 + (3.25 + r) * Math.sin((j * Math.PI) / 16), d);
   const upper = (j: number) => at((width + 0.65) * Math.cos((j * Math.PI) / 16), crown, 0.08);
   face(arc(i, 0, 0), arc(i, 0.65, 0), arc(i + 1, 0.65, 0), arc(i + 1, 0, 0), i % 2 ? cap : stone);
   face(arc(i, 0.65, 0), arc(i, 0.65, 0.08), arc(i + 1, 0.65, 0.08), arc(i + 1, 0.65, 0), lining);
   face(arc(i, 0.65, 0.08), upper(i), upper(i + 1), arc(i + 1, 0.65, 0.08));
  }
 }
 function finish() {
  group.add(prebarreauTunnel(ground, face));
  lineRailBores(face, arch, iron, lining);
  champreveyres(ground, face, arch, iron, lining);
  lineGibet(face, arch, stone, lining, new T.Color(0x161619), new T.Color(0x7f905f), ground);
  group.add(champCoco(ground, face));
  group.add(vauseyon(ground, face));
  group.add(portRoulant(ground, face));
  serrieresWall(ground, face);
  corbetsPass(face);
  collegialePass(ground, face, into(folded), into(shut));
  meuronPass(ground, face);
  const interiors = [
   // The long Est box reaches across town. Keep the buried lining
   // nearby only; the exposed approaches and portals stay in structures.
   [tunnelEst(g, ground, face), 420],
   [tunnelOuest(ground, face), 550],
   [monruz(g, ground, face), 650],
   [monruzPass(g, ground, face), 350],
   [monruzSlip(g, ground, face), 300],
   [champCocoRamps(ground, face), 400],
   [immobiliere(ground, face), 200],
   [poteauxPass(ground, face), poteauxReach],
   [amandiersPass(ground, face), amandiersReach],
   [puryPass(ground, face), 240],
   [stationPass(ground, face), 200],
   [sablonsPass(ground, face), 200],
   [prebarreauPath(ground, face), 200],
   [universityPass(ground, face), 200],
   [favargePath(ground, face), 200],
   [casseBrasPass(ground, face), 200],
   [poudrieresPass(ground, face), 200],
   [saarsPass(ground, face), 200],
   [mailleferPass(ground, face), 200],
   [bouvierPass(ground, face), 200],
   [hippPass(ground, face), 200],
   [marvalPass(face), 200],
   [ravinesPass(ground, face), 200],
   [martenetPass(ground, face), 1200],
   [sourcePass(ground, face), 200],
   // As far as the opening in the house wall can be made out.
   [usinesPass(face), 1200],
   [chablePass(ground, face), 200],
   [tertrePass(ground, face), 1000],
   [nidRamp(ground, face), 400],
   [falaisesWest(ground, face), 400],
   [serrieresTunnel(g, ground, face), 600],
   [seyon(ground, face), 900],
   [jeanrenaud(ground, face), 300],
   [falaisesPassage(ground, face), 300],
   // As far as the two openings in the houses can be made out.
   [hallesPass(), 1200],
   [chateauEvolePass(ground, face, into(close)), 500],
   [donjonPass(ground, face), donjonReach],
   // As far as its two mouths can be made out: the walls stay open in them.
   [perrierPass(ground, face), 1200]
  ] as const;
  for (const [mesh] of interiors) {
   mesh.geometry.computeBoundingBox();
   group.add(mesh);
  }
  // Approximate skew decks and returns over the passages.
  // Corners follow the outer track axes, with clearance for both kerbs.
  function underpass(corners: number[][], top: number, base: number, dx: number, dz: number) {
   const at = (i: number, h: number): Point => [corners[i][0], h, corners[i][1]];
   const slab = (h: number, tint: T.Color) => face(at(0, h), at(1, h), at(2, h), at(3, h), tint);
   slab(top, iron);
   slab(top - 0.54, dark);
   for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4,
     h = i % 2 ? base : top - 0.54;
    face(at(i, h), at(j, h), at(j, top), at(i, top));
    if (i % 2) {
     // Extend the abutments along the rails until buried in the bank.
     const s = i === 1 ? 1 : -1;
     const back = (k: number, y: number): Point => [corners[k][0] + s * dx, y, corners[k][1] + s * dz];
     face(at(i, top), at(j, top), back(j, top - 0.3), back(i, top - 0.3), lining);
     for (const k of [i, j]) face(at(k, base), at(k, top), back(k, top - 0.3), back(k, base));
    } else {
     line(at(i, top + 0.85), at(j, top + 0.85));
     for (let n = 0; n <= 8; n++) {
      const p = at(i, top),
       q = at(j, top);
      const x = p[0] + (n * (q[0] - p[0])) / 8,
       z = p[2] + (n * (q[2] - p[2])) / 8;
      line([x, top, z], [x, top + 0.85, z]);
     }
    }
   }
  }
  underpass(
   [
    [36, -470],
    [58, -485],
    [84, -481],
    [58, -463]
   ],
   49.08,
   40,
   12,
   -8.3
  );
  underpass(
   [
    [-2.2, -427],
    [1, -428.3],
    [-4.9, -442.8],
    [-8.1, -441.5]
   ],
   48.64,
   42,
   7,
   -4
  );
  underpass(
   [
    [107, -495],
    [111, -497],
    [115.9, -521],
    [111.9, -519]
   ],
   49.48,
   41,
   8,
   -4.5
  );
  underpass(
   [
    [337.7, -610],
    [354, -615.5],
    [360.2, -645.3],
    [345.2, -637]
   ],
   50.12,
   42,
   11,
   -5
  );
  underpass(
   [
    [-1407.6, 454.4],
    [-1398.3, 449.7],
    [-1402.8, 440.7],
    [-1412.1, 445.4]
   ],
   47.14,
   40,
   8,
   -4
  );
  underpass(
   [
    [-1410.6, 446.3],
    [-1399.8, 440.9],
    [-1403.4, 433.7],
    [-1414.2, 439.1]
   ],
   47.69,
   40,
   10,
   -5
  );
  underpass(
   [
    [1176.4, -1018],
    [1188, -1024],
    [1162, -1075],
    [1150.4, -1069]
   ],
   50.19,
   41,
   13,
   -6.5
  );
  underpass(
   [
    [2332, -1707],
    [2342, -1714],
    [2352, -1710],
    [2341, -1702]
   ],
   53.04,
   42,
   10,
   -6.5
  );
  // Passage des Deurres, under the track and the ground beside it, where
  // the map holds its floor.
  if (openPassage(g, 58442143))
   underpass(
    [
     [-2241.5, 543.3],
     [-2238.8, 541.6],
     [-2244.8, 531.8],
     [-2247.5, 533.5]
    ],
    80.25,
    76.5,
    2.5,
    -1.5
   );
  // Passerelle du Millénaire. The mapped link includes the landings.
  // Approximate the glass parapet by its metal rails and fine uprights.
  const walk: Frame = (u, h, d) => [
   1079.83 + 39.65 * d + 0.451 * u,
   48.2 - 2.4 * d + h,
   -925.55 - 20.02 * d + 0.893 * u
  ];
  for (const y of [0, -0.56])
   face(walk(-2.2, y, 0), walk(2.2, y, 0), walk(2.2, y, 1), walk(-2.2, y, 1), y ? iron : cap);
  for (const s of [-2.2, 2.2]) {
   face(walk(s, 0, 0), walk(s, -0.56, 0), walk(s, -0.56, 1), walk(s, 0, 1), steel);
   line(walk(s, 1.2, 0), walk(s, 1.2, 1));
   for (let j = 0; j <= 22; j++) line(walk(s, 0, j / 22), walk(s, 1.2, j / 22));
  }
  for (const [a, b] of [
   [0, 0.13],
   [1, 0.89]
  ]) {
   face(walk(-2.2, -0.55, b), walk(2.2, -0.55, b), walk(2.2, -16, b), walk(-2.2, -16, b));
   for (const u of [-2.2, 2.2]) face(walk(u, -0.55, a), walk(u, -0.55, b), walk(u, -16, b), walk(u, -16, a));
  }
  // The east footpath continues on a shelf above the road cut.
  const shelf = [
   [1116, -943],
   [1116.75, -953.4],
   [1118.4, -958],
   [1122, -962]
  ];
  for (let i = 1; i < shelf.length; i++) {
   const edge = (n: number, dx: number, y: number): Point => [shelf[n][0] + dx, y, shelf[n][1]];
   const [a, b] = [shelf[i - 1], shelf[i]].map(([, z]) => bellerocheLanding(z));
   face(edge(i - 1, 0, 32), edge(i, 0, 32), edge(i, 0, b), edge(i - 1, 0, a));
   face(edge(i - 1, 0, a), edge(i, 0, b), edge(i, 5, b), edge(i - 1, 5, a), cap);
  }
  // Retain both sides of the lower line under the short road span.
  const cut: Frame = (u, h, d) => [
   1895.08 + 0.931 * d + 0.364 * u,
   35.63 + h + Math.max(-0.032 * d, 0.015 * d),
   -1330.52 - 0.364 * d + 0.931 * u
  ];
  for (const s of [-1, 1])
   wall(
    cut,
    s,
    [
     [-56, 5.2, 0.5, 2],
     [-43, 3.2, 3.5, 4.2],
     [-24, 2.84, 4.7, 4.5],
     [-8, 2.75, 5.5, 4.5],
     [0, 2.7, 5.95, 4.4],
     [9, 2.75, 5.25, 4.5],
     [27, 2.8, 5.7, 4.4],
     [45, 3.2, 4.1, 4.5],
     [60, 5.5, 0.6, 2]
    ],
    true
   );
  for (const {id, points} of g.railFeatures ?? []) {
   const [x, z] = points[0],
    [u, v] = points.at(-1)!;
   const a = ends.get(endKey(x, z)),
    b = ends.get(endKey(u, v));
   if (id === muletsBox && a && b) {
    // Approximate clear opening. The continuous bed supplies the floor.
    const edge = (p: Section, s: number, h: number): Point => [p.x + s * 0.226, p.y + h, p.z + s * 0.974];
    for (const side of [-1, 1]) {
     const l = side * 2.5,
      r = side * 3;
     face(edge(a, r, -1), edge(a, r, 6), edge(b, r, 6), edge(b, r, -1));
     face(edge(a, l, -1), edge(a, l, 5.5), edge(b, l, 5.5), edge(b, l, -1), iron);
     for (const p of [a, b]) face(edge(p, l, -1), edge(p, l, 5.5), edge(p, r, 5.5), edge(p, r, -1));
     for (const [p, dir] of [
      [a, -1],
      [b, 1]
     ] as const) {
      const wing: Frame = (w, h, d) => [
       p.x + 0.964 * d * dir + 0.265 * w,
       p.y + h - 0.03 * d * dir,
       p.z - 0.265 * d * dir + 0.964 * w
      ];
      wall(wing, side, [
       [-0.12, 2.64, 5.72, 1],
       [4, 3.1, 4.3, 2],
       [12, 3.66, 2.65, 2.5],
       [21, 4.25, 1.55, 2.3],
       [31, 5.25, 0.2, 1.5]
      ]);
     }
    }
    for (const p of [a, b]) face(edge(p, -3, 5.5), edge(p, -3, 6), edge(p, 3, 6), edge(p, 3, 5.5));
    face(edge(a, -3, 6), edge(a, 3, 6), edge(b, 3, 6), edge(b, -3, 6));
    face(edge(a, -2.5, 5.5), edge(a, 2.5, 5.5), edge(b, 2.5, 5.5), edge(b, -2.5, 5.5), dark);
    for (const p of [a, b]) {
     const lip = p === a ? -0.24 : 0.24;
     const point = (u: number, h: number): Point => [p.x + u * 0.226 + lip, p.y + h, p.z + u * 0.974];
     face(point(-3.18, 5.68), point(-3.18, 6.2), point(3.18, 6.2), point(3.18, 5.68), cap);
     face(point(-3.18, 6.2), point(3.18, 6.2), edge(p, 3, 6), edge(p, -3, 6), cap);
    }
   }
   if ((id === 32030604 || id === 37214847) && a && b) {
    line(contact(a), contact(b));
    // Two cantilevers on the outside parapets of the existing viaduct.
    const length = Math.hypot(u - x, v - z);
    for (const t of [1 / 3, 2 / 3]) {
     const px = x + (u - x) * t,
      pz = z + (v - z) * t;
     const mx = px + ((v - z) * 2.26) / length,
      mz = pz - ((u - x) * 2.26) / length;
     line([mx, 46.7, mz], [mx, 54.3, mz]);
     line([mx, 54.3, mz], [px, 53.399, pz]);
    }
   }
  }
  for (const r of g.roads) {
   if (hiddenTunnel(r)) continue;
   const w = /foot|steps|path/.test(r.kind) ? 1.6 : /primary|motorway/.test(r.kind) ? 6 : 4;
   for (let i = 1; i < r.points.length; i++) blocks.add(r.points[i - 1], r.points[i], w);
  }
  function canStand(x: number, z: number, y: number) {
   const h = ground.height(x, z);
   return !blocks.blocked(x, z) && h < y - 3 && h > y - 12;
  }
  function pole(x: number, z: number, y: number) {
   // The catenary mast on the Grise-Pierre span bears on its deck.
   const h = Math.abs(x + 1405) < 9 && Math.abs(z - 448) < 9 ? 47.14 : ground.height(x, z);
   line([x, h, z], [x, y, z]);
   line([x + 0.13, h, z], [x + 0.13, y, z]);
  }
  for (const p of supports)
   for (const side of [1, -1]) {
    const [x, , z] = corner(p, side * 1.82, 0),
     wire = contact(p),
     y = wire[1] + 0.9;
    if (!canStand(x, z, y + 0.24)) continue;
    pole(x, z, y + 0.24);
    line([x, y, z], [p.x, y, p.z]);
    line([x, y - 1.2, z], [p.x, y, p.z]);
    line([p.x, y, p.z], wire);
    break;
   }
  const c = Math.cos(stationAngle),
   s = Math.sin(stationAngle);
  const fan = Array.from(ends.values()).filter(p => p.fan);
  for (const side of [-1, 1])
   for (const u of [126, 165, 204, 243]) {
    const axes = fan.filter(p => Math.abs(c * (p.x - 540) - s * (p.z + 694) - side * u) < 1.55);
    if (!axes.length) continue;
    const vs = axes.map(p => s * (p.x - 540) + c * (p.z + 694));
    const at = (v: number, h: number): Point => [540 + side * u * c + v * s, h, -694 - side * u * s + v * c];
    const cross: Point[] = [];
    for (const dir of [-1, 1]) {
     const edge = dir < 0 ? Math.min(...vs) : Math.max(...vs);
     for (let d = 2.6; d < 16; d += 0.45) {
      const p = at(edge + dir * d, 57.8);
      if (canStand(p[0], p[2], 58)) {
       cross.push(p);
       break;
      }
     }
    }
    if (cross.length !== 2) continue;
    for (const [x, , z] of cross) pole(x, z, 58.5);
    line(cross[0], cross[1]);
    const [a, b] = cross;
    line([a[0], 58.45, a[2]], [b[0], 58.45, b[2]]);
    const count = Math.ceil(Math.hypot(b[0] - a[0], b[2] - a[2]) / 2);
    for (let i = 1; i < count; i++) {
     const x = a[0] + ((b[0] - a[0]) * i) / count,
      z = a[2] + ((b[2] - a[2]) * i) / count;
     line([x, 57.8, z], [x, 58.45, z]);
    }
    axes.forEach((p, i) => line(at(vs[i], 57.8), at(vs[i], p.y + 6.404)));
   }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  geo.setAttribute('color', new T.BufferAttribute(packColors(new Float32Array(colors)), 3, true));
  // All of them for the normals, then the near parts as a mesh of their own.
  geo.setIndex(folded.concat(index, shut, close));
  smoothNormals(geo);
  geo.setIndex(folded.concat(index, shut));
  const small = new T.BufferGeometry();
  for (const name of ['position', 'color', 'normal']) small.setAttribute(name, geo.getAttribute(name));
  small.setIndex(close);
  small.boundingBox = new T.Box3();
  for (const i of close) small.boundingBox.expandByPoint(new T.Vector3().fromArray(vertices, i * 3));
  small.boundingSphere = small.boundingBox.getBoundingSphere(new T.Sphere());
  const masonry = new T.MeshStandardMaterial({vertexColors: true, side: T.DoubleSide});
  masonry.onBeforeCompile = shader => {
   shader.uniforms.uEvening = buildingNight;
   const varying = 'varying vec3 railStone;\n';
   shader.vertexShader =
    varying + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nrailStone=position;');
   shader.fragmentShader =
    groundCover +
    evoleRock +
    varying +
    'uniform float uEvening;\n' +
    shader.fragmentShader
     .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + collegialeGlow)
     .replace(
      '#include <color_fragment>',
      `
    #include <color_fragment>
    ${evoleStone}if(vColor.g>vColor.r*1.2 && railStone.x < -2000.){
     diffuseColor.rgb=turf(diffuseColor.rgb,railStone.xz,length(fwidth(railStone.xz)),0.);
    }else if(vColor.r>.23 && abs(normalize(cross(dFdx(railStone),dFdy(railStone))).y)<.6){
     float row=railStone.y/.37, col=dot(railStone.xz,vec2(.91,.47))+mod(floor(row),2.)*.5;
     vec2 cell=vec2(col,row),seam=abs(fract(cell+.5)-.5);
     float shade=fract(52.982*fract(dot(floor(cell),vec2(.06711,.00584))));
     float detail=1.-smoothstep(.08,.55,length(fwidth(railStone)));
     diffuseColor.rgb*=1.+detail*(.22*(shade-.5)-.36*(1.-smoothstep(.01,.085,min(seam.x*2.,seam.y))));
    }else if(vColor.r>.07 && vColor.r<.2){
     float grain=fract(52.982*fract(dot(floor(railStone.xz*12.),vec2(.06711,.00584))));
     diffuseColor.rgb*=1.+.46*(grain-.5)*(1.-smoothstep(.05,.3,length(fwidth(railStone))));
    }`
     );
  };
  const structures = new T.Mesh(geo, masonry);
  structures.name = 'Railway bridges and portals';
  group.add(structures);
  const entrance = new T.Mesh(small, masonry);
  entrance.name = 'Lift entrance';
  group.add(entrance);
  const material = new T.LineBasicMaterial({color: 0x383a38, transparent: true, opacity: 0.68, depthWrite: false});
  const chunks = Array.from(wires.values(), positions => {
   const geo = new T.BufferGeometry();
   geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
   geo.computeBoundingBox();
   const mesh = new T.LineSegments(geo, material);
   mesh.name = 'Railway contact lines';
   group.add(mesh);
   return mesh;
  });
  return (eye: T.Vector3) => {
   for (const [mesh, distance] of interiors) mesh.visible = mesh.geometry.boundingBox!.distanceToPoint(eye) < distance;
   const away = collegialeShut(eye);
   geo.setDrawRange(away ? folded.length : 0, index.length + (away ? shut : folded).length);
   entrance.visible = small.boundingBox!.distanceToPoint(eye) < 300;
   for (const mesh of chunks) mesh.visible = mesh.geometry.boundingBox!.distanceToPoint(eye) < 420;
  };
 }
 return {group, span, finish};
}

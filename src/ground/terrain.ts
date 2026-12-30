import {courtFinish, courtyardDetail} from './courtyards';
import * as THREE from 'three';
import {packColors, smoothNormals} from '../rendering/vertexStorage';
import {stripOrder, trimTerrain} from './terrainRange';
import type {CameraGround} from './cameraGround';
import {
 bellerocheLanding,
 cutPositions,
 cutting,
 eastCut,
 hiddenTunnel,
 prebarreau,
 railBeds,
 railCut,
 roadOffsets
} from '../roads/rail';
import {trackSquare} from './chansonsTrack';
import {hasGrade, refineCell} from './streetGrades';
import {fineAreas, gradedGround, groundCuts, rimGaps} from './groundCuts';
import {railDetails} from '../roads/railDetails';
import {railOpenings, railCrown} from '../roads/railBores';
import {cocoCut, gradeCoco} from '../roads/champCoco';
import {estCells, estCut, gradeEst} from '../roads/tunnelEst';
import {gradeRamps, rampCut} from '../roads/champCocoRamps';
import {immobiliereCut, immobilierePath} from '../roads/immobiliere';
import {hallesPassGround} from '../roads/hallesPass';
import {donjonGround, donjonRim} from '../roads/donjonPass';
import {amandiersOpening} from '../roads/amandiersPass';
import {croixPath} from '../places/croixLevels';
import {puryOpening, puryPath, puryPaths} from '../roads/puryPass';
import {stationOpening} from '../roads/stationPass';
import {sablonsCut, sablonsGrade, sablonsJoin, sablonsPath} from '../roads/sablonsPass';
import {prebarreauPathCut, prebarreauPathGrade, prebarreauPathSkip} from '../roads/prebarreauPath';
import {ecluseCut} from '../moving/ecluseRoute';
import {gradeUniversity, universityOpening, universityPath} from '../roads/universityPass';
import {favargeCut} from '../roads/favargePath';
import {cadollesWall} from '../roads/cadolles';
import {casseBrasCut, casseBrasJoin, casseBrasPath} from '../roads/casseBrasPass';
import {poudrieresCut} from '../roads/poudrieresPass';
import {saarsCut, saarsCycle} from '../roads/saarsPass';
import {mailleferCut, mailleferSteps} from '../roads/mailleferPass';
import {bouvierCells, bouvierCut, bouvierPath} from '../roads/bouvierPass';
import {hippBridge, hippCut, hippPath} from '../roads/hippPass';
import {walkRim} from '../roads/raisedWalks';
import {ravinesOpening, ravinesPath} from '../roads/ravinesPass';
import {martenetOpening, martenetPath} from '../roads/martenetPass';
import {sourceOpening, sourcePath} from '../roads/sourcePass';
import {usinesPassGround} from '../roads/usinesPass';
import {chableCut} from '../roads/chablePass';
import {chateauEvoleGround, chateauEvolePath, evoleCliff, evoleRock} from '../roads/chateauEvolePass';
import {tertreBank, tertreOpening, tertrePath, tertreTail} from '../roads/tertrePass';
import {gradeSerrieres, serrieresCut} from '../roads/serrieresTunnel';
import {seyonBanks, seyonCut} from '../roads/seyon';
import {gradeJeanrenaud, jeanrenaudCells, jeanrenaudCut, jeanrenaudPath} from '../roads/jeanrenaud';
import {falaisesCut, falaisesPatch} from '../roads/falaisesPassage';
import {gibetOpening} from '../roads/gibet';
import {champOpening} from '../roads/champreveyres';
import {vauseyonOpening, viaductBank} from '../roads/vauseyon';
import {roulantOpening} from '../roads/portRoulant';
import {perrierGround} from '../roads/perrierPass';
import {ouestOpening} from '../roads/tunnelOuest';
import {monruzBank, monruzOpening} from '../roads/monruz';
import {passOpening, passRibbon} from '../roads/monruzPass';
import {slipBank, slipOpening} from '../roads/monruzSlip';
import {nidOpening} from '../roads/nidRamp';
import {falaisesOpening as westOpening} from '../roads/falaisesWest';
import {network, type Audit} from '../roads/network';
import {cerniaFine, cerniaLift} from '../roads/cerniaPath';
import {pathStyle} from '../roads/paths';
import {materHautGap, materHautPath} from '../roads/materHautPath';
import {nearbyPavements} from '../roads/pavements';
import {streetFurniture} from '../roads/streetFurniture';
import {litGround} from '../rendering/cityLight';
import {groundCover, rives, vegetatedGround} from './green';
import {greenMask, type Planting} from './greenMask';
import {asphaltFinish} from '../places/shared/ground';
import {crossingUniform, crossingPaint} from '../roads/crossings';
import {inside} from '../data/geography';
import {centreImagery, cityImagery, cityPhoto} from './centreImagery';
import {sampleHeight, type Geography, type TerrainGrid} from '../data/geography';
export function createTerrain(g: Geography, ground: CameraGround, plants: Planting, wake: () => void) {
 const group = new THREE.Group();
 const districts = new Map<TerrainGrid, THREE.BufferGeometry>();
 const texture = cityImagery();
 const material = new THREE.MeshStandardMaterial({map: texture, roughness: 1});
 const centre = centreImagery();
 const evole = cityPhoto('/data/evole.webp');
 const rochette = cityPhoto('/data/rochette.webp');
 const gare = cityPhoto('/data/gare.jpg');
 const cover = greenMask(g, plants);
 const detail = courtyardDetail(ground, wake, cover, g, group);
 // Four 1 m cells per byte in the green strip below the centre maps.
 // The shore occupies the columns to their right. Keep either load optional.
 const districtReady = {value: false};
 fetch('/data/district-courts.bin')
  .then(response => {
   if (!response.ok) throw Error();
   return response.arrayBuffer();
  })
  .then(buffer => {
   const {data, width} = cover.image;
   if (!data || buffer.byteLength !== 1200 * 140) throw Error();
   const bytes = new Uint8Array(buffer);
   for (let row = 0; row < 140; row++)
    for (let x = 0; x < 1200; x++) data[2 * ((1200 + row) * width + x) + 1] = bytes[row * 1200 + x];
   cover.needsUpdate = true;
   districtReady.value = true;
   wake();
  })
  .catch(() => console.warn('District courtyards unavailable'));
 // onBeforeCompile uniforms aren't enumerable on MeshStandardMaterial.
 group.userData.groundCover = cover;
 const openings =
  railOpenings +
  gibetOpening +
  champOpening +
  vauseyonOpening +
  roulantOpening() +
  ouestOpening() +
  monruzOpening() +
  passOpening() +
  slipOpening() +
  nidOpening +
  westOpening +
  stationOpening +
  ravinesOpening +
  martenetOpening +
  sourceOpening +
  amandiersOpening +
  usinesPassGround +
  tertreOpening +
  puryOpening +
  hallesPassGround +
  chateauEvoleGround +
  donjonGround +
  perrierGround +
  universityOpening;
 // The contact shading pass draws the ground with this material in place of
 // its own, which would close every opening again with a lid.
 const contact = new THREE.MeshNormalMaterial({blending: THREE.NoBlending});
 contact.allowOverride = false;
 contact.onBeforeCompile = s => {
  const varyings = 'varying float courtHeight; varying vec2 metres;\n';
  s.vertexShader =
   varyings +
   s.vertexShader.replace(
    '#include <begin_vertex>',
    '#include <begin_vertex>\nmetres=position.xz;courtHeight=position.y;'
   );
  s.fragmentShader =
   varyings +
   s.fragmentShader.replace('#include <clipping_planes_fragment>', openings + '\n#include <clipping_planes_fragment>');
 };
 function finish(surface: THREE.MeshStandardMaterial, photos: string) {
  surface.onBeforeCompile = s => {
   s.uniforms.courtReady = detail.ready;
   s.uniforms.districtReady = districtReady;
   s.uniforms.cover = {value: cover};
   s.uniforms.gare = {value: gare};
   s.uniforms.evole = {value: evole};
   s.uniforms.rochette = {value: rochette};
   s.uniforms.centre = {value: centre};
   // District UVs are cropped. Use survey positions and normals for
   // continuous world-scale detail across all terrain tile boundaries.
   const varyings = 'varying float bank,courtHeight; varying vec2 metres;\n';
   s.vertexShader =
    varyings +
    s.vertexShader
     .replace('#include <uv_vertex>', 'vMapUv=(mapTransform*vec3(position.x/6000.+.5,.5-position.z/5000.,1)).xy;')
     .replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\nmetres=position.xz;courtHeight=position.y;bank=1.-smoothstep(.72,.98,normal.y);'
     );
   s.fragmentShader =
    groundCover +
    evoleRock +
    rives +
    varyings +
    'uniform bool courtReady,districtReady;uniform sampler2D cover,centre,gare,evole,rochette;\n' +
    s.fragmentShader.replace(
     '#include <map_fragment>',
     openings + '\n#include <map_fragment>\n' + photos + vegetatedGround + courtFinish + '\n' + evoleCliff
    );
  };
  litGround(surface);
 }
 finish(
  material,
  `
   vec2 cityUV=(vMapUv*vec2(6000.,5000.)-vec2(2700.,2100.))/vec2(1400.,800.);
   vec2 edge=min(cityUV,1.-cityUV)*vec2(1400.,800.);
   diffuseColor.rgb=mix(diffuseColor.rgb,texture2D(centre,cityUV).rgb,smoothstep(0.,28.,min(edge.x,edge.y)));
   vec2 railUV=(vMapUv*vec2(6000.,5000.)-vec2(3400.,3050.))/vec2(320.,300.);
   vec2 railEdge=min(railUV,1.-railUV);
   diffuseColor.rgb=mix(diffuseColor.rgb,texture2D(gare,railUV).rgb,smoothstep(0.,.08,min(railEdge.x,railEdge.y)));
   vec2 local=vMapUv*vec2(6000.,5000.)-vec2(3000.,2500.);
   vec2 eu=(local-vec2(-920.,-310.))/110.,ru=(local-vec2(350.,510.))/vec2(120.,110.);
   vec2 ee=min(eu,1.-eu),re=min(ru,1.-ru);
   diffuseColor.rgb=mix(diffuseColor.rgb,texture2D(evole,eu).rgb,smoothstep(0.,.08,min(ee.x,ee.y)));
   diffuseColor.rgb=mix(diffuseColor.rgb,texture2D(rochette,ru).rgb,smoothstep(0.,.08,min(re.x,re.y)));
  `
 );
 material.customProgramCacheKey = () => 'central-ortho';
 function grid(t: TerrainGrid, core: boolean, surface = material) {
  // Fill the final horizontal grid directly. Preserve the centred plane's
  // Float32 rounding before translation, including at shared district edges.
  if (t === g.terrain) jeanrenaudCells(refineCell);
  if (t === g.terrain) bouvierCells(refineCell);
  if (t === g.terrain) estCells(refineCell);
  const cuts = t === g.terrain ? groundCuts(g) : [];
  const quay = 'name' in t && t.name === 'serrieres';
  const gorge = 'name' in t && t.name === 'vauseyon';
  if (t === g.coreTerrain) gradeCoco(t);
  if (t === g.coreTerrain) gradeRamps(t);
  if (t === g.coreTerrain) sablonsGrade(t);
  if (t === g.coreTerrain) prebarreauPathGrade(t);
  if (t === g.coreTerrain) gradeUniversity(t);
  const geo = new THREE.BufferGeometry(),
   size = t.columns * t.rows;
  // The railway cuttings are separate grids, the other inserts part of this one.
  const gaps = core || cuts.length ? [] : rimGaps(t, ground);
  const start = cuts.reduce((n, c) => n + c.columns * c.rows, size);
  const count = start + gaps.length / 3 + (cuts.length && 3000);
  const dx = t.width / (t.columns - 1),
   dz = t.depth / (t.rows - 1);
  const xyz = new Float32Array(count * 3);
  geo.setAttribute('position', new THREE.BufferAttribute(xyz, 3));
  for (let i = 0; i < size; i++) {
   const x = Math.fround((i % t.columns) * dx - t.width / 2) + t.minX + t.width / 2;
   const z = Math.fround(Math.floor(i / t.columns) * dz - t.depth / 2) + t.minZ + t.depth / 2;
   const height = core
    ? sampleHeight(g, x, z, true)
    : t.waterMask?.[i]
      ? Math.min(t.heights[i] - 429, -0.7)
      : t.heights[i] - 429;
   xyz[3 * i] = x;
   xyz[3 * i + 1] = core ? viaductBank(x, z, railCrown(x, z, height)) : height;
   xyz[3 * i + 2] = z;
  }
  if (quay) gradeJeanrenaud(xyz);
  if (t === g.terrain) monruzBank(xyz);
  if (t === g.coreTerrain) donjonRim(xyz);
  if (t === g.terrain) slipBank(xyz);
  ground.add(t, xyz);
  const insets = core ? [g.hill] : cuts.length ? fineAreas(g) : [];
  const Index = count > 65535 ? Uint32Array : Uint16Array;
  const faces = new Index(6 * ((t.columns - 1) * (t.rows - 1) + count - size));
  let used = 0;
  function triangle(a: number, b: number, d: number) {
   const x = (xyz[3 * a] + xyz[3 * b] + xyz[3 * d]) / 3,
    z = (xyz[3 * a + 2] + xyz[3 * b + 2] + xyz[3 * d + 2]) / 3;
   if ((cuts.length && hasGrade(x, z)) || insets.some(c => c && inside(c, x, z))) return;
   faces[used++] = a;
   faces[used++] = b;
   faces[used++] = d;
  }
  // Replace five 4 m cells at each mouth with the arch and its spandrels.
  const mouths = t === g.coreTerrain ? prebarreau : [];
  for (let row = 0; row < t.rows - 1; row++) {
   const opening = mouths.find(([, , , sign, , front]) => t.minZ + row * dz === Math.min(front, front - sign * dz));
   const skip = opening ? (opening[4] - t.minX) / dx : -1;
   for (let col = 0; col < t.columns - 1; col++) {
    if (col === skip) col += 5;
    if (quay && jeanrenaudCut(t.minX + col * dx, t.minZ + row * dz)) continue;
    if (gorge && casseBrasCut(t.minX + col * dx, t.minZ + row * dz)) continue;
    if (gorge && poudrieresCut(t.minX + col * dx, t.minZ + row * dz)) continue;
    if (t === g.terrain && hippCut(t.minX + col * dx, t.minZ + row * dz)) continue;
    if (t === g.coreTerrain && cocoCut(t.minX + col * dx, t.minZ + row * dz)) continue;
    if (t === g.coreTerrain && rampCut(t.minX + col * dx, t.minZ + row * dz)) continue;
    if (t === g.coreTerrain && immobiliereCut(t.minX + col * dx, t.minZ + row * dz)) continue;
    if (t === g.coreTerrain && sablonsCut(t.minX + col * dx, t.minZ + row * dz)) continue;
    if (t === g.coreTerrain && prebarreauPathCut(t.minX + col * dx, t.minZ + row * dz)) continue;
    if (t === g.coreTerrain && ecluseCut(t.minX + col * dx, t.minZ + row * dz)) continue;
    const a = row * t.columns + col,
     b = a + t.columns;
    triangle(a, b, a + 1);
    triangle(b, b + 1, a + 1);
   }
  }
  // Append to the same buffers and draw tiles as the surrounding terrain.
  let first = size;
  for (const cut of cuts) {
   const {columns, rows} = cut;
   const points = cutPositions(cut, ground);
   if (cut.open && cut.minX > 1900) monruzBank(points);
   const nearA5 = cut.open && cut.minZ >= 990 && cut.minZ <= 1290 && cut.minX < -1850;
   if (nearA5) gradeSerrieres(points);
   if (cut.open) seyonBanks(points);
   const quayEast = cut.open && cut.minZ === 990 && cut.minX <= -1850;
   if (quayEast) gradeJeanrenaud(points);
   const nid = cut.open && cut.minZ >= -790 && cut.minZ <= -730 && cut.minX <= 1910 && cut.minX + cut.width >= 1850;
   if (nid) gradeEst(points);
   const portal = (i: number, w = 1, h = 1) =>
    (cut.open && (cut.minZ === -1810 || cut.minZ === -1790) && favargeCut(xyz[3 * i], xyz[3 * i + 2], w, h)) ||
    (cut.open && cut.minZ >= -770 && cut.minZ <= -710 && saarsCut(xyz[3 * i], xyz[3 * i + 2], w, h)) ||
    (cut.open && cut.minZ >= 690 && cut.minZ <= 710 && mailleferCut(xyz[3 * i], xyz[3 * i + 2], w, h)) ||
    (cut.open && bouvierCut(xyz[3 * i], xyz[3 * i + 2], w, h)) ||
    (cut.open && cut.minZ >= -1970 && cut.minZ <= -1950 && chableCut(xyz[3 * i], xyz[3 * i + 2], w, h)) ||
    (nid && estCut(xyz[3 * i], xyz[3 * i + 2], w, h)) ||
    (nearA5 && serrieresCut(xyz[3 * i], xyz[3 * i + 2], w, h)) ||
    (quayEast && jeanrenaudCut(xyz[3 * i], xyz[3 * i + 2], w, h)) ||
    (cut.minX === falaisesPatch.minX &&
     cut.minZ === falaisesPatch.minZ &&
     falaisesCut(xyz[3 * i], xyz[3 * i + 2], w, h));
   xyz.set(points, first * 3);
   if (!cut.open)
    gaps.push(
     ...rimGaps(
      {...cut, heights: Array.from({length: columns * rows}, (_, i) => 429 + points[3 * i + 1])},
      ground,
      cut.shared
     )
    );
   // Along graded streets, one pair of triangles covers each rectangle that
   // is flat to within 8 cm, inside a 20 m square, or 3 mm under a railway.
   const flat = (a: number, w: number, h: number) => {
    if (portal(a, w, h)) return;
    if (seyonCut(xyz[3 * a], xyz[3 * a + 2], (w * cut.width) / (columns - 1), (h * cut.depth) / (rows - 1)))
     return false;
    const o = 3 * a + 1,
     down = 3 * columns,
     p = xyz[o],
     q = xyz[o + 3 * w],
     r = xyz[o + h * down],
     s = xyz[o + 3 * w + h * down],
     loose = trackSquare(xyz[o - 1] + 1, xyz[o + 1] + 1) ? 0.003 : 0.08;
    // Start with the far side, where a rectangle that grew stops being flat.
    for (let j = h; j >= 0; j--) {
     // The next run merges its side of a shared edge on its own.
     const v = j / h,
      k = a - first + j * columns,
      border = !(((k / columns) | 0) % (rows - 1));
     for (let i = 0; i <= w; i++) {
      const u = i / w,
       limit = border || !(((k + i) % columns) % (columns - 1)) ? 0.003 : loose,
       y = u + v < 1 ? p + u * (q - p) + v * (r - p) : s + (1 - u) * (r - s) + (1 - v) * (q - s);
      if (Math.abs(y - xyz[o + 3 * i + j * down]) > limit) return;
     }
    }
    // Between its points, the ground differs most where the new diagonal
    // crosses the lines of the old squares. Paths lie 10 cm above it.
    const near = (t: number, x: number, z: number, x2: number, z2: number, m: number) =>
     Math.abs(r + t * (q - r) - xyz[o + 3 * x + z * down] * (1 - m) - xyz[o + 3 * x2 + z2 * down] * m) <= loose;
    for (let i = 1; i < w; i++) {
     const z = h - (i * h) / w,
      n = Math.min(h - 1, z | 0);
     if (!near(i / w, i, n, i, n + 1, z - n)) return;
    }
    for (let j = 1; j < h; j++) {
     const x = w - (j * w) / h,
      n = Math.min(w - 1, x | 0);
     if (!near(1 - j / h, n, j, n + 1, j, x - n)) return;
    }
    for (let c = Math.min(w, h) + 1; c < Math.max(w, h); c++) {
     const t = (c - h) / (w - h),
      n = Math.min(w - 1, (t * w) | 0);
     if (!near(t, n, c - n, n + 1, c - n - 1, t * w - n)) return;
    }
    return true;
   };
   const done = new Uint8Array(rows * columns),
    merged: number[][] = [];
   for (let j = 0; j < rows - 1; j++)
    for (let i = 0; i < columns - 1; i++) {
     const k = i + j * columns,
      a = first + k;
     if (done[k] || portal(a)) continue;
     if (cut.open && seyonCut(xyz[3 * a], xyz[3 * a + 2])) continue;
     let w = 1,
      h = 1;
     if (cut.open) {
      while ((i + w) % 7 && !done[k + w] && flat(a, w + 1, 1)) w++;
      while (j + h < rows - 1 && flat(a, w, h + 1)) h++;
      for (let n = 0; n < h; n++) done.fill(1, k + n * columns, k + n * columns + w);
     }
     const b = a + h * columns;
     faces[used++] = a;
     faces[used++] = b;
     faces[used++] = a + w;
     faces[used++] = b;
     faces[used++] = b + w;
     faces[used++] = a + w;
     if (w > 1) merged.push([a, 1, w], [b, 1, w]);
     if (h > 1) merged.push([a, columns, h], [a + w, columns, h]);
    }
   // Bring the points along each merged side onto its line, so that smaller
   // neighbours meet it without a crack. A line can end on another one.
   for (let n = 0; n < 12; n++)
    for (const [a, step, count] of merged) {
     const y = xyz[3 * a + 1],
      rise = (xyz[3 * (a + step * count) + 1] - y) / count;
     for (let i = 1; i < count; i++) xyz[3 * (a + step * i) + 1] = y + i * rise;
    }
   ground.add(cut, xyz.subarray(first * 3, (first += rows * columns) * 3));
  }
  xyz.set(gaps, start * 3);
  for (let a = start, end = a + gaps.length / 3; a < end; a += 4)
   for (const i of [0, 2, 3, 0, 3, 1]) faces[used++] = a + i;
  // Only the insets need these, for their street masks. The shader works the
  // same values out for the photographs.
  if (core) {
   const uv = new THREE.Float32BufferAttribute(count * 2, 2);
   geo.setAttribute('uv', uv);
   for (let i = 0; i < count; i++) uv.setXY(i, (xyz[3 * i] + 3000) / 6000, 1 - (xyz[3 * i + 2] + 2500) / 5000);
  }
  geo.setIndex(new THREE.BufferAttribute(faces.slice(0, used), 1));
  smoothNormals(geo);
  // Lit like the ground above and below them.
  for (let i = start; i < count; i++) geo.attributes.normal.setXYZ(i, 0, 1, 0);
  if (t !== g.terrain) districts.set(t, geo);
  if (districts.has(t) && t !== g.coreTerrain) {
   const mesh = new THREE.Mesh(geo, surface);
   mesh.userData.contactNormals = contact;
   mesh.receiveShadow = true;
   trimTerrain(mesh);
   group.add(mesh);
   return;
  }
  // Give each outer tile its own vertices, so that 16-bit indices are
  // enough. The normals already match at every edge. In the centre the
  // street sheets share the vertices, so only the bounds differ there.
  // Outer tiles fill from west to east in narrow strips: most views look up
  // the slope, and trimTerrain then leaves out the strips on either side.
  const strips = core ? 1 : 25,
   columns = core ? 5 : 100;
  const slices = Array.from({length: columns * 4}, () => [] as number[]);
  for (let i = 0; i < used; i += 3) {
   const a = faces[i];
   // The first corner is always on the west side, so x stays in range.
   const x = (((xyz[3 * a] - t.minX) * columns) / t.width) | 0;
   const z = Math.min(3, (((xyz[3 * a + 2] - t.minZ) * 4) / t.depth) | 0);
   slices[x + z * columns].push(a, faces[i + 1], faces[i + 2]);
  }
  const at = new Uint32Array(count);
  for (let tileIndex = 0; slices.length; tileIndex++) {
   // The western shore has many more surveyed points than the lake beside it.
   // Share the first 50 strips of that row unequally so both tiles fit 16-bit
   // indices, keeping triangle order, normals and the number of draws intact.
   const width = !core && tileIndex === 8 ? 19 : !core && tileIndex === 9 ? 31 : strips;
   const indices = slices.splice(0, width).flat();
   if (!indices.length) continue;
   const tile = new THREE.BufferGeometry(),
    own: number[] = [];
   tile.setIndex(indices.map(i => (at[i] ||= own.push(i)) - 1));
   for (const i of own) at[i] = 0;
   for (const [key, {array, itemSize: n, normalized}] of Object.entries(geo.attributes)) {
    const copy = array.slice(0, own.length * n);
    for (let i = 0, j = 0; i < own.length; i++) for (let k = own[i] * n, end = k + n; k < end; ) copy[j++] = array[k++];
    tile.setAttribute(key, new THREE.BufferAttribute(copy, n, normalized));
   }
   tile.computeBoundingSphere();
   if (core) tile.setIndex(indices).attributes = geo.attributes;
   const mesh = new THREE.Mesh(tile, surface);
   mesh.userData.contactNormals = contact;
   trimTerrain(mesh);
   mesh.name = core ? 'Central terrain' : 'Outer terrain';
   mesh.receiveShadow = true;
   group.add(mesh);
  }
 }
 for (const tile of g.districts ?? []) {
  const name = tile.name;
  const url = '/data/' + name + '.webp';
  const map = cityPhoto(url);
  map.repeat.set(6000 / (tile.width + 20), 5000 / (tile.depth + 20));
  map.offset.set(-(tile.minX + 2990) / (tile.width + 20), (tile.minZ + tile.depth - 2490) / (tile.depth + 20));
  const local = new THREE.MeshStandardMaterial({map, roughness: 1});
  finish(local, '');
  local.customProgramCacheKey = () => 'district';
  grid(tile, true, local);
 }
 grid(g.terrain, false);
 for (const area of [cutting, eastCut]) grid(railCut(g, gradedGround(g, ground), area), false);
 if (g.coreTerrain) grid(g.coreTerrain, true);
 group.add(tertreBank(material, contact));
 group.add(detail.mesh);
 return {group, districts, detail};
}
export {roadOffsets};
export function createRoads(g: Geography, ground: CameraGround, audit?: Audit) {
 g.surfaceAreaIds?.add(31144326); // Rue de l'Hôpital, filled by historicSurfaces.
 g.surfaceAreaIds?.add(1343526363); // Last 7 m are part of the Tunnel Ouest approach.
 g.surfaceAreaIds?.add(35431614); // The Champ-Coco east portal replaces this entire approach.
 for (const id of mailleferSteps) g.surfaceAreaIds?.add(id);
 for (const id of puryPaths) g.surfaceAreaIds?.add(id);
 const positions: number[] = [],
  colors: number[] = [],
  edges: number[] = [],
  indices: number[] = [];
 const {ways, mesh, radii} = network(g, ground, {positions, colors, edges, indices}, audit);
 const railway = railDetails(g, ground);
 railBeds(g, ground, {positions, colors, edges, indices}, roadOffsets, railway.span, hippBridge);
 const showWires = railway.finish();
 for (let road of g.roads || []) {
  if (passRibbon(road)) continue;
  if (road.id === 31976953) continue; // Rue de la Treille has a full-width surface.
  if (immobilierePath(road.id)) continue;
  if (sablonsPath(road.id)) continue;
  if (prebarreauPathSkip(road.id)) continue;
  if (universityPath(road.id)) continue;
  if (tertrePath(road.id)) continue;
  // The flights and landings of the Evole steps replace their strip.
  if (road.id === 1093026657 || road.id === 740725168) continue;
  if (road.id !== undefined && (ways.has(road.id) || g.surfaceAreaIds?.has(road.id))) continue;
  if ((hiddenTunnel(road) && !materHautPath(road.id)) || (road.bridge && road.bridge !== 'no')) continue;
  if (road.points.length < 2) continue;
  const path = pathStyle(road);
  const walking = path || road.kind === 'steps';
  // The network and street sheets already own all motor pavements.
  const width = path?.width ?? (walking ? 1 : 2.1);
  const color = new THREE.Color(path?.color ?? (walking ? 0xa9a39a : 0x646868));
  const offsets = roadOffsets(road.points, width);
  // Past the garden wall Passage du Temple opens onto Rue Guillaume-Farel.
  // Its paving ends along the edge of that asphalt, tucked under it.
  if (road.id === 40703680) {
   road = {...road, points: [...road.points.slice(0, -1), [-1862.4, 941.2]]};
   offsets.splice(1, 2, [-3.3, -0.5], [-3.3, -2.4]);
  }
  let chainage = 0;
  for (let i = 1; i < road.points.length; i++) {
   if (i === 1 && (road.id === 363768362 || road.id === 743713292)) continue;
   if (croixPath(road.id, i)) continue;
   if (puryPath(road.id, i)) continue;
   if (materHautGap(road, i)) continue;
   if (hippPath(road.id, i)) continue;
   if (casseBrasPath(road.id, i)) continue;
   if (road.id === 32018399 && i > 1) continue;
   if (ravinesPath(road.id, i)) continue;
   if (martenetPath(road.id, i)) continue;
   if (sourcePath(road.id, i)) continue;
   // The terminal segments meet the mapped Halles polygon at existing nodes.
   if ((road.id === 27654532 && i === road.points.length - 1) || (road.id === 31976948 && i === 1)) continue;
   // The Vieux-Châtel steps end at the kerb before the centreline node.
   if (road.id === 215311995 && i === road.points.length - 1) continue;
   if (road.id === 1353881836 && i === road.points.length - 1) continue;
   const from = road.points[i - 1],
    to = road.points[i],
    length = Math.hypot(to[0] - from[0], to[1] - from[1]);
   const local = Math.abs(from[0]) < 1100 && Math.abs(from[1]) < 1000;
   const start = chainage;
   chainage += length;
   // This walk leaves the ground at Grand'Rue and comes back along Rue
   // Jämes-Paris. Between the two it would lie far below the regional terrain.
   if (road.id === 1133443979 && from[0] < -2990 && to[0] < -2990) continue;
   // Keep the approach shorter than the three-metre overlap where a
   // road crosses a street sheet, including on steep slopes.
   const approach = g.districts?.some(
    t =>
     (t.name === 'bellevaux' || g.streetApproaches?.has(road.id!)) &&
     (inside(t, from[0], from[1], -12) || inside(t, to[0], to[1], -12))
   );
   // Sheet roads have no network node radius.
   const head =
    road.id === 1239579700 || (road.id === 1239579699 && from[0] === -302.96)
     ? 1.3
     : road.id === 386334772 || road.id === 386334776
       ? -0.6 // Over the outside of the bend at each end of the garden footway.
       : walking
         ? (radii.get(String(from)) ?? (i === 1 ? (path?.setback ?? 0) : 0))
         : 0;
   // At Cadolles the drive ends against the walk at a 25° angle.
   // Tuck the metre-wide half of the walk 0.5 m under the asphalt
   // to cover the triangular gap on the outside of the bend.
   const tail =
    tertreTail(road.id, i === road.points.length - 1) ??
    (road.id === 1125456843 && i === road.points.length - 1
     ? 2.2 // The edge of the asphalt.
     : road.id === 491362016 && i === road.points.length - 1
       ? -0.5
       : road.id === 1239579699 && to[0] === -302.96
         ? 1.2
         : road.id === 1482507489 && i === 2
           ? 1 // Under the pavement, inside its face.
           : walking
             ? (radii.get(String(to)) ?? 0)
             : 0);
   if (length <= head + tail) continue;
   // One leg of the walk south of Rue des Parcs runs on into the centre, where
   // its spans stay as they are: only its west end lies on levelled ground.
   const levelled = !(road.id === 1314529701 && i === 16) && (hasGrade(from[0], from[1]) || hasGrade(to[0], to[1]));
   // The switchbacks and the approach to the footbridge cross sharp
   // changes in grade along AND across the path. Sample the actual ground
   // triangles every 35 cm along and ~40 cm across, sharing adjacent edges.
   // Retain the four crossfall samples on widened streets. Their 4 m
   // terrain grid needs fewer rows than a steep switchback.
   const fine = path?.fine || cerniaFine(road.id, i);
   const across = fine ? 4 : 1;
   const steps = Math.ceil(
    length /
     (path?.wide ? 1.2 : fine ? 0.35 : path?.inset ? 1 : approach ? 2 : local || path?.cycle ? 3.1 : levelled ? 2 : 10)
   );
   let previous = -1;
   const l = (length - head - tail) / steps;
   if (l < 0.01) continue;
   const point = (s: number) => {
    const t = (head + ((length - head - tail) * s) / steps) / length;
    return [THREE.MathUtils.lerp(from[0], to[0], t), THREE.MathUtils.lerp(from[1], to[1], t)];
   };
   // A footway or stair on a wall keeps its own level above the bank.
   const floor = (x: number, z: number, s: number) =>
    Math.max(
     ground.height(x, z),
     walking ? walkRim(road, i, (head + ((length - head - tail) * s) / steps) / length) : -Infinity
    );
   const edge = (s: number, axis: number) => THREE.MathUtils.lerp(offsets[i - 1][axis], offsets[i][axis], s / steps);
   // Graded stairs keep their bedding in an inset, under the flights of citySteps.
   const bedded = path?.inset || (road.kind === 'steps' && road.grade);
   // A finer tile shows its own paths, except where one stands on a wall above it.
   // Most legs lie clear of all four: ask once for the leg, then at each step near one.
   // A step starts at most 0.6 m past its leg, far less than the 3 m asked for inside.
   const tiles = bedded
    ? []
    : (g.districts ?? []).filter(
       t =>
        Math.max(from[0], to[0]) > t.minX &&
        Math.min(from[0], to[0]) < t.minX + t.width &&
        Math.max(from[1], to[1]) > t.minZ &&
        Math.min(from[1], to[1]) < t.minZ + t.depth
      );
   const finer = (x: number, z: number, s: number) =>
    tiles.length > 0 &&
    tiles.some(tile => inside(tile, x, z, 3)) &&
    !(road.rim && floor(x, z, s) > ground.height(x, z));
   // On levelled ground, one span covers up to 10 m that are straight to
   // within 3 cm at both edges, and stops where another ground takes over.
   const sides: number[][] = [];
   const straight = (step: number, next: number) => {
    for (let s = step; s <= next; s++)
     if (!sides[s]) {
      const [x, z] = point(s),
       u = edge(s, 0),
       v = edge(s, 1);
      sides[s] = finer(x, z, s) ? [] : [floor(x + u, z + v, s), floor(x - u, z - v, s)];
     }
    const a = sides[step],
     b = sides[next];
    if (!a.length || !b.length) return;
    for (let s = step; ++s < next; )
     for (let k = 0; k < 2; k++)
      if (!(Math.abs(a[k] + ((b[k] - a[k]) * (s - step)) / (next - step) - sides[s][k]) <= 0.03)) return;
    return true;
   };
   for (let step = 0, next = 1; step < steps; step = next++) {
    if (levelled && !fine && road.id !== 1396034731)
     while (next < steps && (next + 1 - step) * l <= 10 && straight(step, next + 1)) next++;
    const a = point(step),
     b = point(next);
    // This footway runs along Chemin de la Caille inside its existing
    // road footprint. A second strip would cut across the lower passage.
    if (road.id === 1541238790 && Math.abs(a[0] + 1407) < 31) continue;
    // The kerbs of Rue Jämes-Paris and Rue du Lac already pave both ends.
    if (road.id === 1485281223 && (a[0] < -2925 || a[1] > 443)) continue;
    // The kerbs of Rue de Champréveyres pave this one beside it.
    if (road.id === 1363312386 && a[0] > 2790) continue;
    // Chemin des Carrels already draws its mapped west footway as a pavement.
    if (road.id === 1133443977 && b[0] > -2312.7) continue;
    if (finer(a[0], a[1], step)) continue;
    if (chateauEvolePath(road.id, a[0], b[0])) continue;
    // The mapped footway beside Rue du Plan crosses Charles-Knapp.
    // Keep its two approaches clear of the new asphalt.
    if (road.id === 1396034731 && Math.hypot((a[0] + b[0]) / 2 + 104.08, (a[1] + b[1]) / 2 + 747) < 3) continue;
    const nx = edge(step, 0),
     nz = edge(step, 1),
     mx = edge(next, 0),
     mz = edge(next, 1);
    audit?.(road.id!, 'legacy', l * (next - step), start + head + step * l);
    // Share rows only within an uninterrupted span. Keep ordinary walks
    // below asphalt (+.115 m). Lift the separate inset trails and cycle
    // tracks a little higher over creases in the terrain.
    const reuse = path && previous === step && step > 0;
    const stride = across + 1,
     first = positions.length / 3 - (reuse ? stride : 0);
    for (let n = first; n < first + across; n++) indices.push(n, n + 1, n + stride, n + stride, n + 1, n + stride + 1);
    previous = next;
    for (let row = reuse ? 1 : 0; row < 2; row++)
     for (let k = 0; k <= across; k++) {
      const j = row * 2 + k / across,
       side = 1 - (2 * k) / across;
      const x = row ? b[0] + side * mx : a[0] + side * nx,
       z = row ? b[1] + side * mz : a[1] + side * nz;
      // The straightness check has looked up the edges of a levelled path.
      const known = across === 1 ? sides[row ? next : step]?.[k] : undefined;
      const h =
       road.id === 386334775
        ? bellerocheLanding(z)
        : path || (walking && road.rim)
          ? (known ?? floor(x, z, row ? next : step))
          : sampleHeight(g, x, z);
      const lift =
       cerniaLift(road.id, x, z) ??
       (path ? (path.cycle || path.inset ? 0.16 : hasGrade(x, z) ? 0.1 : approach ? 0.04 : 0.08) : 0.18);
      const bed = road.id === 363766834 ? saarsCycle(x, h) : h;
      positions.push(
       x,
       sablonsJoin(road.id, x, z) ??
        casseBrasJoin(road.id, x, z) ??
        bouvierPath(road.id, x, z) ??
        jeanrenaudPath(road.id, x, bed, z) + lift,
       z
      );
      if (road.id === 43141407 && i >= 7 && i <= 14) colors.push(0.22, 0.095, 0.065);
      else colors.push(color.r, color.g, color.b);
      const s = row ? next : step;
      edges.push(path?.paved ? 0.245 + (j % 2) * 2 * width : 0, start + (path ? head : 0) + l * s);
     }
   }
  }
 }
 if (ways.has(1239579704)) cadollesWall({positions, colors, edges, indices});
 const surface = streetGeometry(positions, colors, edges, indices);
 stripOrder(surface);
 const roads = streetMesh(surface);
 trimTerrain(roads);
 roads.add(mesh, railway.group);
 const pavements = nearbyPavements(mesh),
  furniture = streetFurniture(g, ground, roads);
 return Object.assign(roads, {
  updatePavements(eye: THREE.Vector3) {
   pavements(eye);
   showWires(eye);
   furniture(eye);
  }
 });
}

export function streetGeometry(positions: number[], colors: number[], edges: number[], indices: number[]) {
 const geo = new THREE.BufferGeometry();
 geo.setIndex(indices);
 geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
 geo.setAttribute('color', new THREE.BufferAttribute(packColors(new Float32Array(colors)), 3, true));
 smoothNormals(geo);
 geo.setAttribute('edgeMetres', new THREE.Float32BufferAttribute(edges, 2));
 return geo;
}

export function streetMesh(geo: THREE.BufferGeometry) {
 const mesh = new THREE.Mesh(
  geo,
  new THREE.MeshStandardMaterial({vertexColors: true, roughness: 1, side: THREE.DoubleSide})
 );
 mesh.material.customProgramCacheKey = () => 'street-surface';
 mesh.material.onBeforeCompile = s => {
  s.vertexShader =
   'attribute vec2 edgeMetres;varying vec4 vStreet;\n' +
   s.vertexShader.replace(
    '#include <begin_vertex>',
    `
   #include <begin_vertex>
   vStreet=vec4(transformed.xz,edgeMetres);`
   );
  // Negative for paint, positive for paving, 30+ for inferred track detail.
  // Dither the ballast shoulders and ends into the underlying aerial image.
  s.fragmentShader =
   'varying vec4 vStreet;\n' +
   s.fragmentShader.replace(
    '#include <color_fragment>',
    `
   #include <color_fragment>
   vec2 roadXZ=vStreet.xy;
   float pixel=length(fwidth(roadXZ)),z=vStreet.z,w=vStreet.w;
   ${asphaltFinish}
   float detail=1.-smoothstep(.075,.42,pixel);
   if(z<0.){
    float aa=max(.01,pixel*.38);
    float stripe=max(abs(z+10.)-.085,abs(mod(w,7.)-3.5)-1.4);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.68,.66,.59),detail*(1.-smoothstep(-aa,aa,stripe)));
   }
   if(z>29.){
    detail=1.-smoothstep(.11,.56,pixel);
    float x=abs(z-31.78),aa=max(.008,pixel*.32);
    float coverage=vColor.r*(1.-(1.-vColor.g)*smoothstep(1.39,1.78,x));
    if(fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))>=coverage)discard;
    float tie=max(x-1.29,abs(mod(w,.72)-.36)-.109);
    float rail=abs(x-.7175);
    vec3 bed=vec3(.174,.157,.132)*(1.+grit*detail*.72);
    bed=mix(bed,vec3(.084,.066,.052),detail*(1.-smoothstep(-aa,aa,tie)));
    bed=mix(bed,vec3(.10,.056,.036),detail*(1.-smoothstep(.072-aa,.072+aa,rail)));
    diffuseColor.rgb=mix(bed,vec3(.61,.58,.52),detail*(1.-smoothstep(.037-aa,.037+aa,rail)));
    diffuseColor.rgb*=1.-.73*vColor.b;
    if(roadXZ.x < -1500.) diffuseColor.rgb*=1.-.94*vColor.b;
   }else if(z<=0.){
    ${crossingPaint}
   }else{
    float kerb=1.-smoothstep(.205,.225+pixel,z);
    float joint=1.-smoothstep(.005,.028+pixel,abs(z-.245));
    float row=(z-.245)/.43;
    float along=row<0.?w/1.02:w/.64+.5*mod(floor(row),2.);
    vec2 gap=abs(fract(vec2(along,row)+.5)-.5)*vec2(.64,.43);
    float seam=1.-smoothstep(.003,.013+pixel,min(gap.x,gap.y+kerb));
    float tint=fract(dot(floor(vec2(along,row)),vec2(.618,.387)))-.5;
    diffuseColor.rgb*=1.+.26*kerb+detail*(.12*tint-.32*seam-.46*joint);
   }`
   );
 };
 crossingUniform(mesh.material);
 litGround(mesh.material);
 mesh.receiveShadow = true;
 return mesh;
}

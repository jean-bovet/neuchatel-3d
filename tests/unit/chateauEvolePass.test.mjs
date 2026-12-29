// The lift tunnel of the Tour des Prisons: its drawing and a camera moved by
// hand through it, on the real ground and roofs.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test, {after} from 'node:test';
import {createServer} from 'vite';

const server = await createServer({
 configFile: false,
 appType: 'custom',
 server: {middlewareMode: true, ws: false, watch: null},
 optimizeDeps: {noDiscovery: true}
});
after(() => server.close());
const {
 chateauEvoleFloor,
 chateauEvoleGround,
 chateauEvolePass,
 chateauEvolePath,
 evoleArch,
 evoleBank,
 evoleCourt,
 evoleLevel,
 evoleMouth,
 evoleRamp,
 evoleShut,
 chateauEvoleOpen
} = await server.ssrLoadModule('/src/roads/chateauEvolePass.ts');
const {buildingNight} = await server.ssrLoadModule('/src/rendering/evening.ts');
const {CameraGround, tunnelFloor} = await server.ssrLoadModule('/src/ground/cameraGround.ts');
const {RoofMap} = await server.ssrLoadModule('/src/ground/roofMap.ts');

const {roads} = JSON.parse(readFileSync('public/data/geography.json'));
const {terrain} = JSON.parse(readFileSync('public/data/terrain-core.json'));
const xyz = new Float32Array(terrain.heights.length * 3);
terrain.heights.forEach((h, i) => {
 xyz[3 * i + 1] = h - 429;
});
const manifest = JSON.parse(readFileSync('public/data/buildings-manifest.json')),
 file = readFileSync('public/data/buildings.bin'),
 {offset, count} = manifest.meshes.roofs.positions;
const roofs = new RoofMap();
roofs.add(new Float32Array(file.buffer.slice(file.byteOffset + offset, file.byteOffset + offset + count * 4)));
roofs.trim();
const camera = () => {
 const ground = new CameraGround();
 ground.add(terrain, xyz);
 ground.roofs = roofs;
 return ground;
};

const {west, east, wall, street} = evoleCourt,
 half = evoleMouth.width / 2,
 head = evoleLevel + evoleMouth.height,
 eye = evoleLevel + 1.8;
// The mapped way, from the mouth to the lift doors.
const far = Math.hypot(1.68, 39.01),
 ux = 1.68 / far,
 uz = -39.01 / far;
const spot = (s, w) => [-204.51 + ux * s - uz * w, wall + uz * s + ux * w];
const across = (x, z) => (z - wall) * ux - (x + 204.51) * uz;
const depth = 34;
const tunnel = (x, z) => z < wall && Math.abs(across(x, z)) <= half + 1e-6 && z > wall - depth - 0.1;
const court = (x, z) => x >= west && x <= east && z >= wall && z <= street;

const turns = (n, visit) => {
 for (let a = 0; a < n; a++) visit(Math.cos((a * 2 * Math.PI) / n), Math.sin((a * 2 * Math.PI) / n));
};
const start = (ground, [x, z], y = eye) => {
 const p = {x, y, z};
 ground.constrain(p, true);
 return p;
};
const step = (ground, p, dx, dy, dz) => {
 const goal = {x: p.x + dx, y: p.y + dy, z: p.z + dz};
 ground.constrain(goal, false);
 return goal;
};
// Under a roof and not in a passage: inside a house.
const lost = p => roofs.closed(p) && tunnelFloor(p.x, p.y, p.z) === undefined;
const at = p => `${p.x.toFixed(2)}, ${p.y.toFixed(2)}, ${p.z.toFixed(2)}`;

const flat = (faces => {
 const ground = camera();
 const mesh = chateauEvolePass(ground, (a, b, c, d) => faces.push([a, b, c, d]));
 const pos = mesh.geometry.getAttribute('position'),
  index = mesh.geometry.index,
  /** What is drawn for an eye: the doors open, or shut. */
  shown = ([x, y, z]) => {
   mesh.onBeforeRender(undefined, {getObjectByProperty() {}}, {position: {x, y, z}});
   const {start, count} = mesh.geometry.drawRange,
    list = [];
   for (let i = start; i < start + count; i += 6)
    list.push([0, 1, 2, 5].map(j => index.getX(i + j)).map(v => [pos.getX(v), pos.getY(v), pos.getZ(v)]));
   return list;
  };
 return {
  faces,
  lining: shown([-204.4, evoleLevel + 1.8, wall - 5]),
  shut: shown([-204.5, evoleLevel + 1.8, wall + 9]),
  ground
 };
})([]);
const sub = (a, b) => a.map((v, i) => v - b[i]);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** Distance along a sight line to the nearest drawn face, with the side it shows. */
function look(from, dir, faces, near = 0) {
 let best;
 for (const [a, b, c, d] of faces)
  for (const [p, q, r] of [
   [a, b, c],
   [a, c, d]
  ]) {
   const e1 = sub(q, p),
    e2 = sub(r, p),
    h = cross(dir, e2),
    det = dot(e1, h);
   if (Math.abs(det) < 1e-10) continue;
   const s = sub(from, p),
    u = dot(s, h) / det,
    k = cross(s, e1),
    v = dot(dir, k) / det,
    t = dot(e2, k) / det;
   if (u < -1e-6 || v < -1e-6 || u + v > 1 + 1e-6 || t <= near || (best && t >= best.t)) continue;
   best = {t, front: dot(cross(e1, e2), dir) < 0};
  }
 return best;
}
const drawn = [...flat.lining, ...flat.faces];

test('The mapped way is the one drawn, and ends under its own street front', () => {
 const way = roads.find(r => r.id === 114540667);
 assert.ok(way, 'way 114540667');
 for (const [x, z] of way.points ?? way.p ?? []) assert.ok(Math.abs(across(x, z)) < 0.05, `${x}, ${z}`);
});

test('The cut in the ground is the forecourt, and nothing more', () => {
 const cut = chateauEvoleGround.match(/-?\d+\.\d+/g).map(Number);
 assert.equal(cut.length, 4);
 assert.match(chateauEvoleGround, /x>.*x<.*y>.*y<.*discard/);
 for (const [i, edge] of [west, east, wall, street].entries())
  assert.ok(Math.abs(cut[i] - edge) < 0.03, `${cut[i]} against ${edge}`);
 // Its paving meets the street's ground without a step, over the whole width.
 for (let x = west; x <= east; x += 0.25)
  assert.ok(Math.abs(flat.ground.height(x, street + 0.05) - evoleLevel) < 0.2, `step at ${x}`);
 // The drawn floor lies at the camera's floor, then climbs to the back edge of
 // the street's pavement: 7.09 m high at one end and 6.82 m at the other.
 const {toe, edge, top} = evoleRamp;
 assert.ok(Math.abs(top(-209.53) - 7.09) < 0.04 && Math.abs(edge(-209.53) + 46.32) < 0.03);
 assert.ok(Math.abs(top(-200.88) - 6.82) < 0.04 && Math.abs(edge(-200.88) + 46.07) < 0.03);
 for (let x = west + 0.05; x < east; x += 0.25)
  for (let z = wall + 0.05; z < edge(x); z += 0.25) {
   assert.equal(chateauEvoleFloor(x, eye, z), evoleLevel);
   // The rough face of the rock and the notice board stand out by less than a
   // camera keeps off the walls.
   if (Math.min(x - west, east - x, z - wall) < 0.38) continue;
   const hit = look([x, eye, z], [0, -1, 0], drawn),
    level = evoleLevel + (top(x) - evoleLevel) * Math.max(0, (z - toe) / (edge(x) - toe));
   assert.ok(hit && Math.abs(eye - hit.t - level) < (z < toe ? 0.05 : 0.1), `${x}, ${z}`);
  }
 // The paving relief drawn near the camera comes in squares of a metre.
 for (let x = Math.floor(west) - 3; x < east + 3; x++)
  for (let z = Math.floor(wall) - 3; z < street + 3; z++) {
   const touches = x + 1 > west && x < east && z + 1 > wall && z < street;
   assert.equal(chateauEvoleOpen(x + 0.5, z + 0.5), touches, `square ${x}, ${z}`);
  }
 // Only the two mapped pavements give way, and only inside the forecourt.
 assert.equal(chateauEvolePath(979818350, west + 1, west + 2), true);
 assert.equal(chateauEvolePath(979818350, west - 2, west - 1), false);
 assert.equal(chateauEvolePath(12, west + 1, west + 2), false);
});

test('Behind the coping nothing rises out of the bank', () => {
 const out = [];
 for (let x = west - 2.5; x <= east + 2.5; x += 0.19)
  for (let z = wall - 3; z < street + 1; z += 0.17) {
   if (x > west - 0.4 && x < east + 0.4 && z > wall - 0.4) continue;
   const hit = look([x, 40, z], [0, -1, 0], drawn);
   const over = hit ? 40 - hit.t - flat.ground.height(x, z) : 0;
   if (over > 0.03) out.push(`${over.toFixed(2)} at ${x.toFixed(2)}, ${z.toFixed(2)}`);
  }
 assert.deepEqual(out.sort().reverse().slice(0, 9), [], `${out.length} places`);
});

test('Nothing stands in the walking space, and every surface faces the walker', () => {
 for (let s = 0.1; s < depth - 0.1; s += 0.7)
  for (const w of [-half + 0.1, -0.5, 0, 0.5, half - 0.1])
   for (const h of [0.1, 1, 1.8, evoleMouth.height - 0.1]) {
    // Under the arch, then under the flat ceiling behind it.
    if (s < 0.5 && evoleLevel + h > evoleArch(w) - 0.05) continue;
    const [x, z] = spot(s, w),
     from = [x, evoleLevel + h, z];
    const back = look(from, [-ux, 0, -uz], flat.lining);
    // The wall over the arch, seen from inside.
    if (evoleLevel + h > evoleArch(w)) assert.ok(back?.front, `no wall over the arch at ${s}, ${w}, ${h}`);
    else assert.equal(back, undefined, `in the way at ${s}, ${w}, ${h}`);
    turns(12, (c, n) => {
     for (const slope of [-0.9, 0, 0.9]) {
      const l = Math.hypot(1, slope),
       dir = [c / l, slope / l, n / l],
       hit = look(from, dir, drawn);
      // Out through the mouth there may be nothing at all.
      if (!hit) assert.ok(dir[2] > 0, `a hole at ${s}, ${w}, ${h} towards ${dir}`);
      else assert.ok(hit.front, `${hit.t} seen from behind at ${s}, ${w}, ${h} towards ${dir}`);
     }
    });
   }
});

// What a view cut 1 m ahead of the eye shows on a wide screen, to its corners.
function underground(x, y, z, turns24 = 24, faces = drawn) {
 const up = Math.tan(Math.PI / 6),
  wide = (up * 16) / 9,
  found = [];
 turns(turns24, (c, n) => {
  for (const pitch of [-0.8, -0.4, 0, 0.4, 0.8]) {
   const [cp, sp] = [Math.cos(pitch), Math.sin(pitch)];
   for (const u of [-1, -0.5, 0, 0.5, 1])
    for (const v of [-1, 0, 1]) {
     const dir = [cp * c - n * u * wide - sp * c * v * up, sp + cp * v * up, cp * n + c * u * wide - sp * n * v * up],
      end = 25;
     // A sight line that meets no drawn face may not run in the soil.
     if (look([x, y, z], dir, faces, 1)) continue;
     let air = false;
     for (let t = 1; t < end; t += 0.1) {
      const [e, h, s] = [x + dir[0] * t, y + dir[1] * t, z + dir[2] * t];
      if (h > 40) break;
      if (e > west && e < east && s > wall && s < street) {
       air = h > evoleLevel;
       continue;
      }
      if (tunnel(e, s) && h < head) continue;
      const under = h - flat.ground.height(e, s);
      // Down onto the ground from the open air: that is the ground itself.
      if (under < 0 && air) break;
      air = under > 0;
      if (under < -0.12) {
       found.push(`${[x, y, z].map(k => k.toFixed(2))} sees ${[e, h, s].map(k => k.toFixed(2))}`);
       break;
      }
      if (h < 5) break;
     }
    }
  }
 });
 return found;
}
test('Pressed against any wall or the ceiling, a view never shows what lies in the soil', () => {
 const found = [];
 for (const s of [0.15, 0.5, 1, 1.6, 2.4, 4, 15, 30, 33, depth - 0.4])
  for (const w of [-half + 0.4, half - 0.4])
   for (const y of [eye, head - 0.25]) {
    const [x, z] = spot(s, w);
    found.push(...underground(x, y, z, 12));
   }
 assert.deepEqual(found.slice(0, 4), [], `${found.length} sight lines`);
});

test('Pressed against the forecourt walls, a view never shows what lies in the soil', () => {
 const found = [];
 for (const y of [eye, evoleLevel + 3.2]) {
  for (const x of [west + 0.4, east - 0.4])
   for (let z = wall + 0.4; z < street; z += 0.6) found.push(...underground(x, y, z, 12));
  for (let x = west + 1; x < east - 0.4; x += 1.2) found.push(...underground(x, y, wall + 0.4, 12));
 }
 assert.deepEqual(found.slice(0, 6), [], `${found.length} sight lines`);
});

test('No step from the tunnel or forecourt passes a wall or the ceiling, however long', () => {
 const spots = [
  spot(0.6, 0),
  spot(3, 0.7),
  spot(6, -0.7),
  spot(9, 0),
  spot(20, 0.75),
  spot(33, -0.7),
  [-204.5, -48],
  [west + 0.5, wall + 0.5],
  [east - 0.5, wall + 0.5]
 ];
 for (const from of spots)
  for (const length of [0.05, 0.8, 3, 6, 11, 18, 80])
   for (const slope of [-0.3, 0, 0.3])
    turns(24, (dx, dz) => {
     const ground = camera();
     let p = start(ground, from);
     for (let i = 0; i < 6; i++) {
      const was = p;
      p = step(ground, p, dx * length, length * slope, dz * length);
      const told = `${at(was)} to ${at(p)} by ${length}, ${slope}`;
      if (tunnel(was.x, was.z) && was.y < head) {
       assert.ok(tunnel(p.x, p.z) || p.z > wall, `through the side: ${told}`);
       if (tunnel(p.x, p.z)) {
        assert.ok(p.y < head - 0.2, `through the ceiling: ${told}`);
        assert.ok(Math.abs(across(p.x, p.z)) < half - 0.39, `against the lining: ${told}`);
       }
       // Out by the mouth, and no higher than the walls beside it.
       if (p.z > wall && p.z < street) assert.ok(p.y < evoleLevel + 3.4, `up the wall: ${told}`);
      }
      if (court(was.x, was.z) && was.y < evoleLevel + 3 && slope <= 0)
       assert.ok(court(p.x, p.z) || tunnel(p.x, p.z) || p.z > street, `over the wall: ${told}`);
      if (!tunnel(p.x, p.z) && !court(p.x, p.z)) break;
      assert.ok(p.y >= eye - 0.01, `under the floor: ${told}`);
     }
    });
});

test('A camera walks in from the street over the whole width, straight and at an angle', () => {
 let runs = 0;
 for (const w of [-half + 0.45, -0.4, 0, 0.4, half - 0.45])
  for (const angle of [0, 25, -25, 45, -45])
   for (const far of [0.02, 0.1, 0.5, 1.5, 4]) {
    const [mx, mz] = spot(0.3, w),
     a = (angle * Math.PI) / 180,
     [dx, dz] = [Math.sin(a), -Math.cos(a)];
    // From open ground beyond the street edge of the forecourt.
    const back = (street + 0.8 - mz) / -dz,
     x = mx - dx * back;
    if (x < west + 0.5 || x > east - 0.5) continue;
    const ground = camera();
    let p = start(ground, [x, mz - dz * back], eye + 0.05),
     was = p;
    assert.equal(roofs.floor(p.x, p.z), -Infinity, 'starts in the open');
    // Up to the mouth, then on along the tunnel.
    for (let i = 0; i < 400 && p.z > mz; i++) {
     p = step(ground, p, dx * far, 0, dz * far);
     assert.ok(Math.abs(p.y - was.y) < 0.12, `a jump from ${at(was)} to ${at(p)}`);
     was = p;
    }
    for (let i = 0; i < 600 && p.z > wall - 12; i++) {
     p = step(ground, p, ux * far, 0, uz * far);
     assert.ok(Math.abs(p.y - was.y) < 0.12, `a jump from ${at(was)} to ${at(p)}`);
     was = p;
    }
    assert.ok(tunnel(p.x, p.z) && p.z <= wall - 11.9, `${w} at ${angle} by ${far}: ended at ${at(p)}`);
    // And back the same way.
    for (let i = 0; i < 800 && p.z < wall + 0.5; i++) p = step(ground, p, -ux * far, 0, -uz * far);
    for (let i = 0; i < 400 && p.z < street + 0.7; i++) p = step(ground, p, -dx * far, 0, -dz * far);
    assert.ok(p.z >= street + 0.7 && p.y < eye + 0.4, `${w} at ${angle} by ${far}: did not leave, ${at(p)}`);
    runs++;
   }
 assert.ok(runs > 80, `${runs} runs`);
});

test('No corner holds the camera, and any place finds a way out', () => {
 for (const from of [
  spot(33, 0.75),
  spot(12, -0.75),
  spot(1, 0.75),
  [west + 0.5, wall + 0.5],
  [east - 0.5, wall + 0.5],
  spot(-0.5, half + 0.3)
 ])
  for (const far of [0.02, 0.3, 2])
   turns(16, (dx, dz) => {
    const ground = camera();
    let p = start(ground, from);
    for (let i = 0; i < 40; i++) p = step(ground, p, dx * far, 0.02, dz * far);
    if (!tunnel(p.x, p.z) && !court(p.x, p.z)) return;
    for (const [x, z] of [spot(1, 0), spot(-1.2, 0), [-204.5, street + 2]])
     for (let i = 0; i < 2500 && Math.hypot(x - p.x, z - p.z) > far + 0.02; i++) {
      const l = Math.hypot(x - p.x, z - p.z);
      p = step(ground, p, ((x - p.x) * far) / l, 0, ((z - p.z) * far) / l);
     }
    assert.ok(p.z > street - 0.3, `stuck at ${at(p)} from ${from}`);
   });
});

test('Zooming out backs along the tunnel and out of its mouth, at any heading', () => {
 for (const s of [2, 4.5, 8, 12, 30])
  for (const w of [-0.8, 0, 0.8])
   for (const angle of [0, 15, 25, 40, -15, -25, -40])
    for (const far of [0.3, 1.9, 5.4]) {
     const ground = camera(),
      a = (angle * Math.PI) / 180;
     let p = start(ground, spot(s, w)),
      n = 0;
     // As the map does it: back and up, and up once more when something blocks.
     for (; n < 500 && tunnel(p.x, p.z); n++) {
      const goal = {x: p.x - Math.sin(a) * far, y: p.y + far / 4, z: p.z + Math.cos(a) * far};
      p = {...goal};
      ground.constrain(p, false);
      if (ground.blocked) p = step(ground, p, 0, Math.hypot(goal.x - p.x, goal.z - p.z), 0);
     }
     assert.ok(p.z >= wall, `stuck at ${at(p)}, from ${s}, ${w} at ${angle} by ${far}`);
     assert.ok(
      p.y < evoleLevel + 3.4 || p.z > street,
      `up the wall to ${at(p)}, from ${s}, ${w} at ${angle} by ${far}`
     );
    }
});

// One zoom out of the map: back along the line of sight, lowered to a slope of
// at least a quarter, then up by what a wall kept from it.
function zoomOut(ground, p, heading, pitch, far) {
 let [e, u, s] = [Math.sin(heading) * Math.cos(pitch), -Math.sin(pitch), -Math.cos(heading) * Math.cos(pitch)];
 u = Math.min(u, -0.25 * Math.hypot(e, s));
 const l = Math.hypot(e, u, s),
  goal = {x: p.x - (e / l) * far, y: p.y - (u / l) * far, z: p.z - (s / l) * far},
  q = {...goal};
 ground.constrain(q, false);
 const first = {...q};
 if (ground.blocked) {
  q.y += Math.hypot(goal.x - q.x, goal.z - q.z);
  ground.constrain(q, false);
 }
 return [q, first];
}
test('No zoom out throws the camera: any heading and pitch, by wheel, key or button', () => {
 const bad = [];
 // Wheel 4, 20 and 100, the minus key and the button, from 10 to 20 m off the ground aimed at.
 for (const far of [0.08, 0.4, 1.9, 5.4, 6.5, 10.8])
  for (const s of [0.5, 2.5, 3, 4.6, 5, 8.5, 9.5, 14, 33])
   for (const w of [-0.8, 0.8])
    for (let turn = 0; turn < 24; turn += 2)
     for (const pitch of [0, 0.4, 0.61, 0.785]) {
      const ground = camera(),
       heading = (turn * Math.PI) / 12;
      let p = start(ground, spot(s, w), eye + 0.1);
      for (let i = 0; i < 3; i++) {
       const was = p;
       const [q] = zoomOut(ground, was, heading, pitch, far);
       p = q;
       const told = `${at(was)} to ${at(p)} at ${turn * 15}, ${pitch} by ${far}`,
        gone = Math.hypot(p.x - was.x, p.z - was.z);
       // The walls keep it 0.4 m off, which may push it that much aside.
       if (gone > far + 0.4) bad.push(`thrown ${gone.toFixed(1)} m: ${told}`);
       if (lost(p)) bad.push(`in a house: ${told}`);
       if (tunnel(was.x, was.z) && !tunnel(p.x, p.z) && p.z < wall) bad.push(`through the lining: ${told}`);
       if (tunnel(was.x, was.z) && p.z < street && p.y > evoleLevel + 3.4) bad.push(`up the wall: ${told}`);
       // Looking out, it backs in.
       if (tunnel(was.x, was.z) && p.z - was.z > 0.05 && Math.cos(heading) < -0.3) bad.push(`forwards: ${told}`);
       if (!tunnel(p.x, p.z)) break;
      }
     }
 assert.deepEqual(bad.slice(0, 12), [], `${bad.length} moves`);
});

test('No long rising step from the street or forecourt goes through the wall onto the hill', () => {
 const bad = [];
 for (const x of [-209, -207, -204.5, -202, -200])
  for (const z of [-49, -47.5, -44, -40, -36])
   for (const angle of [-25, -10, 0, 10, 25])
    for (const slope of [0.05, 0.1, 0.2, 0.3, 0.45])
     for (const far of [5, 7.5, 11, 15, 22]) {
      const ground = camera(),
       a = (angle * Math.PI) / 180,
       from = start(ground, [x, z], z < street ? eye : ground.minimum(x, z));
      const p = step(ground, from, Math.sin(a) * far, slope * far, -Math.cos(a) * far),
       // Where the straight line meets the wall, and how high.
       t = (from.z - wall) / (Math.cos(a) * far),
       met = from.y + slope * far * t,
       cross = from.x + Math.sin(a) * far * t,
       told = `${at(from)} to ${at(p)} at ${angle}, ${slope} by ${far}`;
      if (lost(p)) bad.push(`in a house: ${told}`);
      if (t > 1 || cross < west || cross > east || met > evoleLevel + 5) continue;
      if (p.z < wall - 0.1 && !tunnel(p.x, p.z)) bad.push(`through the wall: ${told}`);
      if (p.y > evoleLevel + 5.6) bad.push(`thrown up: ${told}`);
     }
 assert.deepEqual(bad.slice(0, 8), [], `${bad.length} steps`);
});

test('From above, nothing pulls the camera down into the tunnel', () => {
 for (let s = 0.5; s < depth; s += 1.5)
  for (const w of [-1, 0, 1])
   for (const drop of [0.5, 4, 12, 30]) {
    const [x, z] = spot(s, w),
     ground = camera(),
     over = ground.height(x, z) + 1.8;
    let p = start(ground, [x, z], over + 6);
    for (let i = 0; i < 30; i++) {
     p = step(ground, p, 0, -drop, 0);
     assert.ok(p.y > over - 0.05, `pulled down to ${at(p)} by ${drop}`);
    }
   }
 // Over the forecourt it comes to rest on the paving, not on the old bank.
 const ground = camera();
 let p = start(ground, [-206, -48], 20);
 for (let i = 0; i < 60; i++) p = step(ground, p, 0, -0.5, 0);
 assert.ok(Math.abs(p.y - eye) < 0.05, at(p));
});

test('Scripted views and tours are left alone', () => {
 const ground = camera();
 start(ground, spot(5, 0));
 // Straight up out of the tunnel to a height over the forecourt.
 const p = {x: -204, y: 60, z: -48};
 ground.constrain(p, true);
 assert.deepEqual(p, {x: -204, y: 60, z: -48});
 // The floor answers up to any eye on the old bank, and no higher.
 for (let x = west + 0.1; x < east; x += 0.5)
  for (let z = wall + 0.05; z < street; z += 0.5) {
   assert.equal(tunnelFloor(x, 60, z), undefined, `60 m over ${x}, ${z}`);
   assert.equal(tunnelFloor(x, evoleLevel + 7, z), undefined, `7 m over ${x}, ${z}`);
   const rest = flat.ground.height(x, z) + 1.8;
   assert.equal(tunnelFloor(x, rest, z), evoleLevel, `at rest on the old bank over ${x}, ${z}`);
  }
});

const atNight = run => {
 buildingNight.value = 1;
 try {
  run();
 } finally {
  buildingNight.value = 0;
 }
};
const door = 0.45;

test('The mouth is the arch of the photograph, in stepped stone', () => {
 assert.ok(Math.abs(evoleMouth.width - 2.35) < 0.2 && Math.abs(evoleMouth.height - 2.2) < 0.2);
 assert.ok(Math.abs(evoleArch(half) - evoleLevel - 1.75) < 0.01, 'springing');
 assert.ok(Math.abs(evoleArch(0) - head) < 1e-9);
 // The stones, by their colour in front of the wall: how high they reach.
 const stones = [];
 chateauEvolePass(flat.ground, (a, b, c, d, tint) => {
  if (tint.b > 0.55 && [a, b, c, d].every(p => p[2] === wall)) stones.push([a, b, c, d]);
 });
 const top = u =>
  Math.max(
   ...stones
    .filter(q => q[0][0] <= -204.51 + u && Math.max(...q.map(p => p[0])) >= -204.51 + u)
    .flat()
    .map(p => p[1])
  ) - evoleLevel;
 for (const [u, h] of [
  [-5, 2.3],
  [-2.5, 2.65],
  [-1.1, 3.35],
  [0, 3.1],
  [1, 2.4],
  [2.3, 1.55],
  [3.2, 1.2]
 ])
  assert.ok(Math.abs(top(u) - h) < 0.15, `${top(u)} at ${u}, ${h} in the photograph`);
 for (const u of [-5, -3, -1.5, 1.5, 3])
  assert.ok(look([-204.51 + u, evoleLevel + 0.6, -45], [0, 0, -1], stones), `no stone at ${u}`);
 for (const u of [-1, 0, 1]) assert.equal(look([-204.51 + u, evoleLevel + 1.6, -45], [0, 0, -1], stones), undefined);
 // The rock stays behind the stones, right up to every step.
 for (let u = -5.2; u < 4.5; u += 0.07) {
  if (Math.abs(u) < half + 0.02 || !Number.isFinite(top(u))) continue;
  for (let h = 0.1; h < top(u) - 0.03; h += 0.09) {
   // From before the wall: further out the pavement lies higher.
   const hit = look([-204.51 + u, evoleLevel + h, wall + 0.6], [0, 0, -1], flat.faces),
    z = hit && wall + 0.6 - hit.t;
   assert.ok(z > wall - 1e-6 && z < wall + 0.12, `${z} at ${u}, ${h}`);
   // It may come over the edge of the top course, no more.
   if (z > wall + 1e-6) assert.ok((u > -5.2 && u < -2.9) || h > top(u) - 0.2, `rock before the stone at ${u}, ${h}`);
  }
 }
 // The bank beside and over it is painted as rock, never the forecourt itself.
 assert.ok(evoleBank(-205, -53) && !evoleBank(-205, -45) && !evoleBank(-190, -53));
});

test('By day the doors are shut from the street and open for a camera close by', () => {
 for (const [z, shut] of [
  [-38.9, true],
  [-43, true],
  [-46, false],
  [-49, false],
  [-51, false]
 ])
  assert.equal(evoleShut({x: -204.4, y: eye, z}), shut, `at ${z}`);
 for (const s of [5, 20, 33]) assert.equal(evoleShut(((x, z) => ({x, y: eye, z}))(...spot(s, 0))), false, `${s} m in`);
 // Shut, they fill the arch and hide the tunnel.
 const seen = [...flat.shut, ...flat.faces];
 for (let w = -half + 0.03; w < half; w += 0.09)
  for (let y = evoleLevel + 0.05; y < evoleArch(w) - 0.03; y += 0.1) {
   const [x, z] = spot(door, w),
    from = [-203.3, eye, -38.9],
    hit = look(from, [x - from[0], y - from[1], z - from[2]], seen);
   assert.ok(hit && hit.t < 1.002 && hit.t > 0.9, `open at ${w}, ${y}`);
   assert.ok(hit.front, `seen from behind at ${w}, ${y}`);
  }
});

test('After dark the doors hold every step from the street, however long and rising', () => {
 atNight(() => {
  const bad = [];
  let held = 0;
  for (const x of [-209, -207, -205.5, -204.5, -203.5, -202, -200])
   for (const z of [-48.4, -47, -45, -42, -38, -30])
    for (const angle of [-60, -35, -15, 0, 15, 35, 60])
     for (const slope of [-0.3, 0, 0.1, 0.3, 0.6])
      for (const far of [0.1, 0.9, 3, 7.5, 15, 50]) {
       const ground = camera(),
        a = (angle * Math.PI) / 180;
       let p = start(ground, [x, z], z < street ? eye : ground.minimum(x, z));
       if (!evoleShut(p)) continue;
       for (let i = 0; i < 3; i++) {
        const was = p;
        p = step(ground, was, Math.sin(a) * far, slope * far, -Math.cos(a) * far);
        const told = `${at(was)} to ${at(p)} at ${angle}, ${slope} by ${far}`;
        if (tunnel(p.x, p.z) && p.y < head + 0.5) bad.push(`through the doors: ${told}`);
        if (lost(p)) bad.push(`in a house: ${told}`);
        if (!court(p.x, p.z) || p.y > evoleLevel + 3.2) break;
        if (Math.abs(across(p.x, p.z)) < half && p.z < wall + 1.14) bad.push(`too near: ${told}`);
        if (Math.abs(across(p.x, p.z)) < half && p.z < wall + 1.2) held++;
       }
      }
  assert.ok(held > 200, `${held} held`);
  assert.deepEqual(bad.slice(0, 9), [], `${bad.length} steps`);
 });
});

test('After dark no long rising step goes through the wall onto the hill', () => {
 atNight(() => {
  for (const x of [-207, -204.5, -202])
   for (const z of [-47.5, -44, -36])
    for (const slope of [0.05, 0.2, 0.45])
     for (const far of [5, 11, 22]) {
      const ground = camera(),
       from = start(ground, [x, z], z < street ? eye : ground.minimum(x, z)),
       p = step(ground, from, 0, slope * far, -far),
       t = (from.z - wall) / far;
      if (t > 1 || from.y + slope * far * t > evoleLevel + 5) continue;
      assert.ok(p.z > wall - 0.1 && p.y < evoleLevel + 5.6, `${at(from)} to ${at(p)}`);
     }
 });
});

test('Whoever is inside at nightfall walks out, and the doors shut behind them', () => {
 for (const s of [33, 12, 2, 0.5, 0.1, -0.5, -0.9])
  for (const far of [0.05, 0.6, 3]) {
   const ground = camera();
   let p = step(ground, start(ground, spot(s, 0.3)), 0, 0, 0);
   atNight(() => {
    assert.equal(evoleShut(p), false);
    const was = p;
    p = step(ground, p, 0, 0, 0);
    assert.ok(Math.hypot(p.x - was.x, p.y - was.y, p.z - was.z) < 0.02, `pushed from ${at(was)} to ${at(p)}`);
    for (let i = 0; i < 45 / far && p.z < street + 1; i++) p = step(ground, p, -ux * far, 0, -uz * far);
    assert.ok(p.z >= street + 1 && p.y < eye + 0.5, `still at ${at(p)} by ${far}`);
    assert.equal(evoleShut(p), true);
    for (let i = 0; i < 30; i++) p = step(ground, p, 0, 0, -0.5);
    assert.ok(!tunnel(p.x, p.z), `back in at ${at(p)}`);
   });
  }
});

test('Against the shut doors a view never shows the tunnel or the soil', () => {
 const seen = [...flat.shut, ...flat.faces];
 atNight(() => {
  for (const w of [-0.8, 0, 0.8]) {
   const ground = camera();
   let p = start(ground, spot(-3, w));
   for (let i = 0; i < 30; i++) p = step(ground, p, 0, 0, -0.2);
   assert.ok(p.z < wall + 1.3 && p.z > wall + 1.14, at(p));
   assert.deepEqual(underground(p.x, p.y, p.z, 24, seen).slice(0, 4), []);
   turns(24, (c, n) => {
    for (const v of [-0.6, 0, 0.6]) {
     const hit = look([p.x, p.y, p.z], [c - n * 0.5, v, n + c * 0.5], seen, 1);
     if (!hit) continue;
     const z = p.z + (n + c * 0.5) * hit.t;
     assert.ok(z > wall - door - 1.6, `sees ${z} down the tunnel from ${at(p)}`);
    }
   });
  }
 });
});

test('A tour at night is left alone, and finds the doors open where it passes', () => {
 atNight(() => {
  const ground = camera();
  for (let s = -9; s < 30; s += 0.3) {
   const [x, z] = spot(s, 0),
    p = {x, y: eye + 0.3, z};
   ground.constrain(p, true);
   assert.ok(p.x === x && p.z === z, `moved at ${s}`);
   if (s > -0.6) assert.equal(evoleShut(p), false, `shut on it at ${s}`);
  }
 });
});

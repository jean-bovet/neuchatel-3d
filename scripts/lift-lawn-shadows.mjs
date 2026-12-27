// Offline only. Run on the original SWISSIMAGE centre.jpg, see docs/sources.md.
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdtempSync, readFileSync, rmdirSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import sharp from 'sharp';

const source = process.argv[2];
const digest = createHash('sha256').update(readFileSync(source)).digest('hex');
if (digest !== 'b0480ccf9a90558559926fd31256f2a84d580236458ebe54765ac3dc086fb254')
 throw Error('Expected the original centre.jpg from before #148');

// Approximate grass shadow outlines in pixels from (3840,120). Stop at the
// paving and crowns. The inset along the walls keeps a strip of contact shade.
const masks = [
 [
  [58, 100],
  [75, 111],
  [106, 183],
  [96, 193],
  [73, 195],
  [50, 151],
  [73, 138]
 ],
 [
  [22, 28],
  [86, 4],
  [123, 21],
  [50, 51],
  [70, 97],
  [57, 110],
  [19, 77]
 ],
 [
  [24, 203],
  [36, 178],
  [57, 174],
  [71, 187],
  [60, 202],
  [61, 228],
  [36, 224]
 ],
 [
  [86, 274],
  [98, 245],
  [127, 254],
  [120, 291],
  [96, 289]
 ],
 [
  [149, 263],
  [160, 240],
  [183, 238],
  [178, 281],
  [153, 276]
 ],
 [
  [214, 211],
  [237, 197],
  [263, 195],
  [249, 240],
  [219, 231]
 ]
];
const clamp = x => Math.max(0, Math.min(x, 1));
function weight(x, y, ring) {
 let inside = false,
  distance = Infinity;
 for (const [i, [a, b]] of ring.entries()) {
  const [c, d] = ring[(i + 1) % ring.length];
  const u = c - a,
   v = d - b;
  if (b > y !== d > y && x < a + ((y - b) * u) / v) inside = !inside;
  const t = clamp(((x - a) * u + (y - b) * v) / (u * u + v * v));
  distance = Math.min(distance, Math.hypot(x - a - t * u, y - b - t * v));
 }
 return inside ? clamp(distance / 5) : 0;
}

// Drop just this MCU-aligned rectangle back into the JPEG without
// recompressing the rest of the city. The phone copy follows at build time.
const crop = {left: 3840, top: 112, width: 272, height: 304};
const {data, info} = await sharp(source).extract(crop).raw().toBuffer({resolveWithObject: true});
for (let i = 0; i < data.length; i += 3) {
 const x = (i / 3) % crop.width,
  y = Math.floor(i / 3 / crop.width) - 8;
 const g = data[i + 1];
 const shade = clamp((96 - g) / 51);
 if (!shade) continue;
 const lift = shade * Math.max(...masks.map(ring => weight(x + 0.5, y + 0.5, ring)));
 // Add the inferred colour of the missing light, retaining small variations.
 data[i] += Math.round(49 * lift);
 data[i + 1] += Math.round(62 * lift);
 data[i + 2] += Math.round(30 * lift);
}
const dir = mkdtempSync(join(tmpdir(), 'lawn-'));
const patch = join(dir, 'grass.jpg');
try {
 await sharp(data, {raw: info}).jpeg({quality: 88}).toFile(patch);
 const offset = `+${crop.left}+${crop.top}`;
 execFileSync('jpegtran', ['-optimize', '-drop', offset, patch, source], {stdio: 'inherit'});
} finally {
 rmSync(patch, {force: true});
 rmdirSync(dir);
}

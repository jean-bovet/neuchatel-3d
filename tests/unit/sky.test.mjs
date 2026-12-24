import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {HDRLoader} from 'three/addons/loaders/HDRLoader.js';
import {SkyLoader} from '../../src/rendering/skyPixels.ts';

const buffer = file => {
 const b = readFileSync('public/assets/' + file);
 return b.buffer.slice(b.byteOffset, b.byteOffset + b.length);
};
const sky = buffer('belfast_sunset_puresky_2k.hdr');

test('a sky has the same pixels as in the three.js reader', () => {
 assert.deepEqual(
  Buffer.from(new SkyLoader().parse(sky).data.buffer),
  Buffer.from(new HDRLoader().parse(sky).data.buffer)
 );
});

test('a sky cut short is refused, wherever the cut falls', () => {
 for (const cut of [1, 2, 3, 4, 50, 5000, 1000000])
  assert.throws(() => new SkyLoader().parse(sky.slice(0, sky.byteLength - cut)), /Invalid sky/, String(cut));
});

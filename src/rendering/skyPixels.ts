import * as THREE from 'three';

/** Reads the bundled panoramas straight into half floats. Same pixels as
 * three's HDRLoader in under half the time: two million pixels share at most
 * 65,536 pairs of a brightness and an exponent, each converted once. */
export class SkyLoader extends THREE.DataTextureLoader {
 parse(buffer: ArrayBuffer) {
  const bytes = new Uint8Array(buffer);
  const header = new TextDecoder('latin1').decode(bytes.subarray(0, 999)).match(/^#\?[^]*?\n-Y (\d+) \+X (\d+)\n/);
  if (!header) throw Error('Invalid sky');
  const height = +header[1],
   width = +header[2];
  const half = new Uint16Array(65536);
  for (let i = 0; i < 65536; i++)
   half[i] = THREE.DataUtils.toHalfFloat(Math.min((i & 255) * (2 ** ((i >> 8) - 128) / 255), 65504));
  const data = new Uint16Array(4 * width * height).fill(15360); // One, for the alpha.
  // Each row holds all its reds, then greens, blues and exponents, in runs.
  const row = new Uint8Array(4 * width);
  let pos = header[0].length,
   out = 0;
  for (let y = 0; y < height; y++) {
   if (bytes[pos] !== 2 || bytes[pos + 1] !== 2 || bytes[pos + 2] * 256 + bytes[pos + 3] !== width)
    throw Error('Invalid sky row');
   pos += 4;
   for (let x = 0; x < row.length; ) {
    let count = bytes[pos++];
    const same = count > 128;
    if (same) count -= 128;
    if (!count || x + count > row.length || pos + (same ? 1 : count) > bytes.length) throw Error('Invalid sky run');
    if (same) {
     const value = bytes[pos++];
     while (count--) row[x++] = value;
    } else while (count--) row[x++] = bytes[pos++];
   }
   for (let x = 0; x < width; x++, out += 4) {
    const e = row[x + 3 * width] << 8;
    data[out] = half[e | row[x]];
    data[out + 1] = half[e | row[x + width]];
    data[out + 2] = half[e | row[x + 2 * width]];
   }
  }
  return {
   width,
   height,
   data,
   type: THREE.HalfFloatType,
   colorSpace: THREE.LinearSRGBColorSpace,
   flipY: true,
   minFilter: THREE.LinearFilter,
   magFilter: THREE.LinearFilter,
   generateMipmaps: false
  };
 }
}

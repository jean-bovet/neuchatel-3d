// Only the wire representation changes. The viewer still gets complete
// grids and the original per-triangle vertex order for flat shading.
export const grids = [
 'geography.json',
 'terrain-core.json',
 'roulant.json',
 'serrieres.json',
 'vauseyon.json',
 'bellevaux.json'
];

// Inverse of encodePlants. The original JSON remains the offline fallback.
export function unpackPlants(bytes: Uint8Array) {
 const n = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getUint32(0, true);
 const plants = JSON.parse(new TextDecoder().decode(bytes.subarray(4 + 6 * n)));
 const field = (i: number) => bytes[i] + 256 * bytes[i + n];
 const survey: number[][] = [];
 for (let i = 4; i < 4 + n; i++) {
  const x = field(i),
   z = field(i + 2 * n),
   size = field(i + 4 * n);
  const row = x === 65535 ? [z] : [(x - 5999.5) / 2, (z - 4999.5) / 2];
  if (size) row.push(Math.floor(size / 100) / 10, (size % 100) / 10);
  survey.push(row);
 }
 plants.survey = survey;
 return plants;
}

function reader(bytes: Uint8Array) {
 let offset = 0;
 function read() {
  let n = 0;
  for (let shift = 0; shift <= 28 && offset < bytes.length; shift += 7) {
   const b = bytes[offset++];
   n |= (b & 127) << shift;
   if (b < 128 && n >= 0) return n;
  }
  throw Error('Invalid map integer');
 }
 return {
  read,
  delta() {
   const n = read();
   return (n >>> 1) ^ -(n & 1);
  },
  rest() {
   return bytes.subarray(offset);
  }
 };
}

export function unpackGrid(name: string, bytes: Uint8Array) {
 const r = reader(bytes),
  count = r.read();
 if (count > bytes.length) throw Error('Invalid height count');
 const heights = new Array<number>(count),
  outer = name === 'geography.json';
 let cm = 0;
 for (let i = 0; i < count; i++) {
  cm += r.delta();
  heights[i] = outer ? Math.fround(cm / 100) : cm / 100;
 }
 const lines: number[][][] = [];
 if (outer) {
  let x = 0,
   z = 0;
  for (let n = r.read(); n--; ) {
   const line: number[][] = [];
   for (let k = r.read(); k--; ) line.push([(x += r.delta()) / 100, (z += r.delta()) / 100]);
   lines.push(line);
  }
 }
 const data = JSON.parse(new TextDecoder().decode(r.rest()));
 if (outer) {
  let i = 0;
  for (const way of [...data.roads, ...data.railFeatures]) way.points = lines[i++];
  data.rails = lines.slice(data.roads.length, i);
  data.water = lines.slice(i, (i += data.water));
  data.parks = lines.slice(i);
 }
 const grid = data.terrain ?? data;
 if (grid.columns * grid.rows !== count) throw Error('Incomplete elevation grid');
 grid.heights = heights;
 return data;
}

export function unpackBuildings(bytes: Uint8Array) {
 const r = reader(bytes),
  length = r.read();
 if (length > 64 * 1024 * 1024) throw Error('Invalid building size');
 const buffer = new ArrayBuffer(length);
 let offset = 0;
 for (let section = 0; section < 2; section++) {
  const count = r.read();
  const coords = new Float32Array(buffer, offset, count * 3);
  const colors = new Uint8Array(buffer, offset + coords.byteLength, count * 3);
  const unique = new Uint32Array(count);
  const point = [0, 0, 0];
  let vertex = 0,
   used = 0;
  while (vertex < count) {
   const end = vertex + r.read();
   if (end <= vertex || end > count) throw Error('Invalid building range');
   const red = r.read(),
    green = r.read(),
    blue = r.read();
   for (; vertex < end; vertex++) {
    const back = r.read(),
     k = vertex * 3;
    if (back > used) throw Error('Unknown vertex');
    if (back) {
     const src = unique[used - back];
     coords[k] = coords[src];
     coords[k + 1] = coords[src + 1];
     coords[k + 2] = coords[src + 2];
    } else {
     unique[used++] = k;
     for (let axis = 0; axis < 3; axis++) coords[k + axis] = (point[axis] += r.delta()) / 1000;
    }
    colors[k] = red;
    colors[k + 1] = green;
    colors[k + 2] = blue;
   }
  }
  offset += coords.byteLength + colors.byteLength;
 }
 if (offset !== length || r.rest().length) throw Error('Incorrect building length');
 return buffer;
}

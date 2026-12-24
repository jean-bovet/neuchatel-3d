import {packColors, normalComponent} from '../../rendering/vertexStorage';

// Keep live signs, flags, fountains and other custom objects in the viewer.
export const staticPlaces = [
 'lemail',
 'parcs',
 'valangines',
 'suchard',
 'vallon',
 'minaret',
 'viaduc',
 'funichaumont',
 'tourchaumont',
 'palafitte',
 'piscines',
 'portnid',
 'pierrebot',
 'coudre',
 'dames',
 'promenade',
 'ethno',
 'denis',
 'piaget',
 'pourtales',
 'botanique',
 'conservatoire',
 'patinoires',
 'funiculaire',
 'pury13',
 'tresor',
 'croix',
 'moulins',
 'coq',
 'terreaux',
 'nature',
 'caves',
 'ruechateau',
 'puryest',
 'latin',
 'cadran',
 'beaulac',
 'casino',
 'duerrenmatt',
 'observatoire',
 'canons',
 'cercle',
 'tourelle',
 'passage',
 'justice',
 'harbour',
 'osterwald',
 'esplanade',
 'seyon',
 'rochette',
 'balcons',
 'rouge',
 'borel',
 'avenue',
 'halles',
 'poste',
 'littorail',
 'treille',
 'vauseyon',
 'hopital',
 'pavillon',
 'evole',
 'pury',
 'gare',
 'temple',
 'mah',
 'montee',
 'faubourglac',
 'quais',
 'marche',
 'rivage',
 'portplace',
 'uni',
 'cafebain',
 'ofs',
 'numa',
 'utopie',
 'clos',
 'godet',
 'hotelrue'
];

// The production archive stores each unique shape once. Apply its baked
// transforms in a worker, without allocating a Three.js object per piece.
type Span = [number, number];
interface Plan {
 batches: Record<string, {vertices: number; indices: number; commands: Span}>;
 trees: number[][];
 lamps: [number, number][];
 ground?: Plan;
 close?: Plan;
 rocks?: {matrices: Span; colors: Span};
}
export interface PreparedPlace {
 batches: Record<
  string,
  {position: Float32Array; normal: Int16Array; color: Uint16Array | Float32Array; index: Uint16Array | Uint32Array}
 >;
 trees: number[][];
 lamps: [number, number][];
 ground?: PreparedPlace;
 close?: PreparedPlace;
 rocks?: {matrices: Float32Array; colors: Float32Array};
}
export function unpackArchitecture(buffer: ArrayBuffer, transfer: ArrayBuffer[]) {
 const length = new DataView(buffer).getUint32(0, true),
  offset = Math.ceil((4 + length) / 8) * 8;
 const header: {shapes: [Span, Span, (Span | null)?, Span?][]; places: Record<string, Plan>} = JSON.parse(
  new TextDecoder().decode(new Uint8Array(buffer, 4, length))
 );
 const floats = ([start, n]: Span) => new Float32Array(buffer, offset + start, n);
 const shapes = header.shapes.map(([p, n, c, i]) => ({
  p: floats(p),
  n: floats(n),
  c: c && floats(c),
  indices: i && new Uint32Array(buffer, offset + i[0], i[1])
 }));
 function expand(plan: Plan): PreparedPlace {
  const place: PreparedPlace = {batches: {}, trees: plan.trees, lamps: plan.lamps};
  for (const [kind, {vertices, indices, commands}] of Object.entries(plan.batches)) {
   const a = new Float64Array(buffer, offset + commands[0], commands[1]);
   const position = new Float32Array(vertices * 3),
    normal = new Int16Array(vertices * 3),
    color = new Float32Array(vertices * 3);
   const index = vertices >= 65535 ? new Uint32Array(indices) : new Uint16Array(indices);
   let first = 0,
    next = 0;
   // Shape id, affine transform (12), normal matrix (9), linear RGB (3).
   for (let j = 0; j < a.length; j += 25) {
    const {p, n, c, indices: order} = shapes[a[j]];
    for (let i = 0, k = first * 3; i < p.length; i += 3, k += 3) {
     const x = p[i],
      y = p[i + 1],
      z = p[i + 2];
     position[k] = a[j + 1] * x + a[j + 4] * y + a[j + 7] * z + a[j + 10];
     position[k + 1] = a[j + 2] * x + a[j + 5] * y + a[j + 8] * z + a[j + 11];
     position[k + 2] = a[j + 3] * x + a[j + 6] * y + a[j + 9] * z + a[j + 12];
     const u = n[i],
      v = n[i + 1],
      w = n[i + 2];
     const nx = a[j + 13] * u + a[j + 16] * v + a[j + 19] * w;
     const ny = a[j + 14] * u + a[j + 17] * v + a[j + 20] * w;
     const nz = a[j + 15] * u + a[j + 18] * v + a[j + 21] * w;
     const scale = 1 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1);
     normal[k] = normalComponent(nx * scale);
     normal[k + 1] = normalComponent(ny * scale);
     normal[k + 2] = normalComponent(nz * scale);
     color[k] = c ? c[i] : a[j + 22];
     color[k + 1] = c ? c[i + 1] : a[j + 23];
     color[k + 2] = c ? c[i + 2] : a[j + 24];
    }
    if (order) for (let i = 0; i < order.length; i++) index[next++] = first + order[i];
    else for (let i = 0; i < p.length / 3; i++) index[next++] = first + i;
    first += p.length / 3;
   }
   if (first !== vertices || next !== indices) throw Error('Incomplete architecture batch');
   const batch = {position, normal, color: packColors(color), index};
   place.batches[kind] = batch;
   transfer.push(position.buffer, batch.normal.buffer, batch.color.buffer, index.buffer);
  }
  if (plan.rocks) {
   const matrices = floats(plan.rocks.matrices).slice(),
    colors = floats(plan.rocks.colors).slice();
   place.rocks = {matrices, colors};
   transfer.push(matrices.buffer, colors.buffer);
  }
  if (plan.close) place.close = expand(plan.close);
  if (plan.ground) place.ground = expand(plan.ground);
  return place;
 }
 const places: Record<string, PreparedPlace> = {};
 for (const [id, plan] of Object.entries(header.places)) places[id] = expand(plan);
 return places;
}

// Avenue des Cadolles, between the two service roads and the upper walk.
// The survey resolves the two levels but not the face between them.
const unit = (n: number) => Math.min(1, Math.max(0, n));
const foot = (z: number) => -293 - 4.4 * unit((-1144 - z) / 3.5) - 0.8 * unit((z + 1129) / 6);
const crest = (z: number) => 175.9 - 0.18 * (z + 1144);

// Keep the triangles sampled by the asphalt. Merging the nearly flat
// cells over the fork lifted the drawn ground through the paving.
export const cadolles = {
 way: 1239579704,
 minX: -310,
 minZ: -1170,
 width: 40,
 depth: 60,
 columns: 43,
 rows: 64,
 open: false,
 shape(x: number, z: number, h: number) {
  const d = x - foot(z),
   weight = unit(Math.min((x + 305) / 3, (z + 1155) / 6, (-1121 - z) / 4, (2.25 - d) / 0.8));
  if (!weight) return h;
  const lower = 168.38 + 0.07 * Math.max(0, z + 1136) + 0.08 * Math.max(0, -1145 - z),
   base = lower - unit((-300 - x) / 4) * Math.max(0, 0.07 * (z + 1145)),
   // The diagonal return crosses the grid obliquely. Keep the low
   // triangles under its toe and reach the upper path before the bend.
   rise = unit((d - 0.6 - 0.85 * unit(-1144.3 - z)) / 0.48),
   bank = base + rise * (crest(z) - base);
  return h + weight * (bank - h);
 }
};

// A battered retaining face with a narrow coping. Run the ends into
// the bank and share the street buffers and their lighting.
export function cadollesWall(batch: {positions: number[]; colors: number[]; edges: number[]; indices: number[]}) {
 const {positions, colors, edges, indices} = batch;
 for (let z = -1152; z <= -1123; z++) {
  const x = foot(z),
   y = crest(z) + 0.1 - 3.5 * unit((z + 1126) / 3) - 3 * unit((-1148 - z) / 3),
   end = 2.5 * unit((-1148 - z) / 3) - 0.65 * unit(-1144 - z),
   cap = 1.75 - 1.2 * unit((z + 1127) / 2);
  const first = positions.length / 3;
  const vertex = (dx: number, height: number, shade: number) => {
   positions.push(x + dx + end, height, z);
   colors.push(shade, shade * 0.95, shade * 0.85);
   edges.push(0, 0);
  };
  // Broaden the buried footing at the inside of the return.
  vertex(-0.32 * unit(2 - Math.abs(z + 1145)), 168, 0.17);
  // Recessed construction joints below the coping.
  for (let k = 1; k < 5; k++) {
   const t = k / 5,
    height = 168 + t * (y - 168.16),
    tone = 0.2 + t * 0.12;
   vertex(t / 2, height - 0.05, tone);
   vertex(t / 2 + 0.016, height, tone * 0.62);
   vertex(t / 2, height + 0.05, tone);
  }
  vertex(0.5, y - 0.16, 0.32);
  vertex(0.44, y - 0.16, 0.39);
  vertex(0.44, y, 0.48);
  vertex(cap, y, 0.42);
  vertex(cap, y - 1.5, 0.25);
  const count = positions.length / 3 - first;
  if (z > -1152)
   for (let i = first; i < first + count - 1; i++) indices.push(i - count, i, i + 1, i - count, i + 1, i + 1 - count);
 }
}

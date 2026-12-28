export const ox = -173.324,
 oz = -181.286,
 datum = 35;
let surfaces: number[][][] = [];
export function setTerraceSurfaces(triangles: number[][][]) {
 surfaces = triangles;
}
export function terraceHeight(x: number, z: number) {
 if (x < -136 || x > -80 || z < -184 || z > -157) return;
 const u = x - ox,
  v = oz - z;
 let height: number | undefined;
 for (const [a, b, c] of surfaces) {
  if (
   u < Math.min(a[0], b[0], c[0]) - 0.001 ||
   u > Math.max(a[0], b[0], c[0]) + 0.001 ||
   v < Math.min(a[1], b[1], c[1]) - 0.001 ||
   v > Math.max(a[1], b[1], c[1]) + 0.001
  )
   continue;
  const det = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]);
  if (Math.abs(det) < 1e-7) continue;
  const s = ((b[1] - c[1]) * (u - c[0]) + (c[0] - b[0]) * (v - c[1])) / det;
  const t = ((c[1] - a[1]) * (u - c[0]) + (a[0] - c[0]) * (v - c[1])) / det;
  if (s >= -0.0001 && t >= -0.0001 && s + t <= 1.0001)
   height = Math.max(height ?? -Infinity, datum + s * a[2] + t * b[2] + (1 - s - t) * c[2]);
 }
 return height;
}

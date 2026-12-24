import * as T from 'three';
import type {Kit} from './shared/kit';

const graphite = 0x283039;
const aluminium = 0xabb3b8;
const red = 0xb02132;

function lettering(k: Kit, text: string, width: number, y: number, z: number) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 64;
  const c = canvas.getContext('2d')!;
  c.fillStyle = '#fff9ed';
  c.font = 'bold 51px sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(text, 256, 33, 498);
  const map = new T.CanvasTexture(canvas);
  map.anisotropy = 4;
  const sign = new T.Mesh(
    new T.PlaneGeometry(width, width / 8),
    new T.MeshBasicMaterial({map, transparent: true, depthWrite: false}),
  );
  k.attach(sign, [0, y, z]);
}

// Local +z points out of the doors. Carry the thresholds to the actual
// triangles of the 20 m terrain mesh, including the diagonal in each cell.
export function maladiereEntrance(k: Kit, x: number, z: number, yaw: number, title: string) {
  const angle = Math.atan2(0.4, 0.9165);
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const t = k.g.terrain;
  function grade(u: number, v: number) {
    const a = x + u * Math.cos(yaw) + v * Math.sin(yaw);
    const b = z - u * Math.sin(yaw) + v * Math.cos(yaw);
    // The street south of the stadium has its own levelled ground.
    if (z > 0) return k.height(1188.1 + c * a + s * b, -520.4 - s * a + c * b);
    const east = ((1188.1 + c * a + s * b - t.minX) * (t.columns - 1)) / t.width;
    const south = ((-520.4 - s * a + c * b - t.minZ) * (t.rows - 1)) / t.depth;
    const i = Math.floor(east);
    const j = Math.floor(south);
    const dx = east - i;
    const dz = south - j;
    const n = j * t.columns + i;
    const h = t.heights;
    return (
      (dx + dz < 1
        ? h[n] * (1 - dx - dz) + h[n + 1] * dx + h[n + t.columns] * dz
        : h[n + t.columns + 1] * (dx + dz - 1) + h[n + 1] * (1 - dz) + h[n + t.columns] * (1 - dx)) - 429
    );
  }
  k.at([x, 0, z], yaw, () => {
    const y = grade(0, 1);
    function pave(left: number, right: number, start: number, end: number, color: number) {
      const w = right - left;
      const d = end - start;
      const paving = new T.PlaneGeometry(w, d, Math.ceil(w), Math.ceil(d))
        .rotateX(-Math.PI / 2)
        .translate(left + w / 2, 0, start + d / 2);
      const p = paving.attributes.position;
      for (let i = 0; i < p.count; i++) p.setY(i, grade(p.getX(i), p.getZ(i)) + 0.1);
      paving.computeVertexNormals();
      k.add(paving, [0, 0, 0], color);
    }
    const south = z > 0;
    const canopy = south ? 1.81 : 3.35;
    pave(-15, 15, 0, south ? 2 : z < 0 ? 5.5 : 7, 0xbab6aa);
    if (z < 0) pave(-21, -15, 2, 5.5, 0xaca99f);
    if (z === 0) {
      pave(15, 60, 1, 3.75, 0xaca99f);
      pave(-59, -15, 1, 3.75, 0xaca99f);
    }
    if (south) pave(15, 63, 0, 2, 0xaca99f);
    for (const side of [-1, 1]) {
      if (!south)
        for (const u of [5, 7, 13]) {
          const h = grade(u * side, 4);
          k.post([u * side, h + 0.49, 4], 0.105, 0.105, 1, graphite, 8);
          k.box([u * side, h + 0.88, 4], [0.2, 0.08, 0.2], aluminium);
        }
      if (!south) {
        const h = grade(side * 10, 3);
        k.box([side * 10, h + 0.11, 3], [3.5, 1, 1.15], graphite);
        k.box([side * 10, h + 0.67, 3], [3.65, 0.12, 1.25], 0xa77850);
      }
      k.box([side * 5.8, (y + 4) / 2, canopy / 2], [0.52, y + 4, canopy - 0.24], red);
      k.box([side * 5.8, (y + 4) / 2, canopy - 0.1], [0.19, y + 4, 0.1], aluminium);
    }
    k.box([0, y + 4.55, canopy / 2], [13.8, 1.44, canopy], red);
    k.box([0, y + 5.31, canopy / 2], [14, 0.14, canopy + 0.11], aluminium);
    k.box([0, y + 3.77, canopy - 0.51], [10.9, 0.13, 0.21], 0xffecc9, 'lamp');
    lettering(k, title, 11.6, y + 4.55, canopy + 0.025);
    for (let i = -3; i <= 3; i++) {
      const u = i * 1.54;
      k.box([u, y + 1.47, 0.62], [1.52, 4.7, 0.12], 0x426370, 'glass');
      k.box([u, y + 1.4, 0.74], [1.49, 0.09, 0.05], aluminium);
      k.box([u - 0.75, y + 1.52, 0.75], [0.09, 4.65, 0.14], graphite);
      k.box([u + 0.57, y + 1.09, 0.88], [0.054, 0.88, 0.08], aluminium);
    }
    k.box([0, y + 2.82, 0.79], [10.9, 0.19, 0.27], graphite);
  });
}
import * as T from 'three';
import type {Kit} from './kit';

const graphite = 0x283039;
const aluminium = 0xabb3b8;

/** Northeast footways and the Quai Robert-Comtesse esplanade in front of the sports halls. */
export function maladiereSurroundings(k: Kit) {
  const angle = Math.atan2(0.4, 0.9165);
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const t = k.g.terrain;
  function gradeAt(worldX: number, worldZ: number) {
    const a = worldX - 1188.1;
    const b = worldZ + 520.4;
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
  k.fine((local) => {
    local.at([109.25, 0, 0], Math.PI / 2, () => {
      const paving = new T.PlaneGeometry(38, 22, 19, 11)
        .rotateX(-Math.PI / 2)
        .translate(26, 0, 0);
      const p = paving.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const u = p.getX(i);
        const v = p.getZ(i);
        const wx = 1188.1 + c * (109.25 + u) + s * v;
        const wz = -520.4 + (-s * (109.25 + u) + c * v);
        p.setY(i, gradeAt(wx, wz) + 0.12);
      }
      paving.computeVertexNormals();
      local.add(paving, [0, 0, 0], 0xb4b0a6);
      for (let u = 6; u < 42; u += 6)
        for (const v of [-8, 8]) {
          const wx = 1188.1 + c * (109.25 + u) + s * v;
          const wz = -520.4 + (-s * (109.25 + u) + c * v);
          const y = gradeAt(wx, wz);
          local.post([u, y + 0.45, v], 0.09, 0.09, 0.95, graphite, 8);
          local.box([u, y + 1.02, v], [0.18, 0.07, 0.18], aluminium);
        }
      for (const [u, v, r] of [
        [34, 2, 1.6],
        [34, -2, 1.4],
      ] as const) {
        const wx = 1188.1 + c * (109.25 + u) + s * v;
        const wz = -520.4 + (-s * (109.25 + u) + c * v);
        const y = gradeAt(wx, wz);
        local.box([u, y + r * 0.45, v], [r, r * 0.9, r], 0x4d6f48, 'leaves');
      }
    });
    local.at([92, 0, -58], Math.PI, () => {
      const strip = new T.PlaneGeometry(18, 4, 9, 2).rotateX(-Math.PI / 2).translate(-9, 0, 6);
      const sp = strip.attributes.position;
      for (let i = 0; i < sp.count; i++) {
        const u = 92 + sp.getX(i);
        const v = -58 + sp.getZ(i);
        sp.setY(i, gradeAt(1188.1 + c * u + s * v, -520.4 + (-s * u + c * v)) + 0.1);
      }
      strip.computeVertexNormals();
      local.add(strip, [0, 0, 0], 0xaca99f);
    });
  });
}
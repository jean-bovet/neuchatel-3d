import * as T from 'three';
import type {Kit} from './shared/kit';

const graphite = 0x283039;
const aluminium = 0xabb3b8;

/** Northeast footways and the Quai Robert-Comtesse esplanade in front of the sports halls. */
export function maladiereSurroundings(k: Kit) {
  const angle = Math.atan2(0.4, 0.9165);
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const t = k.g.terrain;
  function gradeAt(worldX: number, worldZ: number) {
    const east = ((worldX - t.minX) * (t.columns - 1)) / t.width;
    const south = ((worldZ - t.minZ) * (t.rows - 1)) / t.depth;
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
  // The plaza's frame is turned a quarter: its x runs along the stadium's -z.
  const plaza = (u: number, v: number) =>
    gradeAt(1188.1 + c * (109.25 + v) - s * u, -520.4 - s * (109.25 + v) - c * u);
  k.fine((local) => {
    local.at([109.25, 0, 0], Math.PI / 2, () => {
      const paving = new T.PlaneGeometry(38, 22, 19, 11)
        .rotateX(-Math.PI / 2)
        .translate(26, 0, 0);
      const p = paving.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const u = p.getX(i);
        const v = p.getZ(i);
        p.setY(i, plaza(u, v) + 0.12);
      }
      paving.computeVertexNormals();
      local.add(paving, [0, 0, 0], 0x9b9a92);
      for (let u = 6; u < 42; u += 6)
        for (const v of [-8, 8]) {
          const y = plaza(u, v);
          local.post([u, y + 0.45, v], 0.09, 0.09, 0.95, graphite, 8);
          local.box([u, y + 1.02, v], [0.18, 0.07, 0.18], aluminium);
        }
      for (const [u, v, r] of [
        [34, 2, 1.6],
        [34, -2, 1.4],
      ] as const) {
        const y = plaza(u, v);
        local.box([u, y + r * 0.45, v], [r, r * 0.9, r], 0x4d6f48, 'leaves');
      }
    });
  });
}
import type {Kit} from './shared/kit';
import {roof} from './maladiereRoof';

const aluminium = 0xabb3b8;
const graphite = 0x283039;
// RAL 3020 range on matte metal (solid batch — not pane, which emulates lit glazing).
const perforated = [0x6e141f, 0x8c1b28, 0xa62230] as const;
const rib = 0x521018;
/** Inox-and-glass socle height from project sections (≈ two shopping floors). */
const socle = 6.35;

function metalPanel(k: Kit, x: number, y: number, z: number, w: number, h: number, d: number, tone: number) {
  k.box([x, y, z], [w, h, d], perforated[tone % 3], 'solid');
  if (h > 2)
    for (let slot = -Math.floor(w / 0.55) / 2; slot <= Math.floor(w / 0.55) / 2; slot++) {
      const u = x + slot * 0.55;
      k.box([u, y, z + (z > 0 ? d * 0.55 : -d * 0.55)], [0.035, h * 0.96, d * 0.35], rib, 'solid');
    }
}

function touchlineSkin(k: Kit, z: number, yaw: number) {
  k.at([16, 0, z], yaw, () => {
    for (let i = -23; i <= 23; i++) {
      const x = i * 3.94;
      const crest = roof(x) - 0.55;
      const upper = crest - socle;
      if (upper > 0.4) {
        metalPanel(k, x, socle + upper / 2, 0.18, 3.86, upper, 0.2, (i + 3) % 3);
        k.box([x - 1.89, socle + upper / 2, 0.31], [0.12, upper, 0.26], aluminium);
      }
      k.box([x, socle / 2, 0.22], [3.92, socle, 0.24], i % 3 ? 0x405461 : 0x4c6268, 'glass');
      k.box([x - 1.91, socle * 0.48, 0.41], [0.14, socle * 0.96, 0.32], aluminium);
      k.box([x, socle * 0.5, 0.39], [0.063, socle * 0.95, 0.12], graphite);
    }
    for (const h of [7.72, 10.05]) k.box([0, h, 0.4], [185.3, 0.24, 0.52], graphite);
  });
}

/** Reflective socle, perforated RAL 3020 upper bowl and east glued-glass sports front. */
export function maladiereCladding(k: Kit) {
  k.fine((local) => {
    touchlineSkin(local, 56.56, 0);
    touchlineSkin(local, -58, Math.PI);
    local.at([109.25, 0, -0.7], Math.PI / 2, () => {
      for (let i = -13; i <= 13; i++) {
        local.box([4 * i, socle / 2, 0.11], [3.85, socle, 0.14], 0x4d6068, 'glass');
        local.box([4 * i, socle + (17 - socle) / 2, 0.09], [3.85, 17 - socle, 0.14], 0x506373, 'glass');
        local.box([4 * i - 1.97, 15, 0.25], [0.18, 20, 0.57], aluminium);
      }
      for (const y of [14, 17, 20]) local.box([0, y, 0.29], [108, 0.23, 0.66], graphite);
      for (let u = -48; u <= 48; u += 6) local.box([u, 10.5, 0.55], [0.22, 21, 0.22], aluminium);
    });
    for (const side of [-1, 1] as const)
      for (let i = 0; i < 3; i++) {
        const x = 92 + side * (8 + 3.8 * i);
        local.box([x, 6.3, -58.61], [3.58, 3.78, 0.32], graphite);
        local.box([x, 6.36, -58.79], [3.3, 3.4, 0.06], 0x5c4838, 'solid');
        local.box([x, 6.36, -58.84], [3.22, 3.28, 0.05], 0x3d4f57, 'glass');
        local.box([x, 7.93, -58.87], [3.25, 0.09, 0.11], 0xffeedc, 'lamp');
        for (let j = -1; j <= 1; j++) {
          const h = 1.25 + 0.37 * ((i + j + 1) % 3);
          local.box([x + j, 4.66 + h / 2, -58.86], [0.86, h, 0.12], [0xb85443, 0xe0bc80, 0x518387][j + 1]);
        }
      }
  });
}
import {
 CanvasTexture,
 CircleGeometry,
 Mesh,
 MeshStandardMaterial,
 PlaneGeometry,
 Quaternion,
 SRGBColorSpace,
 Vector3
} from 'three';
import {type Kit, type P, glass, iron, oak, stone} from './shared/kit';
import {schoolGrounds, templeApproach} from './parcsGrounds';

const school: P = [-460.748, 0, -343.919],
 yaw = Math.atan2(31.721, 60.301);
const dial: P = [48.5, 87.34, 0.75];
const plaster = 0xffebc9,
 trim = 0xe4c693,
 sash = 0xb68545;
const circle = new CircleGeometry(1, 32);

// Original sunburst and oval cartouches. This texture belongs to the near
// group so the phone releases it with the rest of the school.
export function paintedClock() {
 const canvas = document.createElement('canvas');
 canvas.width = canvas.height = 256;
 const c = canvas.getContext('2d')!;
 c.translate(128, 128);
 c.fillStyle = '#e1bd81';
 c.fillRect(-128, -128, 256, 256);
 c.strokeStyle = '#582b21';
 c.lineWidth = 2;
 c.strokeRect(-117, -117, 234, 234);
 for (let i = 0; i < 48; i++) {
  c.rotate(Math.PI / 24);
  c.fillStyle = i % 2 ? '#903f32' : '#f7d16a';
  c.beginPath();
  c.moveTo(-6, 0);
  c.lineTo(0, -96);
  c.lineTo(6, 0);
  c.fill();
 }
 c.font = 'bold 32px serif';
 c.textAlign = 'center';
 c.textBaseline = 'middle';
 for (let i = 1; i <= 12; i++) {
  const x = 99 * Math.sin((i * Math.PI) / 6),
   y = -99 * Math.cos((i * Math.PI) / 6);
  c.fillStyle = '#fff9ed';
  c.beginPath();
  c.ellipse(x, y, 17, 25, 0, 0, Math.PI * 2);
  c.fill();
  c.stroke();
  c.fillStyle = '#241d22';
  c.fillText(String(i), x, y, 27);
 }
 for (const [x, y] of [
  [-40, -92],
  [68, 39]
 ]) {
  c.beginPath();
  c.moveTo(0, 0);
  c.lineTo(x, y);
  c.lineWidth = 15;
  c.strokeStyle = '#291c18';
  c.stroke();
  c.lineWidth = 5;
  c.strokeStyle = '#ffda61';
  c.stroke();
 }
 const map = new CanvasTexture(canvas);
 map.colorSpace = SRGBColorSpace;
 const mesh = new Mesh(new PlaneGeometry(3.1, 3.1), new MeshStandardMaterial({map, color: 0xc4b59e, roughness: 1}));
 mesh.name = 'Parcs clock';
 mesh.rotation.y = yaw;
 mesh.position
  .set(...dial)
  .applyAxisAngle(new Vector3(0, 1, 0), yaw)
  .add(new Vector3(...school));
 return mesh;
}

// Parallel courses on the inclined roof, narrowed at the hips.
function solar(k: Kit, base: P, width: number, rise: number, run: number, taper: number) {
 const slope = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -Math.atan2(run, rise));
 const tile = new PlaneGeometry();
 const length = Math.hypot(rise, run);
 for (let row = 0; row < 5; row++) {
  const t = (row + 0.5) / 5,
   w = width - (taper * (row + 1)) / 5,
   n = Math.floor(w / 1.2);
  for (let i = 0; i < n; i++)
   k.add(
    tile,
    [base[0] + w * ((i + 0.5) / n - 0.5), base[1] + rise * t, base[2] - run * t],
    (i + row) % 3 ? 0x344154 : 0x394859,
    'solid',
    [w / n - 0.035, length / 5 - 0.04, 1],
    slope
   );
 }
}

export function parcs(k: Kit, distant = false) {
 k.at(school, yaw, () => {
  // Along-wall limits, projection, cornice level and bay count.
  for (const [left, right, z, top, count] of [
   [0, 9.6, 0, 85.7, 3],
   [9.6, 20.49, 0.4, 88.5, 4],
   [20.49, 38.44, 0, 85.7, 6],
   [38.44, 58.59, 0.4, 89.65, 6],
   [58.59, 68.15, 0, 85.7, 3]
  ]) {
   const mid = (left + right) / 2,
    w = right - left;
   k.box([mid, (top + 68) / 2, z + 0.06], [w, top - 68, 0.16], plaster);
   k.box([mid, 70.6, z + 0.16], [w, 5.7, 0.14], 0xb7b5ac);
   k.box([mid, top - 0.22, z + 0.25], [w, 0.32, 0.55], trim);
   if (top > 86) k.box([mid, 84.98, z + 0.21], [w, 0.28, 0.42], stone);
   for (let i = 0; i < count; i++) {
    const x = left + ((i + 0.5) * w) / count;
    for (const y of [71.42, 75.6, 79.45, 83.25, 87.25]) {
     if (y + 1 > top) continue;
     const door = y < 72 && Math.abs(x - 48.5) < 2;
     const h = door ? 3.48 : y > 86 ? 1.94 : 2.35,
      cy = door ? 70.98 : y;
     if (y > 86 && top > 89) {
      for (const offset of [-0.58, 0.58]) {
       if (Math.abs(x + offset - mid) < 1.6) continue;
       k.box([x + offset, y, 0.68], [0.94, h, 0.08], 0x37424b);
       if (!distant)
        k.fine(f => {
         f.box([x + offset, y + 0.46, 0.74], [0.96, 0.086, 0.08], sash);
         f.box([x + offset, y, 0.74], [0.066, h, 0.06], sash);
         f.box([x + offset, y + 1.08, 0.71], [1.14, 0.15, 0.25], stone);
        });
      }
      continue;
     }
     k.box([x, cy, z + 0.27], [1.83, h, 0.1], door ? oak : distant ? 0x37424b : glass);
     if (distant) continue;
     k.fine(f => {
      if (door) {
       f.box([x, cy + 0.88, z + 0.34], [1.74, 0.62, 0.09], glass);
       for (const s of [-1, 1]) {
        f.box([x + s * 0.16, cy - 0.38, z + 0.41], [0.055, 0.52, 0.12], iron);
        f.box([x + s * 0.51, cy - 0.37, z + 0.35], [0.66, 1.92, 0.06], 0x603e2c);
       }
      }
      for (const s of [-1, 1]) {
       f.box([x + s * 0.98, cy, z + 0.31], [0.14, h + 0.18, 0.22], trim);
       f.box([x + s * 0.32, cy, z + 0.34], [0.067, h, 0.08], sash);
      }
      f.box([x, cy + h * 0.24, z + 0.35], [1.84, 0.09, 0.1], sash);
      f.box([x, cy - h / 2, z + 0.36], [2.18, 0.13, 0.34], stone);
      f.box([x, cy + h / 2, z + 0.32], [2.1, 0.14, 0.24], trim);
      if (!door && y > 72 && i % 3 === 1) f.box([x, y + 0.86, z + 0.38], [1.83, 0.63, 0.05], 0xd6c9b6);
     });
    }
   }
  }
  k.box([48.5, 87.34, 0.69], [3.24, 3.24, 0.1], trim);
  // Stair bays break the long upper-yard wall into classroom wings.
  for (const [start, end, depth] of [
   [0, 8, -14.2],
   [8.6, 12, -17.1],
   [18, 21.3, -17.1],
   [21.7, 38.5, -14.65],
   [39, 45, -16.1],
   [52, 58, -16.1],
   [59, 68, -14.2]
  ]) {
   const count = Math.round((end - start) / 3);
   for (let i = 0; i < count; i++)
    for (const y of [77.5, 81.1, 84.7]) {
     const x = start + ((end - start) * (i + 0.5)) / count;
     k.box([x, y, depth - 0.14], [1.76, 2.18, 0.28], distant ? 0x37424b : glass);
     if (!distant)
      k.fine(f => {
       f.box([x, y, depth - 0.31], [0.08, 2.2, 0.09], sash);
       f.box([x, y + 0.61, depth - 0.31], [1.8, 0.08, 0.09], sash);
       f.box([x, y - 1.12, depth - 0.26], [2.04, 0.13, 0.44], stone);
      });
    }
  }
  if (distant) k.add(circle, dial, 0x875129, 'solid', [1.36, 1.36, 1]);
  else solar(k, [48.55, 90.04, 1.42], 16.6, 7.46, 5.75, 16.5);
 });
 if (!distant) schoolGrounds(k);
}

export function valangines(k: Kit, distant = false) {
 const angle = Math.atan2(7.452, 17.941);
 k.at([-1214.908, 0, -99.622], angle, () => {
  for (let i = 0; i < 7; i++) {
   const x = 1.7 + i * 2.68;
   k.box([x, 85, 0.1], [1.14, 3.62, 0.16], 0x444753);
   if (!distant)
    k.fine(f => {
     for (let j = 0; j < 6; j++)
      f.box([x, 83.55 + j * 0.58, 0.2], [0.96, 0.51, 0.05], [0x425d87, 0x994937, 0xc59854][(i + j) % 3], 'pane');
     f.box([x, 83.14, 0.16], [1.36, 0.14, 0.42], stone);
    });
  }
  if (!distant) solar(k, [9.65, 87.62, 0.34], 16.6, 4.22, 6.31, 0);
  k.at([0, 0, -4.8], -Math.PI / 2, () => {
   k.add(circle, [0, 87.36, 0.22], iron, 'solid', [0.95, 0.95, 1]);
   if (!distant) {
    k.arch(0, 79.48, 0.3, 5.3, 4.38, false, 0x473c34);
    k.box([0, 84.1, 0.44], [7.54, 0.24, 1.18], iron);
    for (let i = -5; i <= 5; i++) k.box([i * 0.26, 80.92, 0.57], [0.046, 2.65, 0.08], 0x533a28);
    for (const s of [-1, 1]) {
     k.box([s * 0.74, 80.9, 0.45], [1.42, 2.72, 0.22], oak);
     k.box([s * 0.16, 80.73, 0.66], [0.08, 0.56, 0.1], stone);
     k.box([s * 0.32, 87.36, 0.26], [0.06, 1.7, 0.07], stone);
    }
    k.box([0, 87.36, 0.26], [1.9, 0.064, 0.07], stone);
    for (let i = 0; i < 3; i++) k.box([0, 79.47 - i * 0.11, 0.76 + i * 0.37], [4.35, 0.34, 0.4], stone);
   }
  });
 });
 k.at([-1218.459, 0, -109.952], angle, () => {
  for (let i = 0; i < 4; i++)
   k.at([0, 0, 0], (i * Math.PI) / 2, () => {
    k.box([0, 95, 2.32], [1.14, 4.14, 0.18], iron);
    k.box([0, 97.96, 2.32], [4.67, 0.26, 0.42], iron);
    if (!distant)
     k.fine(f => {
      for (const y of [83, 89]) f.box([0, y, 2.31], [0.38, 1.86, 0.19], iron);
      for (let j = 0; j < 12; j++) {
       f.box([0, 93.15 + j * 0.33, 2.49], [1.25, 0.11, 0.27], 0x81796e);
       const a = (j * Math.PI) / 6;
       f.box([Math.sin(a) * 1.65, 95 + Math.cos(a) * 1.65, 2.49], [0.11, 0.22, 0.08], iron);
      }
      f.bar([0, 95, 2.65], [-0.97, 95.76, 2.65], 0.06, iron);
      f.bar([0, 95, 2.65], [1.29, 95.54, 2.65], 0.05, iron);
     });
   });
 });
 if (!distant) templeApproach(k);
}

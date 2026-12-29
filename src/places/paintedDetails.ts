import * as T from 'three';

// Small independently drawn details on surveyed façade axes. No photographic
// textures. The lunette suggests the colour groups of the original fresco.
function lunette(c: CanvasRenderingContext2D) {
 c.translate(512, 512);
 c.beginPath();
 c.arc(0, 0, 511, Math.PI, 2 * Math.PI);
 c.clip();
 const sky = c.createLinearGradient(0, -512, 0, 0);
 sky.addColorStop(0, '#547998');
 sky.addColorStop(1, '#e7ddc9');
 c.fillStyle = sky;
 c.fillRect(-512, -512, 1024, 512);
 function path(d: string, color: string) {
  const shape = new Path2D(d);
  c.fillStyle = color;
  c.strokeStyle = '#564739';
  c.lineWidth = 3;
  c.fill(shape);
  c.stroke(shape);
 }
 path('M-512 -57 L-247 -180 L-81 -74 L172 -164 L512 -101 V0 H-512Z', '#506589');
 for (const s of [-1, 1]) {
  c.save();
  c.scale(s, 1);
  path('M180 -33 Q235 -88 241 -189 L324 -200 Q401 -133 448 0 H116Z', s < 0 ? '#bf995b' : '#437663');
  path('M367 -22 Q350 -113 284 -152 L353 -130 L408 -13Z', s < 0 ? '#f2d996' : '#90b9a3');
  path('M231 -228 Q221 -260 256 -269 Q310 -269 284 -199 L245 -188 L218 -210Z', '#d5a887');
  path('M225 -245 Q239 -294 285 -269 Q318 -252 296 -192 L271 -216 L267 -244Z', '#463735');
  path('M279 -189 Q262 -163 231 -155 L122 -183 L104 -163 L202 -115 Q264 -101 305 -149Z', '#f0ddbd');
  c.restore();
 }
 path('M-192 0 Q-77 -95 -85 -301 L38 -326 Q110 -229 121 -112 L210 0Z', '#f5eee0');
 path('M-94 -289 Q4 -165 50 -327 Q161 -196 87 -101 L52 -170 L5 -38 L-43 -160 L-87 -57Z', '#778db3');
 path('M-49 -376 Q-21 -437 25 -397 L35 -335 L4 -305 L-45 -321Z', '#e2b796');
 path('M-58 -329 Q-90 -431 3 -420 Q44 -417 42 -379 L-13 -396Z', '#655342');
 path('M-76 -301 L-174 -224 L-248 -300 L-262 -281 L-197 -172 Q-124 -168 -56 -253Z', '#ede2c7');
 path('M34 -309 L107 -380 L147 -438 L164 -426 L135 -343 L77 -236Z', '#eee3d4');
}
const axes = {
 suchard: [-1903.03, 830.28, 10.18, 23.22],
 funichaumont: [2227, -4008.41, 0, -1],
 coudre: [2478.47, -2012.71, 0.561, 0.828],
 denis: [897.28, -436.715, 24.87, 54.68],
 funiculaire: [-96.95, -715.48, 0.12, 6.8],
 patinoires: [1218.72, -370.47, 20.7, 48.96],
 caves: [109.495, -261.865, 27.87, -29.05],
 mah: [524.3, -114.7, 4, 6],
 rivage: [11.85, 161.5, -18.4, -2.5],
 passage: [258.03, -252.11, -11.34, 6.84],
 justice: [-71.24, -130.87, -10.8, -12.8]
};
export function paintedDetails(id: keyof typeof axes) {
 const group = new T.Group(),
  [x, z, dz, dx] = axes[id];
 group.position.set(x, 0, z);
 group.rotation.y = Math.atan2(dz, dx);
 function panel(width: number, height: number, y: number, z: number, label?: string) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = label ? 144 : 512;
  const c = canvas.getContext('2d')!;
  if (label) {
   c.font = '98px Georgia, serif';
   c.textAlign = 'center';
   c.textBaseline = 'middle';
   c.fillStyle = id === 'caves' ? '#8f3529' : '#ffdf98';
   c.fillText(label, 512, 77, 989);
  } else lunette(c);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  const plane = new T.Mesh(new T.PlaneGeometry(width, height), new T.MeshStandardMaterial({map, alphaTest: 0.45}));
  plane.position.set(0, y, z);
  plane.name = label ?? 'Musée · lunette';
  group.add(plane);
 }
 if (id === 'suchard') {
  panel(10.5, 1.89, 29.11, 0.807, 'S U C H A R D');
 } else if (id === 'funichaumont' || id === 'coudre') {
  panel(8.21, 0.97, id === 'coudre' ? 93.27 : 664.57, 0.331, id === 'coudre' ? 'LA COUDRE' : 'FUNICULAIRE');
 } else if (id === 'funiculaire') {
  panel(2.28, 0.48, 124.13, 0.607, 'P L A N');
 } else if (id === 'denis') {
  panel(9.7, 0.53, 9.54, 3.761, 'LYCÉE DENIS-DE-ROUGEMONT');
 } else if (id === 'patinoires') {
  panel(11.7, 0.69, 5.69, 3.59, 'PATINOIRES DU LITTORAL');
 } else if (id === 'caves') {
  panel(10.6, 1.18, 25.37, 0.55, 'CAVES DU PALAIS');
 } else if (id === 'passage') {
  panel(3.74, 0.63, 14.73, 1.462, 'Théâtre du Passage');
 } else if (id === 'justice') {
  panel(3.42, 0.524, 26.69, 0.98, 'HÔTEL JUDICIAIRE');
 } else if (id === 'mah') {
  panel(5.55, 2.775, 21.0875, 1.09);
  panel(5.17, 0.703, 18.63, 0.532, 'B E A V X - A R T S');
 } else panel(6.29, 0.68, 9.46, 0.727, 'B E A U - R I V A G E');
 return group;
}

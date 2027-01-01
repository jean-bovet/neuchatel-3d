import * as T from 'three';

export const seasonAppearance = {value: new T.Vector3()};
// The date of the sun, the scene and the label while the date field is empty.
export const defaultDate = '2026-06-21';
// Spring growth, autumn colour and winter cover for a date, each from 0 to 1.
// The scene and the season label both read these, so they cannot disagree.
type Look = {m: number; spring: number; fall: number; bare: number};
function appearance(date: string): Look {
 const day = date || defaultDate;
 const m = Number(day.slice(5, 7)) + Number(day.slice(8, 10)) / 31;
 const fall = T.MathUtils.smoothstep(m, 9, 10.6);
 const bare = m < 4 ? 1 - T.MathUtils.smoothstep(m, 3, 4) : T.MathUtils.smoothstep(m, 10.7, 12);
 const spring = T.MathUtils.smoothstep(m, 3, 4.15) * (1 - T.MathUtils.smoothstep(m, 4.65, 6.15));
 return {m, spring, fall, bare};
}
// Winter once snow covers more than half and the crowns are going bare, even
// under the last autumn colour. Otherwise the strongest of the other three.
export function seasonName(date: string) {
 const {spring, fall, bare} = appearance(date);
 if (bare > 0.5) return 'winter';
 const summer = 1 - Math.max(spring, fall, bare);
 return spring > Math.max(fall, summer) ? 'spring' : fall > summer ? 'autumn' : 'summer';
}
// Flower borders outside the vegetation layer, including those of places and
// courts that load later. They follow the same rule as 'Garden flowers'.
const borders = new Set<WeakRef<T.Object3D>>();
export function winterBare<O extends T.Object3D>(object: O) {
 borders.add(new WeakRef(object));
 object.visible = seasonAppearance.value.z < 0.4;
 return object;
}
const original = new WeakMap<T.InstancedMesh, Float32Array>();
function wear({spring, fall, bare}: Look) {
 seasonAppearance.value.set(spring, fall, bare);
 for (const ref of borders) {
  const border = ref.deref();
  if (border) border.visible = bare < 0.4;
  else borders.delete(ref);
 }
}
export function setSeason(group: T.Object3D | undefined, date: string) {
 date ||= defaultDate;
 const look = appearance(date);
 wear(look);
 if (!group || date === group.userData.leafDate) return;
 group.userData.leafDate = date;
 group.traverse(mesh => {
  if (mesh instanceof T.InstancedMesh && dress(mesh, look)) tint(mesh, look, 0, crowns(mesh));
 });
}
// The same change spread over many frames, for a view that never stops. Every
// step dresses the city for `u`, from 0 to 1, and recolours the next tenth of
// the crowns. Ends once each of them has the last colour.
export function turnSeason(group: T.Object3D | undefined, from: string, date: string) {
 // From what is on show, which may itself be halfway between two seasons.
 const {x: spring, y: fall, z: bare} = seasonAppearance.value;
 const a = {m: appearance(from).m, spring, fall, bare},
  b = appearance(date);
 const meshes: T.InstancedMesh[] = [];
 group?.traverse(mesh => {
  if (mesh instanceof T.InstancedMesh) meshes.push(mesh);
 });
 if (group) group.userData.leafDate = undefined;
 let at = 0,
  first = 0,
  left = Infinity;
 return (u: number) => {
  const mix = (key: keyof Look) => a[key] + (b[key] - a[key]) * u;
  const look = {m: u < 0.5 ? a.m : b.m, spring: mix('spring'), fall: mix('fall'), bare: mix('bare')};
  wear(look);
  const coloured = meshes.filter(mesh => dress(mesh, look));
  const total = coloured.reduce((sum, mesh) => sum + crowns(mesh), 0);
  if (u >= 1 && left === Infinity) left = total;
  for (let share = Math.min(left, Math.ceil(total / 10)), n = 0; share > 0; share -= n) {
   if (at >= coloured.length) at = first = 0;
   const mesh = coloured[at];
   n = Math.min(share, crowns(mesh) - first);
   tint(mesh, look, first, n);
   left -= n;
   first += n;
   if (first >= crowns(mesh)) {
    at++;
    first = 0;
   }
  }
  if (left > 0) return false;
  if (group) group.userData.leafDate = date;
  return true;
 };
}
const crowns = (mesh: T.InstancedMesh): number => mesh.userData.seasonalCount ?? mesh.count;
// Shows what grows at that time. True for the plants whose colour turns.
function dress(mesh: T.InstancedMesh, {m, spring, fall, bare}: Look) {
 if (['Spring flower stems', 'Spring apples', 'Spring oranges'].includes(mesh.name)) mesh.visible = spring > 0.18;
 if (mesh.name === 'Autumn leaf piles') mesh.visible = fall > 0.3 && bare < 0.68;
 if (mesh.name.startsWith('Terrace bed flowers ')) {
  const tier = Number(mesh.name.slice(-1));
  mesh.visible = m >= 3.25 && m < (tier === 0 ? 11.1 : tier === 1 ? 9.4 : 6.1);
 }
 if (mesh.name === 'Garden flowers') mesh.visible = bare < 0.4;
 if (mesh.name === 'Spring wildflowers' || mesh.name === 'Spring shrub blossoms') mesh.visible = spring > 0.18;
 if (mesh.name === 'Spring shrubs') mesh.visible = bare < 0.73;
 if (!mesh.instanceColor) return false;
 if (
  ['Deciduous trees', 'Terrace foliage', 'Terrace leaf blades', 'Forest undergrowth', 'Vine foliage'].includes(
   mesh.name
  )
 )
  mesh.visible = bare < 0.73;
 return [
  'Terrace foliage',
  'Terrace leaf blades',
  'Deciduous trees',
  'Vine foliage',
  'Forest undergrowth',
  'Spring shrubs'
 ].includes(mesh.name);
}
const color = new T.Color(),
 target = new T.Color(),
 matrix = new T.Matrix4();
function tint(mesh: T.InstancedMesh, {spring, fall, bare}: Look, first: number, count: number) {
 const colours = mesh.instanceColor!;
 const base = original.get(mesh) ?? new Float32Array(colours.array);
 original.set(mesh, base);
 for (let i = first; i < first + count; i++) {
  mesh.getMatrixAt(i, matrix);
  const v = 0.5 + 0.5 * Math.sin(matrix.elements[12] * 0.49 + matrix.elements[14] * 0.37);
  color.fromArray(base, i * 3);
  const lum = 0.12 + color.g * 0.66;
  color.lerp(target.setHSL(0.159 + v * 0.092, 0.65, lum + 0.16), spring);
  // A few lower city crowns represent spring-flowering fruit and
  // ornamental trees; forest and conifer crowns stay green.
  if (mesh.name === 'Deciduous trees' && matrix.elements[13] < 60 && v > 0.993) {
   color.lerp(target.setRGB(0.83, 0.55 + 0.25 * v, 0.67), spring * 0.85);
  }
  color.lerp(target.setHSL(0.016 + 0.102 * v, 0.79, lum + 0.095), fall * (0.77 + 0.23 * v));
  color.lerp(target.setHSL(0.07, 0.19, lum * 0.62), bare);
  mesh.setColorAt(i, color);
 }
 if (count === crowns(mesh)) colours.clearUpdateRanges();
 else colours.addUpdateRange(first * 3, count * 3);
 colours.needsUpdate = true;
}

// The same calendar drives every terrain tile, street and roof, including
// tiles loaded later. Snow settles on upward-facing surfaces, not façades.
const covered = new WeakSet<T.Material>();
export function seasonalSurface(group: T.Object3D, flora = false) {
 group.traverse(object => {
  // Snow melts in running water.
  if (!(object instanceof T.Mesh) || object.name === 'Fountain water') return;
  for (const mat of Array.isArray(object.material) ? object.material : [object.material]) {
   if (!(mat instanceof T.MeshStandardMaterial) || mat.transparent || mat.alphaTest || covered.has(mat)) continue;
   covered.add(mat);
   const prior = mat.onBeforeCompile;
   const key = mat.customProgramCacheKey();
   mat.customProgramCacheKey = () => key + ':season:' + flora;
   mat.onBeforeCompile = function (shader, renderer) {
    prior.call(this, shader, renderer);
    shader.uniforms.seasonAppearance = seasonAppearance;
    shader.vertexShader =
     'varying vec3 seasonalPosition;\n' +
     shader.vertexShader.replace(
      '#include <project_vertex>',
      `vec4 sp=vec4(transformed,1.);
     #ifdef USE_INSTANCING
      sp=instanceMatrix*sp;
     #endif
     seasonalPosition=(modelMatrix*sp).xyz;
     #include <project_vertex>`
     );
    shader.fragmentShader =
     'uniform vec3 seasonAppearance; varying vec3 seasonalPosition;\n' +
     shader.fragmentShader.replace(
      '#include <normal_fragment_maps>',
      `#include <normal_fragment_maps>
     if(dot(seasonAppearance,vec3(1.))>.001){
     vec3 c=diffuseColor.rgb;
     float grass=${flora ? `max(${mat.userData.seasonGrass ?? '0.'},smoothstep(.001,.024,c.g-max(c.r,c.b)))` : '0.'};
     vec2 p=seasonalPosition.xz;
     vec2 cell=floor(p*4.);
     float rnd=fract(sin(dot(cell,vec2(127.1,311.7)))*43758.5453);
     vec2 uv=fract(p*4.)-.5;
     float dotShape=1.-smoothstep(.12,.25,length(uv));
     float detail=1.-smoothstep(.12,.6,length(fwidth(p*4.)));
     float up=inverseTransformDirection(normal,viewMatrix).y;
     float ground=smoothstep(.55,.9,up);
     c=mix(c,c*vec3(1.22,1.58,.84),grass*seasonAppearance.x);
     float meadow=sin(p.x*.19+sin(p.y*.21))*cos(p.y*.16);
     vec3 bloom=rnd>.96?vec3(.98,.84,.10):rnd>.89?vec3(.70,.25,.52):rnd>.82?vec3(.35,.30,.79):vec3(.95,.94,.84);
     float petal=1.-smoothstep(.09,.16,length(uv-vec2(.14,0.)));
     petal=max(petal,1.-smoothstep(.09,.16,length(uv+vec2(.14,0.))));
     petal=max(petal,1.-smoothstep(.09,.16,length(uv-vec2(0.,.14))));
     petal=max(petal,1.-smoothstep(.09,.16,length(uv+vec2(0.,.14))));
     c=mix(c,bloom,ground*grass*seasonAppearance.x*step(.78-.15*max(0.,meadow),rnd)*max(petal,dotShape*.65)*detail);
     // Golden-green turf: broad natural patches rather than orange-painted lawns.
     float dry=.5+.28*sin(p.x*.13+sin(p.y*.18))+.22*cos(p.y*.093+p.x*.057);
     float luma=dot(c,vec3(.25,.65,.10));
     vec3 autumnTurf=mix(vec3(1.78,1.51,.31),vec3(2.62,1.78,.18),smoothstep(.03,.96,dry))*max(luma,.065);
     c=mix(c,autumnTurf,grass*seasonAppearance.y);
     float litter=(1.-smoothstep(.08,.15,length(uv*vec2(.85,2.))))*step(.84,rnd)*detail;
     c=mix(c,mix(vec3(.37,.096,.017),vec3(.72,.38,.045),rnd),grass*ground*seasonAppearance.y*litter*.67);
     float drift=.85+.15*sin(p.x*.7+p.y*.9)*cos(p.y*.51);
     // Grass fades and holds snow on banks too steep for a roof to keep it.
     c=mix(c,vec3(1.12,.97,.7)*luma,grass*seasonAppearance.z*.85);
     float snow=seasonAppearance.z*smoothstep(${flora ? '.12,.55' : '.38,.83'},up)*drift;
     diffuseColor.rgb=mix(c,vec3(.91,.945,.98),snow);
     roughnessFactor=mix(roughnessFactor,.92,snow);
     }`
     );
   };
   mat.needsUpdate = true;
  }
 });
}

// A bounded flurry in camera space, spread through a world-aligned volume.
export function snowfall() {
 const geometry = new T.BufferGeometry(),
  count = 6000;
 const positions = new Float32Array(count * 3);
 for (let i = 0; i < count; i++) {
  positions[i * 3] = Math.random() * 100 - 50;
  positions[i * 3 + 1] = Math.random() * 70 - 35;
  positions[i * 3 + 2] = Math.random() * 100 - 50;
 }
 const attribute = new T.BufferAttribute(positions, 3);
 geometry.setAttribute('position', attribute);
 const eye = new T.Vector3(NaN);
 const wrap = (value: number, half: number) => ((((value + half) % (2 * half)) + 2 * half) % (2 * half)) - half;
 const canvas = document.createElement('canvas');
 canvas.width = canvas.height = 32;
 const ctx = canvas.getContext('2d')!;
 const gradient = ctx.createRadialGradient(16, 16, 1, 16, 16, 15);
 gradient.addColorStop(0, '#fff');
 gradient.addColorStop(0.55, 'rgba(255,255,255,.88)');
 gradient.addColorStop(1, 'rgba(255,255,255,0)');
 ctx.fillStyle = gradient;
 ctx.fillRect(0, 0, 32, 32);
 const mesh = new T.Points(
  geometry,
  new T.PointsMaterial({
   color: 0xf5faff,
   size: 0.27,
   map: new T.CanvasTexture(canvas),
   transparent: true,
   opacity: 0.91,
   depthWrite: false
  })
 );
 mesh.name = 'Winter snowfall';
 mesh.visible = false;
 mesh.frustumCulled = false;
 return Object.assign(mesh, {
  update(camera: T.Camera, delta: number) {
   mesh.visible = seasonAppearance.value.z > 0.73;
   if (!mesh.visible) return;
   // The volume follows the camera, the flakes do not: each keeps its place
   // in the air while the view travels and re-enters on the far side. With
   // no time passing and no travel the flurry holds still and uploads nothing.
   const first = Number.isNaN(eye.x),
    dx = first ? 0 : camera.position.x - eye.x,
    dy = first ? 0 : camera.position.y - eye.y,
    dz = first ? 0 : camera.position.z - eye.z;
   eye.copy(camera.position);
   mesh.position.copy(eye);
   if (!delta && !dx && !dy && !dz) return;
   for (let i = 0; i < count; i++) {
    const j = i * 3;
    const y = positions[j + 1];
    positions[j] = wrap(positions[j] + delta * (1.1 + 0.36 * Math.sin(i + y)) - dx, 50);
    positions[j + 1] = wrap(y - delta * (1.25 + (i % 5) * 0.38) - dy, 35);
    positions[j + 2] = wrap(positions[j + 2] + delta * 0.24 * Math.cos(i + positions[j + 1]) - dz, 50);
   }
   attribute.needsUpdate = true;
  }
 });
}

// Every actual deciduous tree has its own persistent GPU emitter, even
// far from the camera. Geographic batches cull normally; nearby trees get
// extra leaves without moving the source or updating matrices on the CPU.
export function autumnLeaves(vegetation: T.Object3D) {
 const group = new T.Group();
 group.name = 'Citywide autumn falling leaves';
 group.visible = false;
 const clock = {value: 0};
 // Lit by the sun and the sky like the crowns they fall from, so they dim at
 // dusk and at night. The normal points up: the tumbling is in the shader.
 const material = new T.MeshLambertMaterial({side: T.DoubleSide, vertexColors: true});
 material.customProgramCacheKey = () => 'citywide-leaf-emitter';
 material.onBeforeCompile = s => {
  s.uniforms.leafClock = clock;
  s.vertexShader =
   'uniform float leafClock; attribute vec4 leafOrigin; attribute vec4 leafMotion;\n' +
   s.vertexShader.replace(
    '#include <begin_vertex>',
    `#include <begin_vertex>
    float radius=leafMotion.x, speed=leafMotion.y, seed=leafMotion.z, size=leafMotion.w;
    float h=leafOrigin.w, phase=fract(seed+leafClock*speed/max(h*.88,1.));
    float a=seed*62.83+phase*4.5;
    float flutter=sin(leafClock*(1.6+seed*.9)+seed*81.);
    float turn=leafClock*(1.1+seed*2.)+seed*41.;
    vec3 v=position*size;
    v.xy=mat2(cos(turn),-sin(turn),sin(turn),cos(turn))*v.xy;
    v.xz=mat2(cos(a),-sin(a),sin(a),cos(a))*v.xz;
    transformed=leafOrigin.xyz+v+vec3(radius*.56*cos(a)+phase*(1.1+radius*.53)+flutter*.19,
     max(.06,h*(.98-.94*phase)),radius*.54*sin(a)+sin(phase*6.+seed*3.)*.38);
   `
   );
 };
 const cells = new Map<string, number[][]>();
 for (const tree of (vegetation.userData.leafEmitters ?? []) as number[][]) {
  const k = Math.floor(tree[0] / 180) + '/' + Math.floor(tree[2] / 180);
  if (!cells.has(k)) cells.set(k, []);
  cells.get(k)!.push(tree);
 }
 const colors = [0xb75b23, 0xc88825, 0x9a4126, 0xd4b052, 0x80512e, 0xc06430].map(c => new T.Color(c));
 const patches: {mesh: T.Mesh<T.InstancedBufferGeometry>; base: number; full: number; centre: T.Vector3}[] = [];
 for (const trees of cells.values()) {
  const origin: number[] = [],
   motion: number[] = [],
   tint: number[] = [];
  const bounds = new T.Box3();
  for (let pass = 0; pass < 34; pass++) {
   for (const [x, y, z, h, r] of trees) {
    const treeSeed = Math.abs(Math.sin(x * 12.9898 + z * 78.233) * 43758.5453) % 1;
    // The first three passes guarantee three leaves on every deciduous crown;
    // the remaining density varies with crown size and individual shedding.
    if (pass >= 3 + Math.floor(9 + h * 0.73 + treeSeed * 12)) continue;
    const seed = (treeSeed + pass * 0.61803398) % 1;
    origin.push(x, y, z, h);
    motion.push(r, 0.58 + 1.15 * seed + 0.24 * treeSeed, seed, 0.95 + 0.9 * seed);
    colors[Math.floor(seed * colors.length)].toArray(tint, tint.length);
    if (pass === 0) {
     bounds.expandByPoint(new T.Vector3(x - r - 4, y, z - r - 4));
     bounds.expandByPoint(new T.Vector3(x + r + 4, y + h + 1, z + r + 4));
    }
   }
  }
  const geo = new T.InstancedBufferGeometry();
  geo.setAttribute(
   'position',
   new T.Float32BufferAttribute([0, 0.065, 0, -0.05, 0, 0.008, 0, -0.07, 0, 0.05, 0, 0.008, 0, 0, 0.018], 3)
  );
  geo.setAttribute('normal', new T.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
  geo.setIndex([0, 1, 4, 1, 2, 4, 2, 3, 4, 3, 0, 4]);
  geo.setAttribute('leafOrigin', new T.InstancedBufferAttribute(new Float32Array(origin), 4));
  geo.setAttribute('leafMotion', new T.InstancedBufferAttribute(new Float32Array(motion), 4));
  geo.setAttribute('color', new T.InstancedBufferAttribute(new Float32Array(tint), 3));
  geo.boundingBox = bounds;
  geo.boundingSphere = bounds.getBoundingSphere(new T.Sphere());
  const mesh = new T.Mesh(geo, material),
   full = origin.length / 4,
   base = trees.length * 3;
  mesh.name = 'Autumn deciduous leaf patch';
  geo.instanceCount = base;
  group.add(mesh);
  patches.push({mesh, base, full, centre: bounds.getCenter(new T.Vector3())});
 }
 group.userData.emitterCount = (vegetation.userData.leafEmitters ?? []).length;
 return Object.assign(group, {
  // The leaves belong to the trees: pass false while vegetation is hidden.
  update(camera: T.Camera, dt: number, shown = true) {
   const {y: fall, z: bare} = seasonAppearance.value;
   group.visible = shown && fall > 0.22 && bare < 0.73;
   if (!group.visible) return;
   clock.value += dt;
   for (const {mesh, base, full, centre} of patches) {
    const distance = centre.distanceTo(camera.position);
    mesh.geometry.instanceCount = distance < 220 ? full : distance < 550 ? Math.min(full, base * 3) : base;
   }
  }
 });
}

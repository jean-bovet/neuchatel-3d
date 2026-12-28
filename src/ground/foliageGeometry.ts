import * as THREE from 'three';

/** Thin leaf approximation for the city's single directional sun. Reuse
 * the light after shadowing instead of sampling the shadow atlas again. */
export function leafLight(shader: THREE.WebGLProgramParametersWithUniforms) {
 // Grazing views can collapse the texture to its average alpha. Preserve
 // the spray outline even when the smallest mip no longer has clear edges.
 shader.fragmentShader = shader.fragmentShader.replace(
  '#include <alphatest_fragment>',
  `
  vec2 spray=vMapUv-.5;
  float facing=abs(dot(normalize(vNormal),normalize(vViewPosition)));
  diffuseColor.a*=smoothstep(.045,.21,facing)*(1.-smoothstep(.15,.235,dot(spray,spray)));
  #include <alphatest_fragment>`
 );
 shader.fragmentShader = shader.fragmentShader.replace(
  '#include <lights_fragment_end>',
  `
  #include <lights_fragment_end>
  #if NUM_DIR_LIGHTS == 1
   float back=max(0.,-dot(normal,directLight.direction));
   float towardSun=max(0.,-dot(geometryViewDir,directLight.direction));
   float through=back*(.117+.235*towardSun*towardSun);
   reflectedLight.directDiffuse+=diffuseColor.rgb*directLight.color*vec3(1.14,1.,.52)*through;
  #endif`
 );
}

/** Original repeatable branch sprays: 40 cards / 80 triangles per canopy. */
export function createCanopyGeometry(conifer = false, cards = 40): THREE.BufferGeometry {
 let state = conifer ? 27183 : 104729;
 const random = () => {
  state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
  return state / 4294967296;
 };
 const positions: number[] = [],
  uvs: number[] = [],
  indices: number[] = [];
 const center = new THREE.Vector3(),
  normal = new THREE.Vector3(),
  right = new THREE.Vector3(),
  up = new THREE.Vector3();
 for (let i = 0; i < cards; i++) {
  const angle = i * 2.3999632297 + random() * 0.45;
  if (conifer) {
   const tier = Math.floor(i / 5),
    height = -0.85 + tier * 0.23;
   const radius = (1 - tier * 0.105) * (0.5 + random() * 0.16);
   center.set(Math.cos(angle) * radius, height + (random() - 0.5) * 0.17, Math.sin(angle) * radius);
   normal.set(Math.cos(angle) * 0.72, 0.7, Math.sin(angle) * 0.72).normalize();
  } else {
   const y = 1 - (2 * (i + 0.5)) / cards,
    r = Math.sqrt(1 - y * y);
   // Offset the leader and cluster the sprays into uneven scaffold limbs.
   const lobe = 0.12 * Math.sin(3 * angle + y) + 0.074 * Math.cos(5 * angle - 2 * y);
   const radius = (0.63 + random() * 0.23 + lobe) * r;
   center.set(Math.cos(angle) * radius + 0.13 * y, y * 0.73 + lobe * 0.43, Math.sin(angle) * radius);
   normal
    .copy(center)
    .normalize()
    .lerp(new THREE.Vector3(random() - 0.5, random() - 0.5, random() - 0.5).normalize(), 0.35)
    .normalize();
  }
  // Use a stable local basis with a varied roll; cards occupy the entire crown.
  right
   .crossVectors(normal, Math.abs(normal.y) > 0.95 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0))
   .normalize();
  up.crossVectors(right, normal).normalize();
  const roll = random() * Math.PI * 2,
   c = Math.cos(roll),
   s = Math.sin(roll),
   r0 = right.clone();
  right.multiplyScalar(c).addScaledVector(up, s);
  up.multiplyScalar(c).addScaledVector(r0, -s);
  const halfWidth = conifer ? 0.22 + (1 - Math.floor(i / 5) / 8) * 0.2 + random() * 0.06 : 0.34 + random() * 0.15;
  const halfHeight = conifer ? 0.35 + random() * 0.1 : 0.34 + random() * 0.12;
  const corners = [
   [-1, -1],
   [1, -1],
   [1, 1],
   [-1, 1]
  ];
  // Index within one spray only. Adjacent sprays need independent normals.
  const base = positions.length / 3;
  indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  for (const [x, y] of corners) {
   const p = center
    .clone()
    .addScaledVector(right, x * halfWidth)
    .addScaledVector(up, y * halfHeight);
   positions.push(p.x, p.y, p.z);
   uvs.push((x + 1) / 2, (y + 1) / 2);
  }
 }
 const geometry = new THREE.BufferGeometry();
 geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
 geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
 geometry.setIndex(indices);
 geometry.computeVertexNormals();
 geometry.computeBoundingBox();
 geometry.computeBoundingSphere();
 const sphere = geometry.boundingSphere!;
 geometry.translate(-sphere.center.x, -sphere.center.y, -sphere.center.z);
 geometry.scale(1 / sphere.radius, 1 / sphere.radius, 1 / sphere.radius);
 geometry.computeBoundingBox();
 geometry.computeBoundingSphere();
 return geometry;
}

/** Hand-drawn alpha sprig; neutral leaf tint preserves per-instance greens. */
export function createLeafTexture(): THREE.CanvasTexture {
 const canvas = document.createElement('canvas');
 canvas.width = canvas.height = 256;
 const context = canvas.getContext('2d')!;
 let state = 65537;
 const random = () => {
  state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
  return state / 4294967296;
 };
 context.lineCap = 'round';
 // Multiple fine stems and irregular paired leaves avoid square card silhouettes.
 for (let branch = 0; branch < 7; branch++) {
  const baseX = 128 + (random() - 0.5) * 35,
   baseY = 211 + (random() - 0.5) * 20;
  const endX = 29 + branch * 32 + (random() - 0.5) * 22,
   endY = 31 + random() * 55;
  context.strokeStyle = 'rgba(155,159,139,.92)';
  context.lineWidth = 2.1;
  context.beginPath();
  context.moveTo(baseX, baseY);
  context.quadraticCurveTo((baseX + endX) / 2 + 12, (baseY + endY) / 2, endX, endY);
  context.stroke();
  const dx = endX - baseX,
   dy = endY - baseY,
   length = Math.hypot(dx, dy),
   nx = -dy / length,
   ny = dx / length;
  for (let leaf = 1; leaf <= 8; leaf++) {
   const t = leaf / 9;
   for (const side of [-1, 1]) {
    const x = baseX + dx * t + nx * side * (8 + random() * 8),
     y = baseY + dy * t + ny * side * (8 + random() * 8);
    const shade = 151 + Math.round(random() * 102),
     rotation = Math.atan2(dy, dx) + side * (0.54 + 0.45 * t);
    context.save();
    context.translate(x, y);
    context.rotate(rotation);
    context.fillStyle = `rgb(${shade},${Math.min(255, shade + 5)},${Math.max(0, shade - 12)})`;
    const l = 8 + random() * 8,
     w = 4 + random() * 4;
    context.beginPath();
    context.moveTo(-l, 0);
    context.bezierCurveTo(-l * 0.41, -w * 1.4, l * 0.34, -w * 0.99, l, 0);
    context.bezierCurveTo(l * 0.27, w * 1.42, -l * 0.67, w, -l, 0);
    const fold = context.createLinearGradient(0, -w, 0, w);
    fold.addColorStop(0, 'rgba(45,66,33,.34)');
    fold.addColorStop(0.49, 'rgba(53,72,42,.22)');
    fold.addColorStop(0.52, 'rgba(255,248,169,.39)');
    fold.addColorStop(1, 'rgba(225,238,171,0)');
    context.fill();
    context.fillStyle = fold;
    context.fill();
    context.strokeStyle = 'rgba(128,142,119,.45)';
    context.lineWidth = 0.8;
    context.beginPath();
    context.moveTo(-8, 0);
    context.lineTo(8, 0);
    for (const i of [-4, 0, 4])
     for (const sign of [-1, 1]) {
      context.moveTo(i, 0);
      context.lineTo(i + 3, sign * w * 0.72);
     }
    context.stroke();
    context.restore();
   }
  }
 }
 // Distribute short sprays through the whole card; a dense irregular envelope
 // keeps the tree from reading as a hollow fan of long branches.
 for (let leaf = 0; leaf < 110; leaf++) {
  const theta = random() * Math.PI * 2,
   r = Math.sqrt(random()) * (0.93 + 0.092 * Math.sin(theta * 5));
  const x = 128 + Math.cos(theta) * r * 105,
   y = 127 + Math.sin(theta) * r * 104;
  const shade = 176 + Math.round(random() * 75);
  context.save();
  context.translate(x, y);
  context.rotate(random() * Math.PI);
  context.fillStyle = `rgb(${shade},${Math.min(255, shade + 5)},${shade - 10})`;
  context.beginPath();
  context.ellipse(0, 0, 8 + random() * 6, 4 + random() * 3, 0, 0, Math.PI * 2);
  context.fill();
  context.restore();
 }
 const texture = new THREE.CanvasTexture(canvas);
 texture.colorSpace = THREE.SRGBColorSpace;
 texture.anisotropy = 4;
 texture.name = 'Original procedural leaf sprig';
 return texture;
}

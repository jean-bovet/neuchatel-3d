import * as THREE from 'three';
import type {BuildingManifest} from '../../buildings/buildingTypes';
import {cityData, cityJson} from '../../data/cityData';
import type {Geography} from '../../data/geography';
import {canopies} from './canopies.ts';
import {finishFragment, finishes as finishSet, finishVertex} from './finishes.ts';
import {type Dated, finishIn, surveyFinish} from './surveyFinishes.ts';

// Ramparts, posts, the stadium and the mast: no residential windows, no wall finish.
const plainWalls = /-posts$|^ID_(477FA45B|FE97E6CD|92D1257E|A6268BFB|8ADE609D)/;
import {lost} from './lost.ts';
import {port} from './port.ts';
import {detailOwner, type Sample, timelines} from './timing.ts';

// Same deformation in the sun's depth pass. Collapse hidden triangles outside
// clip space so even the horizontal roof leaves no footprint or shadow.
function animate(
 material: THREE.Material,
 year: THREE.Uniform<number>,
 windows = false,
 evidence?: THREE.Uniform<boolean>,
 // Named finishes, with or without the fine grain. See finishes.ts for what
 // keeps them cheap across the whole survey.
 finishes?: 'full' | 'phone',
 eras?: THREE.Uniform<number[]>
) {
 material.customProgramCacheKey = () => 'history-blocks-' + material.type + '-' + windows + '-' + finishes;
 material.onBeforeCompile = shader => {
  shader.uniforms.blockYear = year;
  const grid = 'varying vec3 blockGrid;\n';
  const facade = windows
   ? 'blockGrid=vec3(dot(position.xz,vec2(normal.z,-normal.x)),position.y-timeline.x,facadeKind' +
     (finishes ? '+4.*blockFinish' : '') +
     ');'
   : '';
  // Descending spans describe lost port wings. Switch from growth to removal at the photograph.
  // The optional fourth component is the retirement year of a predecessor.
  // For the museum, collapse the low annexes to the outer bays and cap the central lantern.
  shader.vertexShader =
   (windows ? grid + 'attribute float facadeKind;\n' : '') +
   `uniform float blockYear;
 attribute vec4 timeline;
 ` +
   shader.vertexShader
    .replace(
     '#include <begin_vertex>',
     `
 #include <begin_vertex>
 vec2 t = timeline.yz;
 if(t.x > t.y) t = vec2(blockYear < 1946. ? t.y : t.x, 1946.);
 float amount = smoothstep(0., 1., (blockYear - t.x) / (t.y - t.x));
 if(timeline.w > 1700.) amount *= 1.-smoothstep(timeline.w-1.,timeline.w,blockYear);
 if(timeline.z == 1884. && distance(position.xz,vec2(520.,-121.)) < 60.){
  vec2 axis=vec2(.844,-.536);
  float u=dot(position.xz-vec2(520.,-121.),axis);
  transformed.xz-=axis*(u-clamp(u,-35.,35.))*(1.-smoothstep(1951.,1953.,blockYear));
  if(abs(u)<10.) transformed.y=min(position.y,mix(24.,33.,smoothstep(1886.,1887.,blockYear)));
 }
 // The Collégiale's north tower was built in 1867-68. Hold it at the choir roof until then.
 vec2 northTower = abs(position.xz - vec2(-159.3, -186.5));
 if(max(northTower.x, northTower.y) < 4.4) transformed.y = min(transformed.y, mix(64.5, 90., smoothstep(1867., 1868., blockYear)));
 transformed.y = mix(timeline.x, transformed.y, amount);
 ${facade}
 `
    )
    .replace(
     '#include <project_vertex>',
     `
 #include <project_vertex>
 if(amount <= 0.) gl_Position = vec4(2.,2.,2.,1.);
 `
    );
  if (evidence) {
   shader.uniforms.showEvidence = evidence;
   if (eras) shader.uniforms.blockEra = eras;
   shader.uniforms.keyColors = {value: [0xcb99df, 0xf2bc61, 0x64d5da].map(hex => new THREE.Color(hex))};
   // With finishes the same byte also names the material. See finishes.ts.
   shader.vertexShader =
    'attribute float sourceLevel; uniform bool showEvidence; uniform vec3 keyColors[3];\n' +
    (finishes ? finishVertex(windows).declare : '') +
    shader.vertexShader.replace(
     '#include <color_vertex>',
     finishes
      ? `#include <color_vertex>
 ${finishVertex(windows).assign}
 float level=sourceLevel-4.*blockRaw;
 if(showEvidence && level>.5) vColor.rgb=keyColors[int(level+.5)-1];`
      : '#include <color_vertex>\nif(showEvidence && sourceLevel>0.) vColor.rgb=keyColors[int(sourceLevel)-1];'
    );
  }
  // Evenly spaced reveals, glazing and mullions. Integrate to a tint in the distance.
  if (windows)
   shader.fragmentShader =
    grid +
    shader.fragmentShader.replace(
     '#include <color_fragment>',
     `
 #include <color_fragment>
 float kind = mod(blockGrid.z+.01,4.);
 bool church = kind > 1.5;
 vec2 uv = blockGrid.xy / (church ? vec2(4.6,9.) : vec2(3.15,3.45));
 vec2 edge = abs(fract(uv)-.5);
 vec2 pixel = max(fwidth(uv),vec2(.002));
 float detail = 1.-smoothstep(.14,.48,max(pixel.x,pixel.y));
 vec2 opening = 1.-smoothstep(vec2(.185,.245)-pixel*.5,vec2(.185,.245)+pixel*.5,edge);
 float glass = opening.x*opening.y*smoothstep(.005,.025+pixel.x,edge.x);
 if(church){
  float arch = length(vec2(edge.x,max(0.,fract(uv.y)-.65)*2.));
  glass *= 1.-smoothstep(.15,.19,arch);
 }
 float band = 1.-smoothstep(.0,.035+pixel.y,.5-edge.y);
 if(kind > .5) diffuseColor.rgb *= mix(vec3(.90), mix(vec3(1.-.14*band),vec3(.17,.23,.31),glass), detail);
 `
    );
  if (evidence && finishes) {
   const finish = finishFragment(finishes === 'phone', windows);
   shader.fragmentShader =
    finish.declare +
    shader.fragmentShader.replace('#include <alphamap_fragment>', finish.shade + '\n#include <alphamap_fragment>');
  }
 };
}

export async function createBlocks(_g: Geography, height: Sample, formed: Sample, phone: boolean, signal: AbortSignal) {
 signal.throwIfAborted();
 const [data, buffer, dates] = await Promise.all([
  cityJson<BuildingManifest>('/data/buildings-manifest.json'),
  cityData('/data/buildings.bin').then(r => {
   if (!r.ok) throw Error('Survey');
   return r.arrayBuffer();
  }),
  cityJson<number[]>('/data/time-blocks.json')
 ]);
 signal.throwIfAborted();
 const confidence: number[] = [];
 const spans = timelines(data.buildings, dates, formed, confidence);
 const pavilion = data.buildings.findIndex(b => b.id.includes('A668447E'));
 const evidence = new THREE.Uniform(false);
 const buildings = new THREE.Group();
 const year = new THREE.Uniform(2023);
 const depth = new THREE.MeshDepthMaterial({depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide});
 const materials: THREE.Material[] = [depth];
 // Finishes that change with the year. Each takes a slot after the named
 // finishes, and the shader reads the slot's finish for the current year.
 const dated: Dated[] = [];
 const eras = new THREE.Uniform([0, 0, 0, 0]);
 animate(depth, year);
 for (const key of ['walls', 'roofs'] as const) {
  const roof = key === 'roofs';
  const material = new THREE.MeshLambertMaterial({vertexColors: true, side: THREE.DoubleSide});
  materials.push(material);
  animate(material, year, !roof, evidence, phone ? 'phone' : 'full', eras);
  const {positions, colors} = data.meshes[key];
  const survey = new THREE.BufferGeometry();
  const position = new THREE.BufferAttribute(new Float32Array(buffer, positions.offset, positions.count), 3);
  survey.setAttribute('position', position);
  const tints = new Uint8Array(buffer, colors.offset, colors.count);
  survey.setAttribute('color', new THREE.BufferAttribute(tints, 3, true));
  const timeline = new THREE.BufferAttribute(new Float32Array(positions.count), 3);
  const facade = roof ? null : new Uint8Array(position.count).fill(1);
  const levels = new Uint8Array(position.count);
  data.buildings.forEach(({meshes, id, bounds}, i) => {
   const {firstVertex, vertexCount} = meshes[key],
    [pivot, start, end] = spans[i];
   // Ramparts, posts and the like keep plain walls. See surveyFinishes.ts.
   const finish =
    plainWalls.test(id) && !roof ? 'plain' : surveyFinish(id, roof, bounds, end, tints.subarray(3 * firstVertex));
   levels.fill(
    confidence[i] +
     1 +
     4 * (typeof finish === 'string' ? finishSet.indexOf(finish) : finishSet.length - 1 + dated.push(finish)),
    firstVertex,
    firstVertex + vertexCount
   );
   for (let j = firstVertex; j < firstVertex + vertexCount; j++) timeline.setXYZ(j, pivot, start, end);
   if (id === 'ID_') {
    const owners = new Map(data.buildings.map((record, index) => [record.id.slice(3, 11), index]));
    for (let j = firstVertex; j < firstVertex + vertexCount; j += 3) {
     const owner = owners.get(detailOwner((position.getX(j) + position.getX(j + 1) + position.getX(j + 2)) / 3));
     if (owner === undefined) continue;
     for (let k = j; k < j + 3; k++) timeline.setXYZ(k, ...spans[owner]);
     levels.fill(confidence[owner] + 1, j, j + 3);
    }
   }
   // Leave the ramparts, posts, stadium and mast free of residential windows.
   if (i === pavilion || plainWalls.test(id)) facade?.fill(0, firstVertex, firstVertex + vertexCount);
   if (id.startsWith('ID_EA00076D')) facade?.fill(2, firstVertex, firstVertex + vertexCount);
   // Faubourg de l'Hôpital 10: the survey notches its west hip where a neighbour
   // of about 1900 joins it. Press the junction into the plane of the hip, so the
   // roof is whole before the neighbour stands. An estimate (#282).
   if (id.startsWith('ID_E3D736C5'))
    for (let j = firstVertex; j < firstVertex + vertexCount; j++) {
     const hip = 1.68 * position.getX(j) - 0.85 * position.getZ(j) - 629.1;
     if (position.getY(j) > hip - 0.5) position.setY(j, hip);
    }
  });
  const batches = [survey, port(height, formed, roof), lost(height, formed, roof, spans[pavilion])];
  if (roof) batches.push(canopies(data.buildings, spans, position, height));
  if (facade) survey.setAttribute('facadeKind', new THREE.BufferAttribute(facade, 1));
  survey.setAttribute('timeline', timeline);
  for (const geometry of batches) {
   if (!geometry.getAttribute('position').count) continue;
   // Lost buildings carry their own evidence. Unclassified batches keep their materials.
   if (!geometry.hasAttribute('sourceLevel')) {
    const sources = geometry === survey ? levels : new Uint8Array(geometry.getAttribute('position').count);
    geometry.setAttribute('sourceLevel', new THREE.BufferAttribute(sources, 1));
   }
   geometry.computeVertexNormals();
   const mesh = new THREE.Mesh(geometry, material);
   mesh.castShadow = !phone;
   mesh.receiveShadow = true;
   mesh.customDepthMaterial = depth;
   buildings.add(mesh);
  }
 }
 return {
  buildings,
  update: (value: number, showEvidence: boolean) => {
   year.value = value;
   dated.forEach((finish, slot) => {
    eras.value[slot] = finishSet.indexOf(finishIn(finish, value));
   });
   evidence.value = showEvidence;
  },
  dispose: () => {
   buildings.removeFromParent();
   for (const mesh of buildings.children as THREE.Mesh[]) mesh.geometry.dispose();
   buildings.clear();
   for (const material of materials) material.dispose();
  }
 };
}

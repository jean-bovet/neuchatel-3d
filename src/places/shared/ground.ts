import * as T from 'three';
import {chateauWalk} from '../../roads/oldTownWays';
import {jardinWalk} from '../../roads/waterfrontWays';
import type {Kit, XY} from './kit';
import {litGround} from '../../rendering/cityLight';
import {releaseImageAfterUpload} from '../../rendering/releaseCopies';
import {crossingUniform, crossingPaint} from '../../roads/crossings';

// World coordinates keep the joints aligned across separately drawn ways.
// Slightly irregular rows, warm and cool blocks and fine grain fade at distance.
export const seyonGrid = 'mat2(.94,.342,-.342,.94)*roadXZ/vec2(.42,.26)';
// Approximate colours, sett sizes and spacing from street photographs.
// Use the same world-space bands on adjoining sheets and strips. The two
// components are distance along the street and offset from its drain.
// Match the shaded stone at the foot of Seyon's walls by channel ratio.
// The mask covers Treille, Moulins, Seyon and Bassin, in that order so
// the through streets keep their courses at the ends of Treille.
// West Hôpital overlaps the raised Croix walk. Coq shares its tint with
// lower Moulins, but has small dark setts between its separate drains.
export const stoneFinish = `
 float x=roadXZ.x,y=roadXZ.y;
 vec3 c=diffuseColor.rgb;
 bool centre=abs(x-18.)<123.&&abs(y+156.)<171.;
 bool walk=distance(c,vec3(1.,.871,.681)*c.r)<.016||abs(c.r-.479)<.001;
 bool setts=centre&&(distance(c,vec3(.462,.381,.279))<.003||walk&&x< -16.&&y> -65.&&c.r>.473);
 // Porphyry setts of Croix-du-Marché, laid in shallow arcs.
 bool arcs=centre&&distance(c,vec3(.1981,.1144,.0931))<.003;
 // Short courses across Neubourg below Passage des Greniers. The stones
 // become smaller and more varied in colour towards the bend.
 vec2 n=mat2(-.54,.84,.84,.54)*(roadXZ-vec2(99.22,-218.31));
 bool neubourg=centre&&walk&&abs(n.x)<4.5&&abs(n.y-11.2)<11.2;
 bool channel=neubourg&&abs(n.x-.25)<.18;
 if(neubourg)paver=channel?n.yx/vec2(.17,.12):n/(n.y<8.?vec2(.24,.16):vec2(.14,.12));
 if(setts)paver=roadXZ.yx/vec2(.16,.12);
 if(arcs){vec2 q=mat2(.97,.24,-.24,.97)*roadXZ;float s=fract(q.x/1.7)-.5;paver=vec2(q.x,q.y+.42-1.68*s*s)/vec2(.13,.115);}
 vec2 da=max(fwidth(paver),vec2(.001));
 float row=floor(paver.y);
 paver.x=paver.x*(1.+.045*sin(row*8.))+.5*mod(row,2.);
 vec3 hash=fract(floor(paver).xyx*vec3(.1031,.103,.0973));
 hash+=dot(hash,hash.yzx+33.33);
 float noise=fract((hash.x+hash.y)*hash.z);
 vec2 f=fract(paver);
 f+=.014*sin(f.yx*7.+noise*16.);
 vec2 inset=smoothstep(vec2(.008),vec2(.033+.019*noise)+da*.53,min(f,1.-f));
 vec3 stoneTone=1.+(1.-smoothstep(.28,1.,length(da)))*((noise-.5)*vec3(.18,.21,.26)
  +.36*(inset.x*inset.y-1.)+.105*(1.-inset.y)*sign(.5-f.y));
 float aa=min(.5,length(fwidth(roadXZ))*.48+.001);
 if(arcs)stoneTone=(1.+(1.-smoothstep(.3,1.1,length(da)))*((noise-.5)*vec3(.62,.42,.5)+.5*(1.-inset.x*inset.y)));
 if(setts)stoneTone*=walk?vec3(.55):vec3(.83,.56,.58);
 if(neubourg){
  stoneTone*=channel?vec3(.35,.38,.42):vec3(.48,.53,.62);
  if(!channel&&n.y>=8.){
   float detail=1.-smoothstep(.3,1.,length(da));
   stoneTone+=vec3(.22,.12,.02)*(.8+detail*(noise-.5)*2.)+.65*detail*(1.-inset.x*inset.y);
  }
 }
 bool apron=false;
 if(centre){
 vec2 lane=vec2(0.);
 if(walk){
  if(abs(c.r-.456)<.001)lane=vec2(x-.45*y,10.);
  // Rue du Trésor bends at Ancien-Hôtel-de-Ville. End the channel at
  // Halles and leave the porphyry on Croix-du-Marché untouched.
  float t=x-8.86-.125*(y+90.44)+.2*max(0.,y+90.44);
  if(y< -61.6&&y> -142.&&abs(t)<6.)lane=vec2(y+t*(.125-.2*smoothstep(-94.,-87.,y)),t);
  float m=x-60.15-.403*y+.063*min(0.,y+220.)-.79*min(0.,y+279.);
  if(y< -148.&&y> -324.&&abs(m)<6.5)lane=vec2(y+.403*x+.7*min(0.,x+51.),m);
  if(y<12.&&abs(x-min(48.+.137*y,81.2+.4*y))<9.)lane=vec2(y+.137*x+.26*min(0.,x-22.),10.);
 }
 // Stop Treille's raised stone borders at the near Bassin drain, so
 // the through courses continue across the tips of both strips.
 float b=abs(x-129.6-.49*y);
 bool lip=b<3.21&&abs(y+23.)<6.&&(abs(c.r-.565)<.001||abs(c.r-.1274)<.001);
 if(y<14.&&y> -87.&&b<6.8&&(walk||lip))lane=vec2(y+.49*x,b-3.);
 // Carry the apron across overlapping paving up to the first riser.
 bool plaza=abs(c.r-.305)<.001;
 if(c.r>.25&&c.b>.2){
  vec2 foot=mat2(.694,.72,-.72,.694)*(roadXZ-vec2(13.9,-218.9));
  if(foot.x<0.&&foot.x> -3.7&&abs(foot.y+.47)<3.6){
   apron=true;
   float sill=max(abs(foot.x+.12)-.1,abs(foot.y+.47)-1.22);
   stoneTone=mix(vec3(.19),vec3(.54,.5,.43),1.-smoothstep(-aa,aa,sill))/max(c,.1);
  }
 }
 if(x>29.&&abs(y+157.)<11.&&(walk||plaza))
 lane=vec2(x,abs(y+156.4+.12*max(0.,x-94.)+.27*min(0.,x-45.))-3.1);
 if(lane.x!=0.){
  float bar=abs(mod(lane.x,4.8)-2.4);
  vec3 base=mix(vec3(.2,.19,.18),vec3(.65,.58,.45),1.-smoothstep(.12-aa,.12+aa,bar));
  // Joint the transverse slabs and the three rows of channel stones.
  vec3 drain=vec3(.12)*(1.+.4*noise);
  if(abs(lane.y)<6.5&&(x<15.||x>80.&&y> -87.)){
   vec2 joint=abs(fract(vec2(lane.x/.16,lane.y/.14)+.5)-.5);
   drain*=.68+.32*smoothstep(.01,.065+aa,min(joint.x,joint.y));
   base*=1.-.35*(1.-smoothstep(.006,.014+aa,abs(mod(lane.y,.54)-.27)))*(1.-smoothstep(.11,.13,bar));
  }
  stoneTone=mix(base,drain,1.-smoothstep(.21-aa,.21+aa,abs(lane.y)))/max(c,.1);
 }
 }`;

// One world-scale finish for painted junctions and terrain-following strips.
// Preserve the light stone, grass and crossing paint in mixed road sheets.
// The same light stone appears on street canvases and 3D strips.
export const asphaltFinish = `
 vec2 aggregate=floor(roadXZ*32.);
 vec3 chips=fract(aggregate.xyx*vec3(.1031,.1030,.0973));
 chips+=dot(chips,chips.yzx+33.33);
 float grit=fract((chips.x+chips.y)*chips.z)-.5;
 float footprint=length(fwidth(roadXZ));
 float tarmac=(1.-smoothstep(.18,.30,diffuseColor.g))*
  (1.-smoothstep(.023,.065,abs(diffuseColor.r-diffuseColor.g)));
 float wear=sin(dot(roadXZ,vec2(.41,.79))+1.8*sin(roadXZ.y*1.3))*sin(roadXZ.x*.76);
 { vec2 paver=${seyonGrid};
 ${stoneFinish}
 if(apron||distance(diffuseColor.rgb,vec3(.468,.407,.319))<.003)diffuseColor.rgb*=stoneTone; }
 diffuseColor.rgb*=1.+grit*.27*(1.-smoothstep(.025,.11,footprint))
  +tarmac*(-.14+.038*wear*(1.-smoothstep(.18,.86,footprint)));

`;

export function finishSheet(mat: T.MeshStandardMaterial, paint = '') {
 mat.onBeforeCompile = s => {
  s.vertexShader =
   'varying vec2 roadXZ;\n' +
   s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nroadXZ=position.xz;');
  s.fragmentShader =
   'varying vec2 roadXZ;\n' +
   s.fragmentShader.replace(
    '#include <map_fragment>',
    '#include <map_fragment>\n' + paint + asphaltFinish + crossingPaint
   );
 };
 crossingUniform(mat);
 litGround(mat);
}

// A shared, terrain-following sheet avoids seams at intersecting road markings.
export function roadSheet(
 k: Kit,
 source: HTMLCanvasElement | T.DataTexture,
 x: number,
 z: number,
 w: number,
 h: number
) {
 const map = releaseImageAfterUpload(source instanceof T.DataTexture ? source : new T.CanvasTexture(source));
 if (map instanceof T.CanvasTexture) map.colorSpace = T.SRGBColorSpace;
 map.anisotropy = 8;
 const geo = new T.PlaneGeometry(w, h, Math.ceil(w), Math.ceil(h));
 geo.rotateX(-Math.PI / 2).translate(x, 0, z);
 const p = geo.attributes.position;
 for (let i = 0; i < p.count; i++) p.setY(i, k.height(p.getX(i), p.getZ(i)) + 0.32);
 geo.computeVertexNormals();
 const material = new T.MeshStandardMaterial({map, roughness: 0.94, alphaTest: 0.5});
 finishSheet(material);
 const mesh = new T.Mesh(geo, material);
 mesh.receiveShadow = true;
 return mesh;
}

// Subdivide along and across each strip so that markings follow the local slope.
export function strip(k: Kit, [x, z]: XY, [u, v]: XY, width: number, color: number, lift = 0.23) {
 const length = Math.hypot(u - x, v - z);
 if (length < 0.01) return;
 const geometry = new T.PlaneGeometry(length, width, Math.ceil(length / 1.5), Math.ceil(width / 1.5));
 geometry
  .rotateX(-Math.PI / 2)
  .rotateY(Math.atan2(z - v, u - x))
  .translate((x + u) / 2, 0, (z + v) / 2);
 const p = geometry.attributes.position;
 for (let i = 0; i < p.count; i++) p.setY(i, k.height(p.getX(i), p.getZ(i)) + lift);
 geometry.computeVertexNormals();
 k.pavement.add(geometry, [0, 0, 0], color);
}
// Bake a short falloff into the paving at the foot of a wall. The first
// endpoint is on the right as seen from the street, as in craft.front.
export function sidewalk(k: Kit, [a, b, c, d]: number[], width: number, lift: number, colour: number) {
 const L = Math.hypot(a - c, b - d),
  dx = (a - c) / L,
  dz = (b - d) / L;
 const g = new T.PlaneGeometry(L, 1, Math.ceil(L / 0.65), 6);
 const p = g.attributes.position,
  tint = new T.Color(colour),
  rgb = new Float32Array(p.count * 3);
 for (let i = 0; i < p.count; i++) {
  const u = p.getX(i) + L / 2,
   v = width * (0.5 - p.getY(i)) ** 1.5;
  const x = c + dx * u - dz * v,
   z = d + dz * u + dx * v;
  p.setXYZ(i, x, k.height(x, z) + lift, z);
  const light = 1 - 0.68 * Math.exp(-Math.max(0, v - 0.31) * 2.35);
  tint
   .clone()
   .multiplyScalar(light)
   .toArray(rgb, i * 3);
 }
 g.setAttribute('color', new T.BufferAttribute(rgb, 3));
 g.computeVertexNormals();
 k.pavement.add(g, [0, 0, 0], colour);
}
export function walk(
 k: Kit,
 path: XY[],
 width: number | number[],
 c: number,
 h = 0.23,
 finish: 'solid' | 'asphalt' = 'solid',
 spacing = 1.2,
 minLevel = -Infinity,
 apron = false,
 start = jardinWalk(path[0]),
 chateau = chateauWalk(path)
) {
 // Share the cross section at each bend to avoid triangular holes between strips.
 if (Array.isArray(width) && width.length !== path.length) throw Error('Expected one width per path point');
 const columns = Math.ceil((typeof width === 'number' ? width : Math.max(...width)) / spacing);
 const points = path.map(p => new T.Vector2(...p));
 // The Jardin Anglais walk starts at the Orangerie kerb. Its map
 // node is in the middle of the Faubourg du Lac carriageway.
 if (start) points[0].lerp(points[1], start);
 const normals = points.slice(1).map((p, i) => {
  const d = p.clone().sub(points[i]).normalize();
  return new T.Vector2(-d.y, d.x);
 });
 const offsets = points.map((_, i) => {
  const a = normals[i - 1] ?? normals[0],
   b = normals[i] ?? a;
  const n = a.clone().add(b).normalize();
  const span = typeof width === 'number' ? width : width[i];
  return n.multiplyScalar((0.5 * span) / Math.max(0.5, n.dot(b)));
 });
 // Square the station apron to the kerb below the bridge. Keep its
 // uphill section and ease the first five metres to the network lift.
 if (apron) offsets[0].set(-0.35, 4.45);
 // Estimated end of the Château setts against the stair foot and
 // fountain. Keep the existing paving lift on the sampled hill.
 const setts = chateau && c === 0xb5a690;
 if (chateau) {
  if (setts) {
   points.at(-1)!.set(-81.3, -142.1);
   offsets.at(-1)!.set(0, -2.55);
  } else {
   // End both channel strips before the apron opens out.
   points.at(-1)!.lerp(points.at(-2)!, 0.57);
  }
 }
 for (let i = 1; i < points.length; i++) {
  const steps = Math.ceil(points[i - 1].distanceTo(points[i]) / spacing);
  const geometry = new T.PlaneGeometry(1, 1, steps, columns);
  const p = geometry.attributes.position;
  for (let j = 0; j < p.count; j++) {
   const t = p.getX(j) + 0.5,
    offset = offsets[i - 1].clone().lerp(offsets[i], t);
   const q = points[i - 1]
    .clone()
    .lerp(points[i], t)
    .addScaledVector(offset, -2 * p.getY(j));
   // Follow the Pommier end section towards the fountain. A 16 cm
   // overlap covers the lip between the setts and the lowered asphalt.
   if (setts && i === points.length - 1) {
    const end = -138.56 + (q.x + 75.13) * (0.89 / 5.08) + 0.16;
    const south = T.MathUtils.lerp(points[i - 1].y - offsets[i - 1].y, points[i].y - offsets[i].y, t);
    q.y += (end - south) * Math.min(1, t * 6) * (p.getY(j) + 0.5);
   }
   const {x, y: z} = q;
   const lift = apron && i === 1 ? T.MathUtils.lerp(0.115, h, t) : h;
   p.setXYZ(j, x, Math.max(minLevel, k.height(x, z)) + lift, z);
  }
  geometry.computeVertexNormals();
  k.pavement.add(geometry, [0, 0, 0], c, finish);
 }
}

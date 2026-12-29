import * as THREE from 'three';
import type {Facade} from './buildingTypes';
import type {LandmarkDetails} from './landmarkGeometry';
import {cityPhoto} from '../ground/centreImagery';
import {terraceHeight} from '../ground/terraceHeight';

/** Gallery looking north from below the Château. The measured tangent runs
 * viewer-right to left. Distances below start at the western corner. */
export function hochberg(face: Facade, d: LandmarkDetails) {
 cityPhoto('/assets/hochberg-gabd.jpg');
 const width = face.maxU - face.minU;
 const u = (x: number) => face.maxU - x;
 const trim = (x: number, y: number, w: number, h: number, depth: number) => d.box(face, u(x), y, w, h, depth, 'stone');
 // Dressed stone around the upper openings; the painted register stays continuous.
 const bay = width / 6;
 const bottom = 45.04,
  head = 47.31,
  opening = 1.51;
 trim(width / 2, (41.59 + bottom) / 2, width, bottom - 41.59, 0.093);
 trim(width / 2, (47.69 + head) / 2, width, 47.69 - head, 0.093);
 for (let i = 0; i <= 6; i++)
  trim(
   i * bay + ((i === 0 ? 1 : i === 6 ? -1 : 0) * (bay - opening)) / 4,
   (bottom + head) / 2,
   (i === 0 || i === 6 ? 0.5 : 1) * (bay - opening),
   head - bottom,
   0.093
  );
 for (const y of [41.52, 44.91, 47.49]) {
  trim(width / 2, y, width, 0.113, 0.31);
  trim(width / 2, y - 0.094, width, 0.073, 0.205);
 }
 // Deep shadow line under the roof and a narrow projecting metal lip.
 d.box(face, u(width / 2), 47.64, width, 0.22, 0.24, 'recess');
 d.box(face, u(width / 2), 47.77, width, 0.106, 0.46, 'metal');
 d.box(face, u(width - 0.13), 44.67, 0.123, 5.93, 0.125, 'metal', 0.21);
 for (const y of [42.08, 44.73, 47.18]) trim(width - 0.13, y, 0.19, 0.082, 0.37);
 // Two lights with a single high transom, above the painted register.
 for (let i = 0; i < 6; i++) d.casement(face, u((i + 0.5) * bay), bottom, opening, head - bottom, false, true, 0.108);
 const step = width / 32;
 for (let i = 0; i < 32; i++) {
  const x = (i + 0.5) * step;
  d.blindArch(face, u(x), 41.59, step * 0.51, 0.48);
  if (i < 31) d.hochbergCorbel(face, u(x + step / 2), 40.97, step * 0.54);
 }
 for (const x of [0.25, width - 0.25])
  for (let j = 0; j < 6; j++) trim(x, 41.34 - j * 0.19, 0.48 - j * 0.046, 0.2, 0.8 - j * 0.125);
 for (const y of [33.5, 37.34])
  for (let i = 0; i < 4; i++) {
   const x = ((i + 0.5) * width) / 4;
   // Sample in front of the window where the gravel meets the facade.
   const buried = [0.36, 0.84, 1.25].some(depth =>
    [-0.78, 0, 0.78].some(offset => {
     const along = u(x) + offset;
     const east = face.p0[0] + along * face.tangent[0] + depth * face.normal[0];
     const south = face.p0[2] + along * face.tangent[2] + depth * face.normal[2];
     return (terraceHeight(east, south) ?? -Infinity) >= y - 0.09;
    })
   );
   if (buried) continue;
   d.casement(face, u(x), y, 1.49, 2.34, false, true);
  }
}

/** Project the existing attributed photo onto the limestone itself. The
 * uniform projection uses the measured west corner, no floating decal. */
export function hochbergPaint(shader: THREE.WebGLProgramParametersWithUniforms) {
 shader.uniforms.uHochberg = {value: cityPhoto('/assets/hochberg-gabd.jpg')};
 shader.fragmentShader =
  'uniform sampler2D uHochberg;\n' +
  shader.fragmentShader.replace(
   '#include <color_fragment>',
   `#include <color_fragment>
  {
   vec2 rel=vCarving.xz-vec2(-106.644,-172.496);
   float x=dot(rel,vec2(.869773,-.493453)),depth=dot(rel,vec2(.493453,.869773));
   if(x>-.03 && x<20.27 && vCarving.y>41.59 && vCarving.y<47.69 && abs(depth-.103)<.045){
    vec2 cell=vec2(x/1.06+(mod(floor((vCarving.y-41.59)/.46),2.)*.5),(vCarving.y-41.59)/.46);
    vec2 f=fract(cell),aa=max(fwidth(cell),vec2(.001));
    float joint=1.-min(smoothstep(.006,.015+aa.x,min(f.x,1.-f.x)),smoothstep(.009,.018+aa.y,min(f.y,1.-f.y)));
    float rock=fract(sin(dot(floor(vCarving*41.),vec3(17.31,45.78,62.3)))*43758.5453);
    vec3 stone=diffuseColor.rgb;
    float fade=smoothstep(0.,.048+.032*rock,min(min(x-.25,20.02-x),.855-abs(vCarving.y-43.91)));
    if(fade>0.){
     float t=clamp((x-.25)/19.77,0.,1.),v=clamp((vCarving.y-43.055)/1.71,0.,1.);
     float s=t/(.66+.34*t);
     vec2 uv=vec2(mix(201.,569.,s)/1024.,1.-mix(mix(351.,251.,v),mix(574.,508.,v),s)/778.);
     vec3 pigment=texture2D(uHochberg,uv).rgb*1.13+.009;
     diffuseColor.rgb=mix(stone,mix(pigment,stone,.065+.10*rock),fade);
    }
    diffuseColor.rgb=mix(diffuseColor.rgb,stone*.91,joint*.27);
   }
  }`
  );
}

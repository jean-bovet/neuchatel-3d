import {lampsOn} from '../../rendering/hillLight';
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {winterBare} from '../../ground/season';
import type {P} from './kit';

export const fountainTime = {value: 0};
export const breeze = {value: 1};
interface Fountain {
 /** The pool's edge, for one that is not round. */
 outline?: [number, number][];
 origin: P;
 radius: number;
 sides: number;
 count: number;
 yaw: number;
 start: number;
 reach: number;
 height: number;
 lift: number;
 thickness: number;
 surface?: T.Shape;
}

// The path parameter is elapsed flight time divided by the flight duration.
// Linear horizontal flow and constant downward acceleration give a parabola.
export function fountainWater({
 origin,
 radius,
 sides,
 count,
 yaw,
 start,
 reach,
 height,
 lift,
 thickness,
 outline,
 surface
}: Fountain) {
 const shape = surface ?? (outline && new T.Shape(outline.map(([x, z]) => new T.Vector2(x, -z))));
 const pool = (shape ? new T.ShapeGeometry(shape) : new T.CircleGeometry(radius, sides, Math.PI / 2)).rotateX(
  -Math.PI / 2
 );
 const position = pool.attributes.position;
 for (let i = 0; i < position.count; i++) pool.attributes.uv.setXY(i, position.getX(i), position.getZ(i));
 const parts: T.BufferGeometry[] = [pool];
 const flight = Math.sqrt((8 * lift) / 9.81);
 for (let i = 0; i < count; i++) {
  const angle = (2 * Math.PI * i) / count - yaw;
  const point = (u: number) => {
   const r = start + (reach - start) * u;
   return new T.Vector3(Math.cos(angle) * r, height * (1 - u) + 4 * lift * u * (1 - u), Math.sin(angle) * r);
  };
  const arc = new T.QuadraticBezierCurve3(point(0), point(0.5).add(new T.Vector3(0, lift, 0)), point(1));
  const tube = new T.TubeGeometry(arc, 32, thickness, 8);
  // TubeGeometry uses arc length. Recover the time parameter from the curve
  // and taper the stream as gravity increases the velocity near the pool.
  for (let j = 0; j <= 32; j++) {
   const centre = arc.getPointAt(j / 32);
   const u = (Math.hypot(centre.x, centre.z) - start) / (reach - start);
   const speed = Math.hypot(reach - start, 4 * lift * (1 - 2 * u) - height);
   const scale = Math.sqrt((reach - start) / speed);
   for (let n = 0; n <= 8; n++) {
    const index = j * 9 + n;
    const p = new T.Vector3().fromBufferAttribute(tube.attributes.position, index);
    p.sub(centre).multiplyScalar(scale).add(centre);
    tube.attributes.position.setXYZ(index, p.x, p.y, p.z);
    tube.attributes.uv.setXY(index, u, 10 + n / 8);
   }
  }
  parts.push(tube);
 }
 const geometry = mergeGeometries(parts);
 const material = new T.MeshStandardMaterial({roughness: 0.27, side: T.DoubleSide});
 material.customProgramCacheKey = () => 'fountain-water';
 material.onBeforeCompile = shader => {
  shader.uniforms.uFlow = fountainTime;
  shader.uniforms.uLamp = lampsOn;
  shader.uniforms.uJet = {value: new T.Vector4(count, reach, yaw, flight)};
  shader.uniforms.uRadius = {value: radius};
  shader.vertexShader =
   'varying vec2 vFlow;\n' +
   shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvFlow=uv;');
  shader.fragmentShader =
   'varying vec2 vFlow;uniform vec4 uJet;uniform float uFlow,uRadius,uLamp;\n' +
   shader.fragmentShader.replace(
    '#include <color_fragment>',
    `
   if(vFlow.y>8.){
    float phase=6.283185*(vFlow.x-uFlow/uJet.w);
    float sparkle=pow(.5+.5*sin(phase*7.+sin(phase*3.)+vFlow.y*6.),4.);
    diffuseColor.rgb=mix(vec3(.22,.52,.64),vec3(.92,1.,1.),sparkle);
   }else{
    vec2 p=vFlow;
    float stepAngle=6.283185/uJet.x;
    float sector=floor((atan(p.y,p.x)+uJet.z)/stepAngle+.5)*stepAngle-uJet.z;
    vec2 d=p-uJet.y*vec2(cos(sector),sin(sector));
    float r=length(d),edge=length(p)/uRadius;
    vec2 q=p+vec2(.12*sin(p.y*4.1+uFlow),.11*sin(p.x*5.3-uFlow*.74));
    float ripple=sin(dot(q,vec2(11.,16.))-uFlow*2.1)
                +sin(dot(q,vec2(22.,-13.))+uFlow*1.64)
                +sin(dot(q,vec2(-7.,24.))+uFlow*2.87);
    float turbulence=ripple*.33;
    float wave=sin(54.*r-10.*uFlow+turbulence*1.49+sector*.71);
    float fade=(1.-smoothstep(.05,.8,r))*(1.-smoothstep(.02,.11,fwidth(r)));
    float foam=(1.-smoothstep(.025,.148,r+.028*turbulence))*(.82+.18*turbulence);
    float sky=.54+.17*sin(q.y*2.+q.x*1.4+turbulence+uFlow*.42)+.24*turbulence;
    vec3 pool=mix(vec3(.021,.107,.105),vec3(.118,.314,.315),sky);
    pool*=1.-.45*smoothstep(.82,1.,edge);
    pool+=.255*pow(max(0.,wave),6.)*fade+.088*pow(max(0.,turbulence),5.);
    diffuseColor.rgb=mix(pool,vec3(.74,.91,.92),foam);
   }
   totalEmissiveRadiance+=diffuseColor.rgb*vec3(.18,.24,.27)*uLamp*(vFlow.y>8.?.62:.31);
  `
   );
 };
 const mesh = new T.Mesh(geometry, material);
 mesh.name = 'Fountain water';
 mesh.position.set(...origin);
 mesh.receiveShadow = true;
 // Garden jets are shut off and drained in winter. Street spouts keep running.
 return count > 2 ? winterBare(mesh) : mesh;
}

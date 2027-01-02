import * as T from 'three';
import {fountainTime, breeze} from './fountain';

const fabric = new T.PlaneGeometry(1, 1, 36, 14).translate(0.5, 0, 0);
fabric.boundingSphere = new T.Sphere(new T.Vector3(0.5, 0, 0), 1.06);
const cloth: T.MeshStandardMaterial[] = [];
function textile(taut: boolean) {
 const canvas = document.createElement('canvas');
 canvas.width = canvas.height = 256;
 const c = canvas.getContext('2d')!;
 c.fillStyle = taut ? '#c82420' : '#c22625';
 c.fillRect(0, 0, 256, 256);
 c.fillStyle = taut ? '#fffdf7' : '#fff8ed';
 c.fillRect(48, 104, 160, 48);
 c.fillRect(104, 48, 48, 160);
 c.strokeStyle = taut ? 'rgba(90,10,8,.20)' : 'rgba(255,240,201,.4)';
 c.lineWidth = 2;
 c.strokeRect(4, 4, 248, 248);
 const map = new T.CanvasTexture(canvas);
 map.colorSpace = T.SRGBColorSpace;
 map.anisotropy = 4;
 const mat = new T.MeshStandardMaterial({map, roughness: taut ? 0.66 : 0.87, side: T.DoubleSide});
 mat.onBeforeCompile = s => {
  s.uniforms.uTime = fountainTime;
  s.uniforms.uWind = breeze;
  s.vertexShader =
   `
   uniform float uTime,uWind;
   vec3 sheet(vec3 p){
    float u=p.x,v=p.y;
    float t=uTime*3.45+modelMatrix[3].x*.64+modelMatrix[3].z*.31;
    float gust=.82+.18*sin(t*.54+u*.7);
    float phase=u*8.8-t+v*${taut ? '2.3' : '.76'};
    float flutter=sin(phase)+.29*sin(u*15.-t*1.29-v*1.55);
    float lift=${taut ? '.07' : '.065'}*u*sin(phase-.72);
    return vec3(u*(.91+.025*cos(phase))${taut ? '-.135*v+.052*u*u*sin(phase)' : ''}, ${taut ? 'v-.055*u*u' : 'v-.18*u*u/uWind'}+lift,
                u*(.18*sin(t*.44)+.109*flutter*gust*sqrt(uWind)));
   }
  ` +
   s.vertexShader
    .replace(
     '#include <beginnormal_vertex>',
     `
   vec3 du=sheet(position+vec3(.002,0.,0.))-sheet(position-vec3(.002,0.,0.));
   vec3 dv=sheet(position+vec3(0.,.002,0.))-sheet(position-vec3(0.,.002,0.));
   vec3 objectNormal=normalize(cross(du,dv));
  `
    )
    .replace('#include <begin_vertex>', 'vec3 transformed=sheet(position);');
 };
 mat.customProgramCacheKey = () => `flag-${taut}`;
 return mat;
}

export function banner(width: number, height: number, taut = false) {
 const mesh = new T.Mesh(fabric, (cloth[Number(taut)] ??= textile(taut)));
 mesh.name = 'Swiss flag';
 mesh.scale.set(width, height, width);
 mesh.receiveShadow = true;
 return mesh;
}

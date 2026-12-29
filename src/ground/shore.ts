import type {DataTexture} from 'three';

// Spare green channel beside the courtyard maps. Shear along the lake
// so the long frontage fits at 3 m east and 1 m across the bank.
const left = 1200,
 top = 0,
 width = 600,
 height = 1300;
const offset = 180,
 west = -2100,
 slope = 0.5,
 step = 3;

export function paintShore(cover: DataTexture, water: number[][][]) {
 // Same OpenStreetMap ring as shore-distance (geography.json). That
 // texture is zero on land. Stroke the source line instead, leaving
 // water clipping to the existing terrain and reflector.
 const ring = water.reduce((a, b) => (a.length > b.length ? a : b));
 const canvas = document.createElement('canvas');
 canvas.width = width;
 canvas.height = height;
 const ctx = canvas.getContext('2d', {alpha: false})!;
 ctx.setTransform(slope, 1 / step, 1, 0, offset, -west / step);
 ctx.lineJoin = 'round';
 // Endpoints are mapped nodes, not offsets into a particular export.
 // Half widths and finishes approximate the adjoining place models.
 // Skip a changed or reversed run rather than crossing an unknown shore.
 function bank(from: number, to: number, radius: number, quay = false) {
  const a = ring.findIndex(p => p[0] === from),
   b = ring.findIndex(p => p[0] === to);
  if (a < 0 || b <= a || b - a > 60) return;
  ctx.strokeStyle = quay ? '#808080' : '#fff';
  ctx.lineWidth = 2 * radius;
  ctx.beginPath();
  for (let i = a; i <= b; i++) ctx.lineTo(ring[i][0], ring[i][1]);
  ctx.stroke();
 }
 // Serrières harbour arms and basin (inferred from the mapped port).
 bank(-2078.24, -1946.22, 4);
 bank(-1946.22, -1918.09, 3, true);
 bank(-1918.09, -1893.05, 4);
 // Évole and Borel, leaving the gravel beach between the rock runs.
 bank(-368.76, -196.01, 5);
 bank(-156.86, -131.91, 5);
 // Esplanade including the paved apron behind the gravel, then
 // Osterwald. Stop at the landing before the next beach.
 bank(-74.7, 116.12, 14);
 bank(116.12, 288.95, 6);
 // Port jetties, inner quay walls, southern and eastern armour.
 bank(331.97, 397.8, 5);
 bank(397.8, 401.37, 3);
 bank(401.37, 472.46, 3, true);
 bank(472.46, 462.29, 3);
 bank(462.29, 474.41, 5);
 bank(474.41, 569.93, 3, true);
 bank(569.93, 677.47, 5);
 // Jeunes-Rives beyond the Galets beach, and Nid-du-Crô basin.
 bank(917.55, 1025.12, 4);
 bank(1488.16, 1727.59, 4, true);
 const pixels = ctx.getImageData(0, 0, width, height).data;
 const {data, width: stride} = cover.image;
 for (let y = 0; y < height; y++)
  for (let x = 0; x < width; x++) data![2 * ((top + y) * stride + left + x) + 1] = pixels[4 * (y * width + x)];
}

// Submerged terrain is visible through the shallows at Osterwald.
export const shoreFinish = `
 if(courtHeight<6.){
  vec2 shore=vec2(metres.y+metres.x*${slope}+${offset}.,(metres.x+${-west}.)/${step}.);
  if(all(greaterThan(shore,vec2(.5)))&&all(lessThan(shore,vec2(${width}.,${height}.)-.5))){
   float edge=texture2D(cover,(shore+vec2(${left}.,${top}.))/vec2(2000.,1340.)).g;
   if(edge>.05){
    float rock=grain(floor(metres+clumps(metres)));
    vec3 stone=mix(vec3(.34,.31,.26),vec3(.248,.222,.188),smoothstep(.55,.95,edge));
    stone*=.77+.23*smoothstep(0.,3.,courtHeight)+mix(.14,.52,edge)*rock*(1.-smoothstep(.5,2.,pixel));
    diffuseColor.rgb=mix(diffuseColor.rgb,stone,smoothstep(.05,.48,edge));
   }
  }
 }`;

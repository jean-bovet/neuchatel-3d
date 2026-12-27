// Shared sky approximation for modelled panes and procedural city windows.
// World-space reflection keeps the horizon level while the camera orbits.
export const glazing = `
vec3 windowSky(vec3 positionWS, vec3 n, float night) {
  vec3 incident = normalize(positionWS-cameraPosition);
  vec3 ray = reflect(incident,n);
  float edge = pow(1.-clamp(abs(dot(n,incident)),0.,1.),3.);
  float height = ray.y-.085+.047*sin(12.*ray.x+6.*ray.z);
  height+=.022*sin(ray.x*37.+ray.z*19.);
  float sky = smoothstep(-.075,.17,height);
  vec3 tint = mix(vec3(.05,.062,.068),vec3(.32,.51,.72),sky);
  float dusk = 4.*night*(1.-night);
  tint = mix(tint,vec3(.59,.26,.115),dusk*(1.-smoothstep(.02,.45,abs(height))));
  return tint*(.32+.69*edge)*(1.-.95*night);
}
`;

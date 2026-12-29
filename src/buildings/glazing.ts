// Shared sky approximation for modelled panes and procedural city windows.
// World-space reflection keeps the horizon level while the camera orbits.
export const glazing = `
vec3 windowSky(vec3 positionWS, vec3 n, float night) {
  vec3 incident = normalize(positionWS-cameraPosition);
  vec2 pane=vec2(positionWS.x+.63*positionWS.z,positionWS.y);
  float bow=.013*sin(pane.x*5.3)*sin(pane.y*3.7);
  vec3 ray = reflect(incident,normalize(n+vec3(.4,1.,.6)*bow));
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

import * as THREE from 'three';

// Haze with depth, for every material that takes the scene's fog. It keeps
// the fog's own colour and density, so the amounts set with the daylight and
// the weather still mean the same at street level. Three things change:
// - the air thins with height, so a high camera sees a clearer city;
// - blue fades into the haze sooner than red, so far things turn blue before
//   they turn pale;
// - the haze brightens a little towards the sun.
// Every amount is estimated for appearance, not measured. The lake is y = 0.

// Height over the lake at which the air is 1/e as dense.
const SCALE_HEIGHT = 900;
// How fast each colour fades, about 1 on average: red slowest, blue fastest.
const FADE = [0.78, 1, 1.32];
// Share of the sunlight the haze sends back when looking towards the sun.
const SUN_GLOW = 0.03;

/** Replace three.js's fog formula. Call before the first material compiles. */
export function installHaze() {
 const chunk = THREE.ShaderChunk;
 chunk.fog_pars_vertex = /* glsl */ `
#ifdef USE_FOG
	varying float vFogDepth;
	varying vec3 vFogView;
#endif
`;
 chunk.fog_vertex = /* glsl */ `
#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
	vFogView = mvPosition.xyz;
#endif
`;
 chunk.fog_pars_fragment = /* glsl */ `
#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	varying vec3 vFogView;
	#ifdef FOG_EXP2
		uniform float fogDensity;
		const vec3 hazeFade = vec3( ${FADE.map(v => v.toFixed(2)).join(', ')} );
		// Mean density of the air along the line of sight, 1 at lake level.
		float hazeAir() {
			// Heights over the lake of the eye and of the surface. The lake's
			// mirrored camera sits below the water: its height is the eye's.
			float eye = abs( cameraPosition.y ) / ${SCALE_HEIGHT.toFixed(1)};
			float rise = dot( ( viewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz, vFogView ) / ${SCALE_HEIGHT.toFixed(1)};
			float end = max( eye + rise, 0.0 );
			float span = end - eye;
			return abs( span ) > 0.002 ? ( exp( - eye ) - exp( - end ) ) / span : exp( - eye );
		}
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif
`;
 chunk.fog_fragment = /* glsl */ `
#ifdef USE_FOG
	#ifdef FOG_EXP2
		float hazeReach = length( vFogView );
		float hazeDepth = fogDensity * hazeReach * hazeAir();
		vec3 hazeClear = exp( - hazeDepth * hazeDepth * hazeFade );
		gl_FragColor.rgb = gl_FragColor.rgb * hazeClear + fogColor * ( 1.0 - hazeClear );
		// Lit materials know the sun. The glow peaks in half-hazed air and
		// vanishes in full haze, so the horizon still meets the sky.
		#if defined( RE_Direct ) && NUM_DIR_LIGHTS > 0
			float hazeSun = max( dot( vFogView / max( hazeReach, 0.001 ), directionalLights[ 0 ].direction ), 0.0 );
			hazeSun *= hazeSun * hazeSun;
			gl_FragColor.rgb += directionalLights[ 0 ].color * ( ${SUN_GLOW.toFixed(3)} * hazeSun * hazeSun * 4.0 * hazeClear.g * ( 1.0 - hazeClear.g ) );
		#endif
	#else
		gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, smoothstep( fogNear, fogFar, vFogDepth ) );
	#endif
#endif
`;
}

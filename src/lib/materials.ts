import * as THREE from 'three';
import { U } from './env';
import { PAL } from './dims';

/** 8-step light ramp: this is what makes the shading look drawn instead of realistic. */
const ramp = new THREE.DataTexture(new Uint8Array([0, 0, 0, 30, 120, 205, 245, 255]), 8, 1, THREE.RedFormat);
ramp.minFilter = ramp.magFilter = THREE.NearestFilter; ramp.needsUpdate = true;

export function toon(p: THREE.MeshToonMaterialParameters = {}) { return new THREE.MeshToonMaterial({ gradientMap: ramp, ...p }); }

export const FOG_FRAG = /* glsl */ `
  uniform vec3 uFog; uniform float uFogD;
  vec3 haze(vec3 c, float d){ float f = 1. - exp(-uFogD*uFogD*d*d); return mix(c, uFog, f); }`;

/** Ink outline: the same shape again, slightly bigger, inside out and dark. */
export function inkMaterial(round: 0 | 1 | 2) {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide, uniforms: { ...U, uInk: { value: new THREE.Color(PAL.ink) } },
    vertexShader: /* glsl */ `
      varying float vD;
      void main(){
        mat4 m = modelMatrix * instanceMatrix;
        vec3 s = vec3(length(m[0].xyz), length(m[1].xyz), length(m[2].xyz));
        vec4 w = m * vec4(position,1.);
        vD = distance(w.xyz, cameraPosition);
        float t = min(clamp(vD*.0010, .0015, .085), .28*min(s.x,min(s.y,s.z))+.0015);
        ${round === 0 ? 'vec3 o = sign(position);' : round === 1 ? 'vec3 o = vec3(normalize(position.xz+1e-5), sign(position.y)).xzy;' : 'vec3 o = normalize(position);'}
        w = m * vec4(position + o*t/s, 1.);
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */ `varying float vD; uniform vec3 uInk; ${FOG_FRAG}
      void main(){ gl_FragColor = vec4(haze(uInk, vD*2.2),1.); 
        #include <colorspace_fragment>
      }`,
  });
}

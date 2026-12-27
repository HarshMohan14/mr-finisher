import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { U } from '../lib/env';
import { cloudTexture } from '../lib/textures';
import { rng } from '../lib/dims';

export function Sky() {
  const dome = useMemo(() => new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: { ...U },
    vertexShader: `varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: /* glsl */ `
      varying vec3 vP; uniform vec3 uTop,uMid,uLow,uSun,uSunC; uniform float uNight,uTime;
      float h(vec3 p){ return fract(sin(dot(p,vec3(12.99,78.23,37.7)))*43758.5); }
      void main(){
        vec3 d = normalize(vP); float y = max(d.y,0.);
        vec3 c = mix(uLow,uMid,smoothstep(.02,.27,y)); c = mix(c,uTop,smoothstep(.2,.72,y));
        float dayl = 1.-smoothstep(.55,.95,uNight), s = dot(d,uSun);
        c += uSunC*dayl*( .30*pow(max(s,0.),10.) + .34*smoothstep(.985,1.,s) );
        c = mix(c, vec3(1.,.97,.86), dayl*smoothstep(.99865,.9989,s));
        float n = smoothstep(.55,1.,uNight);
        vec3 m = normalize(vec3(.42,.52,-.78)); float md = dot(d,m);
        float moon = smoothstep(.99905,.9992,md)*(1.-smoothstep(.99905,.9992,dot(d,normalize(m+vec3(-.017,.012,0.)))));
        c += n*(vec3(1.,.95,.8)*moon + vec3(.35,.4,.7)*.35*smoothstep(.96,1.,md));
        vec3 g = floor(d*190.); float st = step(.9965,h(g)); vec3 q = fract(d*190.)-.5;
        c += n*st*smoothstep(.34,.05,length(q))*(.55+.45*sin(uTime*1.7+h(g+3.)*40.))*smoothstep(.08,.35,y);
        gl_FragColor = vec4(clamp(c,0.,2.),1.);
        #include <colorspace_fragment>
      }`,
  }), []);
  const { geo, mat } = useMemo(() => {
    const r = rng(12), g = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1, 0.5) as any), a: number[] = [], b: number[] = [], n = 17;
    const hero = [[-1.16, 0.33, 820, 3], [-2.02, 0.4, 720, 0], [-0.35, 0.3, 720, 1], [-2.75, 0.3, 800, 0], [1.5, 0.34, 800, 3]];
    for (let i = 0; i < n; i++) { if (hero[i]) { a.push(...hero[i]); b.push(0.05, i % 2 ? 1 : -1); continue; } const far = i > 7; a.push((i / (far ? 9 : 8)) * Math.PI * 2 + r() * 0.35 + (far ? 0.4 : 0), far ? 0.1 + r() * 0.07 : 0.17 + r() * 0.2, far ? 420 + r() * 220 : 560 + r() * 330, Math.floor(r() * 4)); b.push(far ? 0.62 : 0, r() < 0.5 ? -1 : 1); }
    g.setAttribute('aA', new THREE.InstancedBufferAttribute(new Float32Array(a), 4)); g.setAttribute('aB', new THREE.InstancedBufferAttribute(new Float32Array(b), 2)); g.instanceCount = n;
    const mat = new THREE.ShaderMaterial({
      blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, depthWrite: false, depthTest: false, side: THREE.DoubleSide, uniforms: { ...U, map: { value: cloudTexture() } },
      vertexShader: /* glsl */ `attribute vec4 aA; attribute vec2 aB; uniform float uTime; varying vec2 vU; varying float vH; varying vec3 vP;
        void main(){ float t = aA.x + uTime*.0009*(1.4-aB.x), R = 1150.;
          vec3 f = vec3(cos(t),0.,sin(t)), r = vec3(-f.z,0.,f.x);
          vec3 p = f*R + vec3(0.,aA.y*R,0.) + r*position.x*aA.z*aB.y + vec3(0.,1.,0.)*position.y*aA.z; vP = p; vH = aB.x;
          vU = (vec2(mod(aA.w,2.), 1.-floor(aA.w/2.)) + uv)*.5; gl_Position = projectionMatrix*viewMatrix*vec4(p,1.); }`,
      fragmentShader: /* glsl */ `uniform sampler2D map; uniform vec3 uLit,uShade,uLow,uSun,uSunC; uniform float uNight; varying vec2 vU; varying float vH; varying vec3 vP;
        void main(){ vec4 t = texture2D(map,vU); float s = max(dot(normalize(vP),uSun),0.);
          vec3 c = mix(uShade,uLit,smoothstep(.12,.9,t.r)); c += uSunC*pow(s,14.)*.28*(1.-smoothstep(.5,.9,uNight));
          c = mix(c,uLow,vH); gl_FragColor = vec4(c, smoothstep(.02,.6,t.a)*.97); 
        #include <colorspace_fragment>
        }`,
    });
    return { geo: g, mat };
  }, []);
  // two layers of soft hills that hide the horizon
  const hills = useMemo(() => [0, 1].map((k) => {
    const pos: number[] = [], idx: number[] = [], N = 220, R = 1050 - k * 230;
    for (let i = 0; i <= N; i++) { const t = (i / N) * Math.PI * 2, h = (46 - k * 12) + 26 * Math.sin(t * 5 + k * 2) + 15 * Math.sin(t * 13 + k) + 7 * Math.sin(t * 29); pos.push(Math.cos(t) * R, -30, Math.sin(t) * R, Math.cos(t) * R, h, Math.sin(t) * R); if (i < N) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
    const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, depthWrite: false, depthTest: false, uniforms: { ...U, k: { value: 0.62 - k * 0.32 } }, vertexShader: `void main(){ gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`, fragmentShader: `uniform vec3 uHill,uLow; uniform float k; void main(){ gl_FragColor = vec4(mix(uHill,uLow,k),1.); \n#include <colorspace_fragment>\n }` });
    return { g, m };
  }), []);
  const root = useRef<THREE.Group>(null!);
  useFrame(({ camera }) => root.current.position.set(camera.position.x, camera.position.y * 0.6, camera.position.z));
  return <group ref={root} name="sky" userData={{ noExport: true }}>
    <mesh material={dome} renderOrder={-20} frustumCulled={false}><sphereGeometry args={[1400, 32, 24]} /></mesh>
    <mesh geometry={geo} material={mat} renderOrder={-19} frustumCulled={false} />
    {hills.map((h, i) => <mesh key={i} geometry={h.g} material={h.m} renderOrder={-18 + i} frustumCulled={false} />)}
  </group>;
}

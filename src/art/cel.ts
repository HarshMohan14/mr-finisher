import { finish, grain } from './finish';
import * as THREE from 'three';

/** Shared light for the whole anime look. */
export const LIGHT = { uSun: { value: new THREE.Vector3(0.5, 0.75, 0.55).normalize() }, uRimDir: { value: new THREE.Vector3(-0.7, 0.35, -0.6).normalize() }, uRimC: { value: new THREE.Color('#ffe08a') }, uTint: { value: new THREE.Color('#ffffff') }, uHaze: { value: new THREE.Color('#bfe6ff') }, uHazeD: { value: 0.0022 } };
type Cel = { base: string; shade: string; tip?: string; rim?: number; cut?: number; fold?: number; face?: THREE.Texture; map?: THREE.Texture; side?: THREE.Side; vcol?: boolean; soft?: number; gloss?: number; alphaTest?: number };
/** Two flat tones with a hard edge, a warm rim light and real cast shadows. */
export function cel(o: Cel) {
  const C = (s: string) => new THREE.Color(s);
  const m = new THREE.ShaderMaterial({
    lights: true, side: o.side ?? THREE.FrontSide, vertexColors: !!o.vcol,
    defines: { ...(finish>=5?{LATE_SUN:1}:{}), ...(o.face ? { FACE: 1 } : {}), ...(o.map ? { MAP2: 1 } : {}), ...(o.tip ? { TIP: 1 } : {}) },
    uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.lights), ...LIGHT, uBase: { value: C(o.base) }, uShade: { value: C(o.shade) }, uTip: { value: C(o.tip ?? '#fff') }, uRim: { value: o.rim ?? 0.8 }, uCut: { value: o.cut ?? 0.08 }, uFold: { value: o.fold ?? 0 }, uSoft: { value: o.soft ?? 0.025 }, uGloss: { value: o.gloss ?? 0 }, uMap2: { value: o.face ?? o.map ?? null } },
    vertexShader: /* glsl */ `
      #include <common>
      #include <skinning_pars_vertex>
      #include <shadowmap_pars_vertex>
      varying vec3 vN2, vW2, vV2, vR, vC2; varying vec2 vU2; varying float vTip;
      #ifdef TIP
      attribute float tip;
      #endif
      void main(){
        vec3 objectNormal = normal, transformed = position; vR = position; vU2 = uv; vTip = 0.;
        #ifdef TIP
        vTip = tip;
        #endif
        vC2 = vec3(1.);
        #ifdef USE_COLOR
        vC2 = color;
        #endif
        #include <skinbase_vertex>
        #include <skinnormal_vertex>
        #include <skinning_vertex>
        #ifdef USE_INSTANCING
        mat4 im = modelMatrix*instanceMatrix;
        #else
        mat4 im = modelMatrix;
        #endif
        vec4 worldPosition = im*vec4(transformed,1.);
        vec3 transformedNormal = normalMatrix*objectNormal;
        #ifdef USE_INSTANCING_COLOR
        vC2 *= instanceColor;
        #endif
        vN2 = normalize(mat3(im)*objectNormal); vW2 = worldPosition.xyz; vV2 = cameraPosition - worldPosition.xyz;
        gl_Position = projectionMatrix*viewMatrix*worldPosition;
        #include <shadowmap_vertex>
      }`,
    fragmentShader: /* glsl */ `
      #include <common>
      #include <packing>
      #include <lights_pars_begin>
      #include <shadowmap_pars_fragment>
      #include <shadowmask_pars_fragment>
      uniform vec3 uBase,uShade,uTip,uSun,uRimDir,uRimC,uTint,uHaze; uniform float uRim,uCut,uFold,uSoft,uGloss,uHazeD; uniform sampler2D uMap2;
      varying vec3 vN2, vW2, vV2, vR, vC2; varying vec2 vU2; varying float vTip;
      ${grain}
      float h3(vec3 p){ p = fract(p*.3183099+.1); p *= 17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
      float ns(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.-2.*f); return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
      void main(){
        vec3 N = normalize(vN2), V = normalize(vV2); if(!gl_FrontFacing) N = -N;
        float nl = dot(N,uSun), sh = getShadowMask();
        if(uFold>0.){ // drawn cloth creases: long angular shapes that run across the body
          vec3 q = vec3(vR.x*8.+vR.y*4.*sign(vR.x), vR.y*21.-abs(vR.x)*19., vR.z*9.+sign(vR.x)*3.); float f = ns(q+ns(q*.55)*1.5); nl -= smoothstep(.535,.575,f)*uFold; }
        vec3 b = uBase*vC2, s = uShade*vC2;
        #ifdef MAP2
        vec4 t2 = texture2D(uMap2,vU2); b *= t2.rgb; s *= t2.rgb;
        #endif
        #ifdef TIP
        float tk = smoothstep(.70,.97,vTip+nl*.13); b = mix(b,uTip,tk); s = mix(s,uTip*vec3(.72,.5,.45),tk*.8);
        #endif
        #if !defined(CLAY) && !defined(TURF)
        vec2 wall=vW2.xy+vW2.z*vec2(.82,-.67);
        float wash=.91+.135*broken(wall*.65)+.06*valueField(wall*5.3)+.05*speckle(wall*39.);
        b*=wash;s*=wash;
        #endif
        float lit = smoothstep(uCut-uSoft,uCut+uSoft,nl)*mix(1.,sh,step(0.,nl)*.0+1.);
        vec3 c = mix(s,b,lit); c = mix(c, s*vec3(.80,.78,.90), smoothstep(-.42,-.47,nl)*.75);
        #ifdef LATE_SUN
        // Soft skylight fills the corridor while a low sun warms the exposed edges.
        vec3 shadeBlue=mix(s*vec3(.56,.68,.94),b*vec3(.88,.89,1.01),.42);
        vec3 warm=b*(vec3(.75,.66,.62)+.39*uRimC);
        float direct=smoothstep(-.06,.215,nl)*sh;
        c=mix(shadeBlue,warm,direct);
        c*=mix(.82,1.,smoothstep(-.58,.17,nl));
        #ifdef TURF
        c=b*mix(vec3(.29,.51,.76),vec3(1.16,1.03,.85),direct);
        #endif
        #ifdef CLAY
        c=b*mix(vec3(.43,.49,.69),vec3(1.12,1.05,.96),.36*direct+.64*sh);
        #endif
        #endif
        #ifdef FACE
        if(vU2.x>.002&&vU2.x<.998&&vU2.y>.002&&vU2.y<.998){ vec4 f2 = texture2D(uMap2,vU2); c = mix(c, f2.rgb/max(f2.a,.001)*mix(vec3(.80,.72,.86),vec3(1.),lit), f2.a); }
        #endif
        float fr = 1.-max(dot(N,V),0.); c += uRimC*uRim*smoothstep(.58,.64,fr)*smoothstep(.05,.2,dot(N,uRimDir))*.62*(.35+.65*b);
        if(uGloss>0.) c += uGloss*smoothstep(.90,.93,dot(N,normalize(uSun+V)))*sh;
        c *= uTint; float d = length(vV2); c = mix(c,uHaze,1.-exp(-uHazeD*uHazeD*d*d));
        gl_FragColor = vec4(c,1.);
        #include <colorspace_fragment>
      }`,
  });
  return m;
}
/** Ink line around a shape. Works on skinned bodies too. */
export function inkLine(color = '#22143c', k = 0.0017, max = 0.03) {
  return new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { ...LIGHT, c: { value: new THREE.Color(color) }, k: { value: k }, mx: { value: max } },
    vertexShader: `#include <common>\n#include <skinning_pars_vertex>\nuniform float k,mx; varying float vD; void main(){ vec3 objectNormal = normal, transformed = position;\n#include <skinbase_vertex>\n#include <skinnormal_vertex>\n#include <skinning_vertex>\n
      #ifdef USE_INSTANCING\nmat4 im = modelMatrix*instanceMatrix;\n#else\nmat4 im = modelMatrix;\n#endif\n vec4 w = im*vec4(transformed,1.); vD = distance(w.xyz,cameraPosition); float f = projectionMatrix[1][1]; w.xyz += normalize(mat3(im)*objectNormal)*clamp(vD*k*2.4/f,.0004,mx); gl_Position = projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `uniform vec3 c,uHaze; uniform float uHazeD; varying float vD; void main(){ gl_FragColor = vec4(mix(c,uHaze,1.-exp(-uHazeD*uHazeD*vD*vD*2.)),1.);\n#include <colorspace_fragment>\n }` });
}

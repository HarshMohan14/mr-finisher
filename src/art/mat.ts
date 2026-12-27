import {finish} from './finish';
import * as THREE from 'three';
import { LIGHT } from './cel';
/** Extra light controls: how strong the painted sky reflection, bounce light and rims are. */
export const ENV = { uSkyT: { value: new THREE.Color('#2a6fe0') }, uSkyH: { value: new THREE.Color('#d9f1ff') }, uGnd: { value: new THREE.Color('#86c43a') }, uSunC: { value: new THREE.Color('#fff0cf') }, uRim2: { value: new THREE.Color('#7fd4ff') }, uRim2Dir: { value: new THREE.Vector3(0.8, 0.1, -0.45).normalize() }, uAmb: { value: 1 } };
/** Procedural sky for reflections: blue above, bright horizon, soft clouds, grass below and a sun that blurs with roughness. */
export const SKY = /* glsl */ `
  uniform vec3 uSkyT,uSkyH,uGnd,uSunC;
  float hh(vec3 p){ p = fract(p*.3183099+.1); p *= 17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
  float nz(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.-2.*f); return mix(mix(mix(hh(i),hh(i+vec3(1,0,0)),f.x),mix(hh(i+vec3(0,1,0)),hh(i+vec3(1,1,0)),f.x),f.y),mix(mix(hh(i+vec3(0,0,1)),hh(i+vec3(1,0,1)),f.x),mix(hh(i+vec3(0,1,1)),hh(i+vec3(1,1,1)),f.x),f.y),f.z); }
  vec3 skyRefl(vec3 d, float r, vec3 sun){ float w = mix(.03,.6,r); vec3 c = mix(uSkyH,uSkyT,smoothstep(0.,.75,d.y)); float cl = nz(d*vec3(3.,7.,3.)+4.)*.6+nz(d*vec3(7.,15.,7.))*.4; c = mix(c,vec3(1.),smoothstep(.48,.62,cl)*(1.-r)*.8*smoothstep(0.,.2,d.y)); c = mix(uGnd*.55,c,smoothstep(-w,w,d.y)); float s = max(dot(d,sun),0.); c += uSunC*(pow(s,mix(900.,6.,sqrt(r)))*mix(7.,.35,sqrt(r))); return c; }`;
export type Kind = 'skin' | 'cloth' | 'hair' | 'leather' | 'metal' | 'eye' | 'wood' | 'teeth';
type M = { kind: Kind; base: string; shade: string; sub?: string; rough?: number; spec?: number; refl?: number; sheen?: number; weave?: number; tip?: string; paint?: THREE.Texture; iris?: [string, string]; bump?: number; map?: THREE.Texture; side?: THREE.Side; skinned?: boolean; nmap?: THREE.Texture; dmap?: THREE.Texture; cut?: number; accent?: string; accentShade?: string };
export function mat(o: M) {
  const C = (s: string) => new THREE.Color(s), K = o.kind.toUpperCase();
  return new THREE.ShaderMaterial({ lights: true, side: o.side ?? THREE.FrontSide, defines: { [K]: 1, ...(finish>=7?{VARNISH:1}:{}), ...(o.paint ? { PAINT: 1 } : {}), ...(o.map ? { MAPT: 1 } : {}), ...(o.nmap ? { NMAP: 1 } : {}) },
    uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.lights), ...LIGHT, ...ENV, uBase: { value: C(o.base) }, uShade: { value: C(o.shade) }, uSub: { value: C(o.sub ?? '#d6452a') }, uTip: { value: C(o.tip ?? '#e7b04a') }, uR: { value: o.rough ?? 0.6 }, uSpec: { value: o.spec ?? 0.3 }, uRefl: { value: o.refl ?? 0.2 }, uSheen: { value: o.sheen ?? 0 }, uWeave: { value: o.weave ?? 0 }, uBump: { value: o.bump ?? 0 }, uPaint: { value: o.paint ?? null }, uMapT: { value: o.map ?? null }, uNm: { value: o.nmap ?? null }, uDm: { value: o.dmap ?? null }, uCut: { value: o.cut ?? 0.06 }, uAcc: { value: C(o.accent ?? '#ffffff') }, uAccS: { value: C(o.accentShade ?? '#9a90c0') }, uI1: { value: C(o.iris?.[0] ?? '#5a2410') }, uI2: { value: C(o.iris?.[1] ?? '#e8963a') } },
    vertexShader: /* glsl */ `
      #include <common>
      #include <skinning_pars_vertex>
      #include <shadowmap_pars_vertex>
      attribute vec4 aux; varying vec3 vN,vW,vV,vR,vT;
      #ifdef NMAP
      varying mat3 vM;
      #endif
      varying vec2 vU; varying vec4 vA;
      void main(){ vec3 objectNormal = normal, transformed = position; vR = position; vU = uv; vA = aux;
        #include <skinbase_vertex>
        #include <skinnormal_vertex>
        #include <skinning_vertex>
        #ifdef NMAP
        #ifdef USE_SKINNING
        vM = mat3(modelMatrix)*mat3(skinMatrix);
        #else
        vM = mat3(modelMatrix);
        #endif
        #endif
        vec4 worldPosition = modelMatrix*vec4(transformed,1.); vec3 transformedNormal = normalMatrix*objectNormal; vN = normalize(mat3(modelMatrix)*objectNormal); vW = worldPosition.xyz; vV = cameraPosition-vW;
        gl_Position = projectionMatrix*viewMatrix*worldPosition;
        #include <shadowmap_vertex>
      }`,
    fragmentShader: /* glsl */ `
      #include <common>
      #include <packing>
      #include <lights_pars_begin>
      #include <shadowmap_pars_fragment>
      #include <shadowmask_pars_fragment>
      uniform vec3 uBase,uShade,uAcc,uAccS,uSub,uTip,uSun,uRimDir,uRimC,uRim2,uRim2Dir,uTint,uHaze,uI1,uI2; uniform float uR,uSpec,uRefl,uSheen,uWeave,uBump,uHazeD,uAmb,uCut; uniform sampler2D uPaint,uMapT,uNm,uDm; varying vec3 vN,vW,vV,vR,vT;
      #ifdef NMAP
      varying mat3 vM;
      #endif
      varying vec2 vU; varying vec4 vA; ${SKY}
      vec3 bumpN(vec3 n, float h, float k){ vec3 dx = dFdx(vW), dy = dFdy(vW), r1 = cross(dy,n), r2 = cross(n,dx); float det = dot(dx,r1); vec3 g = sign(det)*(dFdx(h)*r1+dFdy(h)*r2); return normalize(abs(det)*n-k*g); }
      float ggx(float nh, float a){ float a2 = a*a, d = nh*nh*(a2-1.)+1.; return a2/(3.1416*d*d); }
      void main(){
        vec3 N = normalize(vN), V = normalize(vV); float ao = vA.g, ink = 0., acc = 0.;
        #ifdef NMAP
        { vec3 q = texture2D(uNm,vU).xyz*2.-1.; N = normalize(mix(N,normalize(vM*q),.67)); vec3 dd = texture2D(uDm,vU).rgb; ao *= dd.r; ink = 1.-dd.g; acc = smoothstep(.65,.35,dd.b); }
        #endif
        if(!gl_FrontFacing) N = -N; float  dist = length(vV), fine = 1.-smoothstep(1.2,5.,dist*projectionMatrix_f);
        vec3 b = mix(uBase,uAcc,acc), s = mix(uShade,uAccS,acc); float R = uR, sp = uSpec;
        float dye=.942+.079*nz(vR*5.87)+.042*nz(vR*38.12);
        b*=dye;s*=dye;
        R=clamp(R+(dye-1.)*.61,.055,.99);
        #ifdef RIBBON
        float rolled=1.-smoothstep(.04,.09,min(vU.y,1.-vU.y));
        float cuff=1.-smoothstep(.017,.029,abs(vU.x-.87));
        b=mix(b,vec3(.91,.092,.024),max(rolled,cuff));
        s=mix(s,vec3(.54,.034,.018),max(rolled,cuff));
        #endif
        #ifdef SCHOOL_TIE
        float weave=fract(vR.y*14.-vR.x*6.);
        float dash=(1.-smoothstep(.055,.105,abs(weave-.4)))*.87;
        b=mix(b,vec3(1.,.69,.17),dash);
        s=mix(s,vec3(.63,.30,.08),dash);
        #endif
        #ifdef MATCH_KIT
        vec2 ph=vec2(vR.x+vR.z*.31,vR.y);
        float panel=fract(ph.y*16.+abs(ph.x)*8.);
        float piping=smoothstep(.86,.94,panel)*(1.-smoothstep(8.,23.,dist));
        b*=1.-.11*piping;
        s*=1.-.18*piping;
        #endif
        #ifdef PADS
        float seam=1.-smoothstep(.004,.009,abs(vR.y-.435));
        seam*=1.-smoothstep(.19,.23,abs(vR.x));
        b=mix(b,vec3(.82,.097,.037),seam);
        s=mix(s,vec3(.39,.03,.04),seam);
        #endif
        #ifdef MAPT
        vec3 mt = texture2D(uMapT,vU).rgb; b *= mt; s *= mt;
        #endif
        #ifdef CLOTH
        { vec2 q = vec2(vR.x+vR.z*.7,vR.y)*uWeave; fine *= 1.-smoothstep(.12,.34,max(fwidth(q.x),fwidth(q.y))); float wv = sin(q.x*6.283)*sin(q.y*6.283), big = nz(vR*vec3(26.,18.,26.))*.6+nz(vR*vec3(60.,44.,60.))*.4; N = bumpN(N,wv*.00028*fine+big*.0032,uBump); float th = .5+.5*wv; b *= mix(1.,.90+.16*th,fine); s *= mix(1.,.84+.26*th,fine); }
        #endif
        #ifdef LEATHER
        { float g = nz(vR*420.)*.5+nz(vR*210.)*.5; N = bumpN(N,g*.0009*fine+nz(vR*70.)*.0012,uBump); b *= .94+.10*g; }
        #endif
        #ifdef SKIN
        { float g = nz(vR*vec3(520.))*.6+nz(vR*vec3(260.))*.4; N = bumpN(N,g*.00009*fine,1.); R = mix(uR,uR*.72,vA.b); }
        #endif
        float nl = dot(N,uSun), sh = getShadowMask(), nv = max(dot(N,V),.001); vec3 Hh = normalize(uSun+V); float nh = max(dot(N,Hh),0.), fr = pow(1.-nv,5.);
        #ifdef EYE
        { vec2 e = vU; float r = length(e); vec3 scl = mix(vec3(.99,.975,.96),vec3(.80,.70,.74),smoothstep(.35,1.05,r)); float a = atan(e.y,e.x); float fib = nz(vec3(cos(a)*9.,sin(a)*9.,r*5.)); vec3 ir = mix(uI1,uI2,smoothstep(.55,-.75,e.y/.50)*.85+.25*(fib-.5)); ir = mix(ir,uI2*1.25,smoothstep(.30,.20,abs(r-.27))*.35*fib); float iR = .50; ir = mix(ir,vec3(.10,.04,.06),smoothstep(iR-.10,iR-.01,r)); ir = mix(ir,vec3(.025,.012,.03),1.-smoothstep(.185,.205,r)); vec3 c = mix(ir,scl,smoothstep(iR-.012,iR+.012,r)); float lid = smoothstep(.62,.05,e.y+r*.12)*.45+.55; c *= mix(vec3(.50,.40,.58),vec3(1.),lid)*mix(.72,1.,ao);
          c *= .80+.22*smoothstep(-.3,.4,nl); vec3 rf = reflect(-V,N); c += skyRefl(rf,.05,uSun)*(.05+.35*fr); c = mix(c,vec3(1.),smoothstep(.125,.105,length((e-vec2(-.17,.20))*vec2(1.,.86)))); c = mix(c,vec3(1.,.97,.9),.85*smoothstep(.06,.045,length(e-vec2(.19,-.21)))); gl_FragColor = vec4(c*uTint,1.);
          #include <colorspace_fragment>
          return; }
        #endif
        #ifdef PAINT
        vec4 pt = vec4(0.); if(vU.x>.002&&vU.x<.998&&vU.y>.002&&vU.y<.998) pt = texture2D(uPaint,vU);
        #endif
        #ifdef HAIR
        { float st = nz(vec3(vU.x*34.,vU.y*2.2,vA.a*40.))*.6+nz(vec3(vU.x*78.,vU.y*3.,vA.a*17.))*.4; b *= .62+.80*st; s *= .66+.68*st; N = bumpN(N,st*.0008*(1.-smoothstep(.05,.22,fwidth(vU.x)*34.*.25)),1.); float tp = smoothstep(.80,1.02,vU.y+(st-.5)*.24)*step(.30,fract(vA.a*7.3)); b = mix(b,uTip,tp*.75); s = mix(s,uTip*.45,tp*.7); }
        #endif
        float lit = smoothstep(uCut-.09,uCut+.09,nl)*mix(1.,sh,.92); // drawn edge, but with a soft shoulder
        vec3 amb = mix(uGnd*.55,mix(uSkyH,uSkyT,.35),N.y*.5+.5); vec3 dark = s*(.62+.62*amb*uAmb), light = b*(.78+.30*smoothstep(.0,.95,nl)); 
        #ifdef SKIN
        light = b*(.90+.20*max(nl,0.)); dark = mix(dark,s*vec3(1.12,.92,.92),.4);
        #endif
        vec3 c = mix(dark,light,lit); c *= mix(vec3(.42,.34,.50),vec3(1.),smoothstep(0.,.95,ao));
        c = mix(c,s*.58,ink*.76);
        #ifdef CLOTH
        // Soft sky fill keeps the batting side legible. Dot screen is close-up only.
        c += b*.215*(1.-lit)*ao;
        vec2 xy = mat2(.88,.47,-.47,.88)*gl_FragCoord.xy*.26;
        float dotInk=1.-smoothstep(.16,.32,length(fract(xy)-.5));
        c *= 1.-.19*dotInk*(1.-lit)*(1.-smoothstep(2.5,5.,dist));
        #endif 
        #ifdef SKIN
        { float band = exp(-pow((nl-.05)/.13,2.)); c += uSub*band*.17*mix(.4,1.,sh); float thin = pow(max(dot(-uSun,V),0.),3.); c += uSub*thin*vA.r*.5; c = mix(c,c*vec3(1.08,.86,.84),vA.a*.55); }
        #endif
        #ifdef PAINT
        c = mix(c,(pt.rgb/max(pt.a,.001))*mix(vec3(.70,.62,.80),vec3(1.),lit),pt.a);
        #endif
        #ifdef HAIR
        { vec3 T = normalize(cross(N,cross(normalize(dFdx(vU.y)*dFdx(vW)+dFdy(vU.y)*dFdy(vW)+1e-6),N))); float th = sqrt(max(0.,1.-pow(dot(T,Hh),2.))); float sft = nz(vec3(vU.x*40.,3.,vA.a*30.))-.5; float h1 = pow(max(0.,sin(acos(clamp(dot(T,Hh)+sft*.22+.08,-1.,1.)))),90.), h2 = pow(max(0.,sin(acos(clamp(dot(T,Hh)+sft*.3-.14,-1.,1.)))),24.); c += (vec3(.62,.62,.9)*h1*.34+b*h2*1.1)*lit*ao; c += uTip*pow(1.-nv,3.)*.28*smoothstep(.0,.5,dot(N,uRimDir)); }
        #else
        { float D = ggx(nh,R*R), F = .04+.96*pow(1.-max(dot(V,Hh),0.),5.); c += uSunC*min(D*F*sp*4.,1.6)*lit; }
        #endif
        { vec3 rf = reflect(-V,N); float f = mix(uRefl,1.,fr*.6)*uRefl; c += skyRefl(rf,R,uSun)*f*mix(.3,1.,ao)*mix(.55,1.,lit); 
        #ifdef METAL
        c = mix(c,skyRefl(rf,R,uSun)*uBase,.62);
        #endif
        }
        c += (mix(b,vec3(1.),.35))*uSheen*pow(1.-nv,2.6)*(.35+.65*lit)*ao;
        float e = 1.-nv; c += uRimC*smoothstep(.52,.74,e)*smoothstep(0.,.35,dot(N,uRimDir))*.55*(.4+.6*b)*ao; c += uRim2*smoothstep(.74,.90,e)*smoothstep(0.,.4,dot(N,uRim2Dir))*.62*(.35+.65*b)*ao;
        #ifdef BALL_COVER
        c+=b*.48;
        #endif
        #if defined(VARNISH) && (defined(WOOD) || defined(BALL_COVER))
        // A second, non-metallic specular lobe above the grain or leather.
        // Dielectric F0 is .04 for IOR 1.5. Attenuate the base for lost energy.
        float Fcoat=.04+.96*pow(1.-max(0.,dot(Hh,V)),5.);
        float Rc=.205+.10*nz(vR*125.);
        float Dcoat=ggx(nh,Rc*Rc);
        float gv=nv*sqrt(max(.0001,nl*nl*(1.-Rc*Rc)+Rc*Rc));
        float gl=max(0.,nl)*sqrt(nv*nv*(1.-Rc*Rc)+Rc*Rc);
        float coatK=min(1.85,Dcoat*Fcoat*.5*max(0.,nl)/max(.001,gv+gl))*sh;
        vec3 lacquer=skyRefl(reflect(-V,N),Rc,uSun);
        c=c*(1.-.62*Fcoat)+.68*coatK*uSunC+lacquer*(.029+.34*fr);
        #endif
        c *= uTint; c = mix(c,uHaze,1.-exp(-uHazeD*uHazeD*dist*dist)); gl_FragColor = vec4(c,1.);
        #include <colorspace_fragment>
      }`.replace('dist*projectionMatrix_f', 'dist*.75') });
}

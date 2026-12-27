import {finish} from './finish';
import { modelURL } from './assets';
import * as T from 'three';
import { LIGHT } from './cel';
import { mat } from './mat';
import { prep } from './gear';

type Source = { vertices: number; parts: [number, string, string, number, number][] };
type HeadData = { src: Source; buffer: ArrayBuffer };
let source: Promise<HeadData> | undefined;
export function loadHeads() {
  return source ??= Promise.all(['json', 'bin'].map(async ext => {
    const r = await fetch(modelURL('academy.' + ext));
    if (!r.ok) throw new Error('Cannot load the character sculpt: '+r.status);
    return ext === 'json' ? r.json() : r.arrayBuffer();
  })).then(([src, buffer]) => ({src, buffer}));
}

type Palette = { skin: string; shade: string; hair: string; strands: string; glint: string; iris: string };
const profiles: Record<string, Palette> = {
  fast: { skin:'#c47b46', shade:'#773429', hair:'#291925', strands:'#512334', glint:'#ff663d', iris:'#af3923' },
  swing: { skin:'#db9057', shade:'#8a462e', hair:'#19203d', strands:'#305476', glint:'#5fe0d6', iris:'#106162' },
  seam: { skin:'#ab683d', shade:'#602e22', hair:'#201b26', strands:'#343238', glint:'#b8ca65', iris:'#6d5524' },
  spin: { skin:'#efa769', shade:'#ac5736', hair:'#301537', strands:'#5a3368', glint:'#df9eff', iris:'#6b309e' },
  hero: { skin:'#ee9855', shade:'#a7483a', hair:'#221d40', strands:'#393562', glint:'#ffb63b', iris:'#843b1b' },
};

// Ink, sclera, catchlights and golden cloth are part of the actual Blender sculpt.
// Merge them into one draw per head. All colour attributes use linear RGB.
function portraitMaterial() {
  return new T.ShaderMaterial({
    uniforms:{...LIGHT},side:T.DoubleSide,defines:{LOOK:finish},
    vertexShader:`
    attribute vec3 tint, dark; attribute float surface;
    varying vec3 N,V,A,B,local; varying float kind;
    void main(){
      vec4 wp=modelMatrix*vec4(position,1.);
      N=normalize(mat3(modelMatrix)*normal); V=cameraPosition-wp.xyz;
      local=position;A=tint;B=dark;kind=surface;gl_Position=projectionMatrix*viewMatrix*wp;
    }`,
    fragmentShader:`
    varying vec3 N,V,A,B,local; varying float kind;
    uniform vec3 uSun,uTint,uHaze;uniform float uHazeD;
    void main(){
      vec3 v=normalize(V), n=normalize(N); if(dot(n,v)<0.) n=-n;
      float x=dot(n,uSun),f=1.-max(0.,dot(n,v)),d=length(V);
      float level=.27*smoothstep(-.45,.55,x)+.54*smoothstep(-.05,.10,x)+.19*smoothstep(.35,.84,x);
      vec3 c=mix(B,A,level);
      if(kind<.5) c=A;
      else {
        vec2 pt=mat2(.88,.47,-.47,.88)*gl_FragCoord.xy*.26;
        float dots=1.-smoothstep(.16,.33,length(fract(pt)-.5));
        c*=1.-.23*dots*(1.-level)*(1.-smoothstep(2.,5.,d));
        float edge=smoothstep(.38,.92,f);
        vec3 side=normalize(vec3(v.z+.00001,0.,-v.x));
        vec3 kick=mix(vec3(1.,.43,.10),vec3(.18,.59,1.),smoothstep(-.2,.3,dot(side,n)));
        float h=max(0.,dot(n,normalize(uSun+v)));
        if(kind>1.5&&kind<2.5) {
          c+=vec3(.052,.045,.095)*smoothstep(.76,.91,h)*(.56+.44*level);
          c+=kick*edge*.55*smoothstep(-.3,.3,n.y);
          #if LOOK >= 6
            // A broken band of reflected sky along the swept locks.
            float sweep=local.y+.032*local.x*local.x-.25*local.z;
            float band=1.-smoothstep(.32,1.18,abs(sweep-12.4));
            float ends=smoothstep(-.5,.65,sin(local.x*2.6+local.y*.6));
            c+=vec3(.080,.103,.18)*band*(.4+.6*ends)*(.38+.62*level);
          #endif
        } else {
          c+=vec3(1.,.68,.35)*pow(h,45.)*.16;
          c+=kick*edge*.36;
        }
        #if LOOK >= 6
          if(kind<1.5&&A.g<.7){
            // Painted warmth below the eyes, soft shadow under the headband,
            // and a narrow print highlight high on the cheek.
            vec2 cheek=(vec2(abs(local.x),local.y)-vec2(5.6,1.92))*vec2(.36,.76);
            float flush=exp(-dot(cheek,cheek))*smoothstep(3.,7.,local.z);
            c=mix(c,c*vec3(1.13,.70,.84),flush*.83);
            c*=1.-.23*smoothstep(6.3,9.2,local.y);
            c+=vec3(1.,.65,.33)*.11*flush*smoothstep(.22,.52,cheek.y)*level;
            c+=vec3(.027,.013,.052)*(1.-level)*smoothstep(-2.,7.,local.y);
          }
          if(kind>2.5){
            float fold=sin(local.y*3.+local.z*1.7+sin(local.x*.53));
            c*=.95+.075*fold*(1.-smoothstep(3.,8.,d));
          }
        #endif
        c*=1.-.42*smoothstep(.83,.99,f);
      }
      c*=mix(uTint,vec3(1.),.36); c=mix(c,uHaze,1.-exp(-uHazeD*uHazeD*d*d));
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`
  });
}
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
export function fitHead(data:HeadData,id:string,joints:Record<string,T.Vector3>,fielder=-1) {
  const palette=profiles[id], {src,buffer}=data;
  const f32=new Float32Array(buffer), bytes=new Int8Array(buffer);
  const faces=new Uint32Array(buffer,src.vertices*16);
  const p:number[]=[],n:number[]=[],a:number[]=[],b:number[]=[],m:number[]=[],tri:number[]=[];
  const swatches:Record<string,[string,string?,number?]>={
    Skin:[palette.skin,palette.shade,1], Ear:[palette.shade,'#682534',1],
    Hair:[palette.hair,'#100e21',2],Lock:[palette.strands,palette.hair,2],
    Sheen:[palette.glint,palette.strands,2], Gold:['#ffcc23','#dc6909',3],Honey:['#df760d'],
    Ink:['#160f20'],Eye:['#fff7ee','#c6aabc',1],Walnut:['#401c1c'],Amber:[palette.iris],Caramel:['#f49e48'],
    White:['#ffffff'],'Warm white':['#fff0d7'],Sepia:['#511e29'],Umber:['#8a4134'],Lip:['#b15139'],
  };
  const trims:Record<string,[string,string]>={fast:['#f13428','#970e2a'],swing:['#29dac9','#177099'],seam:['#222541','#13132c'],spin:['#8745cf','#49225a']};
  if(id!=='hero'){
    const [trim,dim]=fielder>=0?(fielder%2?['#f9c320','#e47916']:['#f95134','#9b2327']):trims[id];
    swatches.Gold=[trim,dim,3];swatches.Honey=[id==='swing'?'#fcf9ea':id==='seam'?'#68d85b':'#ffcb38'];
    swatches.Caramel=[palette.glint];
  }
  function vert(pt:T.Vector3,nm:T.Vector3,sw:string) {
    const [light,shadow=light,role=0]=swatches[sw];
    p.push(pt.x,pt.y,pt.z); n.push(nm.x,nm.y,nm.z);
    a.push(...new T.Color(light).toArray());b.push(...new T.Color(shadow).toArray());m.push(role);
  }
  for(const [group,sw,name,start,count] of src.parts){
    const other=id!=='hero', sharp=id==='fast', broad=id==='seam', cheeky=id==='spin';
    if(other && ((group===4&&/Knot|Loop/.test(name)) || (fielder<0 && group===3 && !/foundation|fill|nape/.test(name)))) continue;
    if((sharp||broad) && /teeth|reflection|Smile • lip/.test(name)) continue;
    const first=faces[start],offset=p.length/3;
    let last=first;
    for(let i=start;i<start+count;i++){const k=faces[i];last=Math.max(last,k);tri.push(offset+k-first)}
    for(let k=first;k<=last;k++){
      const j=4*k,z=j*4+12;
      const pt=V(f32[j],f32[j+1],f32[j+2]);
      const nm=V(bytes[z],bytes[z+1],bytes[z+2]).normalize();
      if(other) {
        // Deform the sculpt AND the ink lines together, including the eye decals.
        const {x,y,z}=pt, jaw=1-T.MathUtils.smoothstep(y,-6,3);
        const mouth=Math.exp(-.32*(y+2.5)**2)*T.MathUtils.smoothstep(z,5,9);
        const eyes=Math.exp(-.20*(y-4.6)**2)*T.MathUtils.smoothstep(z,4,7);
        pt.x*=broad?1.04+.17*jaw:sharp?1+.065*jaw:cheeky?1.02-.11*jaw:.93;
        pt.y+=jaw*(sharp?-.72:broad?-1.3:cheeky?.8:-.23);
        pt.y+=mouth*(sharp||broad?-.49*(y+2.51)-.047*x*x:cheeky?.15*x:.06*x);
        pt.y+=eyes*(cheeky?.20:sharp?-.18:broad?-.24:-.08)*(y-4.6);
        if(group===2 && name.includes('Brow')){
          if(!name.includes('tapered')) pt.y-=.27;
          pt.y+=cheeky?(x<0?1.15:-.36):sharp?-.5:broad?-.23:.28;
          pt.z+=.1;
        }
        if(group===4) {
          pt.x*=1.035;
          pt.z*=1.048;
          pt.y+=.22;
        }
        if(group===3){
          if(fielder>=0) {
            const top=Math.max(0,pt.y-9);
            pt.x+=(fielder%3-1)*top*.26;
            pt.y-=top*(.08+(fielder%4)*.12);
          } else pt.y*=cheeky?.96:broad?.84:.92;
          pt.z-=.44;
        }
      }
      vert(pt,nm,sw);
    }
  }
  const geo=new T.BufferGeometry();
  for(const [name,arr] of Object.entries({position:p,normal:n,tint:a,dark:b,surface:m}))
    geo.setAttribute(name,new T.Float32BufferAttribute(arr,name==='surface'?1:3));
  geo.setIndex(tri);
  const portrait=new T.Mesh(geo,portraitMaterial());
  portrait.name='Academy • '+id;portrait.castShadow=true;
  portrait.scale.setScalar(id==='spin'?.0098:.0103);portrait.position.z=-.012;
  const neck=new T.Mesh(prep(new T.CylinderGeometry(.058,.066,1,20)),mat({kind:'skin',base:palette.skin,shade:palette.shade}));
  neck.name='Neck';neck.castShadow=true;
  const k=V(0,.031,-.146);
  if(joints.knot) joints.knot.copy(joints.head).add(k);
  const up=V(0,1,0);
  return {portrait,neck,align(lower:T.Vector3,upper:T.Vector3) {
    const dy=upper.clone().sub(lower);
    neck.position.copy(lower).lerp(upper,.44);neck.position.z-=.013;
    neck.scale.y=dy.length()+.087;neck.quaternion.setFromUnitVectors(up,dy.normalize());
  }};
}

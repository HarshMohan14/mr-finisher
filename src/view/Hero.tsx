import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import type { Game } from '../game/game';
import { HIT_Z, LEAD } from '../game/game';
import { FOG_FRAG } from '../lib/materials';
import { U } from '../lib/env';
import type { Char2, Pose2 } from '../art/char2';
import { makeBat, twoHands, placeBat } from '../art/gear';

/** Ink outline for ordinary meshes. */
export const ink = new THREE.ShaderMaterial({
  side: THREE.BackSide, uniforms: { ...U, uInk: { value: new THREE.Color('#2a1b3d') } },
  vertexShader: `varying float vD; void main(){ vec4 w = modelMatrix*vec4(position,1.); vec3 n = normalize(mat3(modelMatrix)*normal); vD = distance(w.xyz,cameraPosition); w.xyz += n*clamp(vD*.0021,.006,.06); gl_Position = projectionMatrix*viewMatrix*w; }`,
  fragmentShader: `varying float vD; uniform vec3 uInk; ${FOG_FRAG} void main(){ gl_FragColor = vec4(haze(uInk,vD),1.);\n#include <colorspace_fragment>\n }`,
});
export function part(g: THREE.BufferGeometry, m: THREE.Material, parent: THREE.Object3D, line = true) {
  const o = new THREE.Mesh(g, m); o.castShadow = true; o.receiveShadow = true; if (line) o.add(new THREE.Mesh(g, ink)); parent.add(o); return o;
}
export const HERO_AT = new THREE.Vector3(-.595, 0, HIT_Z+.31);
type Grip = { hand: number[]; blade: number[]; yaw: number; height: number; lean: number; roll: number };
const key = (hand:number[],blade:number[],yaw:number,height=.824,lean=.23,roll=0):Grip =>
  ({hand,blade,yaw,height,lean,roll});
const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
const vec=(a:number[],b:number[],t:number)=>a.map((x,i)=>mix(x,b[i],t));
const smooth=(t:number)=>THREE.MathUtils.smoothstep(t,0,1);
function blend(a:Grip,b:Grip,t:number) {
  return key(vec(a.hand,b.hand,t), vec(a.blade,b.blade,t), mix(a.yaw,b.yaw,t),
    mix(a.height,b.height,t),mix(a.lean,b.lean,t),mix(a.roll,b.roll,t));
}
// Local X points to the bowler. Z points across the crease towards the ball.
// Each stroke travels through a different exit and finish, on the same clock.
const strokes:Record<string,[Grip,Grip]>={
  slam: [key([.54,1.24,.13],[.95,.39,-.12],1.24,.828,.08,-.12),key([.32,1.52,-.16],[-.61,.66,-.58],1.55,.824,0,-.17)],
  run: [key([.43,.96,.26],[.67,-.61,.32],.78,.80,.26),key([.35,1.05,.22],[.87,-.26,.14],.87,.82,.23)],
  pull: [key([.49,1.24,.07],[.94,.06,-.46],1.39,.813,.04,-.1),key([.14,1.38,-.4],[-.84,.26,-.52],1.86,.83,.1,-.18)],
  cut: [key([.22,1.25,.52],[.18,.24,1],.53),key([.42,1.49,.18],[.88,.51,-.22],1.04,.84,.08)],
  sweep: [key([.54,.68,.08],[.95,-.21,-.33],1.43,.62,.32,-.22),key([.32,1.14,-.28],[-.64,.19,-.73],1.68,.72,.22)],
  scoop: [key([.08,1.26,.49],[-.52,.61,.59],.37,.70,-.1,.12),key([-.22,1.47,.34],[-.87,.50,.05],.09,.76,-.08,.02)],
  whirl: [key([.54,1.26,.12],[.82,.64,0],1.3,.82,.02),key([.24,1.56,-.08],[0,1,0],1.62,.83,-.08)]
};
const ready = key([-.07,.94,.36],[-.45,-.90,.07],.29);
const lift = key([-.20,1.13,.27],[-.42,.88,-.14],.22,.81,.30);
function strike(g:Game,style:string) {
  const [line,y]=g.ballAt(1);
  const low=style==='sweep'||style==='scoop'||y<.4;
  const cross=style==='pull'||style==='cut'||style==='sweep';
  const reach=cross?.13+line*.56:THREE.MathUtils.clamp(.32+line*.50,.21,.43);
  const dy=cross?(y<.4?.41:y<.8?.21:.07):y>1?.17:y<.40?.575:.39;
  const hand=[style==='scoop'?.37:.25,y+dy,reach];
  return key(hand,[HERO_AT.z-HIT_Z-.065-hand[0],-dy,line-HERO_AT.x-reach],
    style==='scoop'?.42:cross?1.13:.85,low?.67:.81,low?.44:.25,cross?-.14:-.03);
}

export function Hero({g,hero}:{g:Game;hero:Char2}){
  const bat=useMemo(()=>{const b=makeBat();b.name='Willow';return b},[]);
  const st=useMemo(()=>({wag:-1000}),[]);
  useEffect(()=>g.on(e=>{if(e.type==='waggle')st.wag=g.now}),[g,st]);
  useFrame(()=>{
    const t=g.phase==='menu'?U.uTime.value:g.gt;
    const menu=g.phase==='menu',won=g.phase==='won',lost=g.phase==='lost';
    const root=hero.root; root.name='Batter';
    root.position.copy(HERO_AT);root.rotation.y= Math.PI/2;
    let pose=ready, head=.99,look=.09,air=1;
    const style=(g.played??g.real).pose;
    if(menu||won||lost){
      root.rotation.y=menu?Math.PI+.42:Math.PI-.14;
      pose=lost?key([-.21,.89,.25],[-.39,-.95,.2],-.07,.813,.33)
        :won?key([.24,1.6,.26],[.57,.91,.14],.15,.84,-.08)
        :key([.19,1.02,.37],[.64,.82,-.34],-.14,.85,.03);
      if(won) root.position.y=.23*Math.abs(Math.sin(t*5));
      head=menu?-.34:0;look=lost?.40:-.085;
    }else{
      const turn=g.face*Math.PI/180;
      const u=(g.now-g.tRel)/g.travel;
      let start=blend(ready,lift,smooth((u+.1)/.57));
      if(g.now-st.wag<355&&g.now>=st.wag) start=blend(start,lift,.42*Math.sin(Math.PI*(g.now-st.wag)/355));
      if(g.holding) start=key([-.1,1.29,.36],[-.64*Math.cos(t*9),.82,.43*Math.sin(t*9)],.14);
      start.yaw-=turn*.21;
      pose=start;
      head=1.16-turn*.11;
      look=.07+.40*smooth(u);
      if(g.swing>=0){
        const contact=strike(g,style);
        // Hit-stop freezes exactly at LEAD. Flight then uses the same slowed clock as the ball.
        const elapsed=g.phase==='stop'?LEAD:g.flight?LEAD+1000*g.ft:g.now-g.swing;
        const after=elapsed-LEAD;
        const [exit,end]=strokes[style]??strokes.slam;
        const takeoff=style==='whirl'?key([-.1,1.29,.36],[-.53,.76,.4],.14):lift;
        if(after<0){
          const fraction=smooth(elapsed/LEAD);
          pose=blend(takeoff,contact,fraction);
          pose.blade[2]+=Math.sin(fraction*Math.PI)*.63;
        }else if(after<135) pose=blend(contact,exit,1-(1-after/135)**2);
        else pose=blend(exit,end,smooth((after-135)/255));
        if(style==='whirl'&&after>135){
          const w=smooth((after-135)/600),a=w*2*Math.PI;
          pose.blade=vec(exit.blade,[Math.cos(a),.26,Math.sin(a)],smooth((after-135)/155));
        }
        const finish=smooth(after/300);
        pose.yaw-=turn*.26*finish;head-=turn*.68*finish;
        look=mix(.48,style==='run'?.12:-.26,finish);
        air=1+1.35*Math.sin(Math.PI*smooth(after/600));
      }
    }
    const idle=g.swing<0||menu||won||lost;
    const y=pose.height+(idle?.005*Math.sin(t*4.2):0);
    const stance:Pose2={
      hips:[0,y,0],hipsR:[.14,pose.yaw*.43,0],chestR:[pose.lean,pose.yaw,pose.roll],
      headR:[look,head,0],...twoHands(pose.hand,pose.blade),
      elbL:[.69,.05,.9],elbR:[-.93,-.33,-.4],
      footL:[.31,.085,.03],footR:[-.265,.085,0],fyL:.54,fyR:.02,
      kneeL:[.64,0,.8],kneeR:[-.27,0,1],
      wind:menu?[.95,.18,-.25]:[-.39,.23,-.93],flap:air
    };
    hero.pose(stance,t);
    placeBat(bat,pose.hand,pose.blade,menu||won||lost?[0,.1,1]:[1,.26,.05]);
  });
  return <primitive object={hero.root}><primitive object={bat}/></primitive>;
}

import { useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { MathUtils } from 'three';
import type { BowlerId, Game } from '../game/game';
import { Char2, type Pose2 } from '../art/char2';
import { KIT, POSES } from '../art/kits';
import { makeBall } from '../art/gear';

export type Attack = Record<BowlerId,Char2>;
export async function loadAttack():Promise<Attack>{
  const players=await Promise.all(Object.keys(KIT).map(async id=>{
    const player=await Char2.load(id+'2',KIT[id].over);
    player.root.name='Bowler '+id;
    player.root.visible=false;
    return [id,player] as const;
  }));
  return Object.fromEntries(players) as Attack;
}

const smooth=(t:number)=>MathUtils.smoothstep(t,0,1);
function blend(a:Pose2,b:Pose2,t:number):Pose2 {
  const out:Record<string,number|number[]>={};
  for(const k of Object.keys({...a,...b}) as (keyof Pose2)[]){
    const l=a[k]??b[k]!,r=b[k]??a[k]!;
    out[k]=typeof l==='number'?MathUtils.lerp(l,r as number,t)
      :l.map((v,i)=>MathUtils.lerp(v,(r as number[])[i],t));
  }
  return out as Pose2;
}

// All coordinates are relative to the bowler. His right arm is on screen left.
function delivery(g:Game,ch:Char2,ms:number){
  const id=g.bowler, pace=id==='fast', spin=id==='spin', curve=id==='swing';
  const h=ch.J.hips.y, t=spin?ms*.79:ms, speed=pace?5.2:spin?2.05:curve?4.1:3.5;
  const run=Math.min(1150,g.c.read), p=MathUtils.clamp(ms+run,0,run)/1000;
  const stride=pace?1.28:spin?.86:1.12;
  const move=smooth(p/.2), tail=smooth((t-80)/540);
  const [x,y,z]=g.opponent.release;
  const root=ch.root, side=-.51;
  const dz=ms<0?(p-run/1000)*speed:Math.min(.65,t/1000)*speed*(1-.56*Math.min(1,t/650));
  root.position.set(side+(curve?-.13:spin?.15:0)*Math.min(1,Math.abs(dz)/2)-.35*tail,0,z-.20+dz);
  const a=p*speed*Math.PI/stride, swing=Math.sin(a)*move, lift=Math.cos(a)*move;
  const drive:Pose2={
    hips:[0,h-.05+.05*Math.abs(lift),0],hipsR:[.15,-.2*swing,0],chestR:[.12+.09*move,.30*swing,0],headR:[.045,0,0],
    gripR:[-.22,h+.31+.14*swing,.25+.25*swing],gripL:[.24,h+.28-.14*swing,.25-.25*swing],
    footL:[.135,.087+.29*Math.max(0,lift),.40*swing],footR:[-.135,.087+.29*Math.max(0,-lift),-.4*swing],
    fpL:.77*Math.max(0,lift),fpR:.77*Math.max(0,-lift),curlL:.55,curlR:.98,
    elbL:[.58,-.45,-.85],elbR:[-.58,-.45,-.85],axR:[.35,1,.1]
  };
  if(t< -470)return drive;
  const gather:Pose2={
    ...drive,hips:[0,h+(spin?.0:.075),0],chestR:[-.10,spin?-.76:.56,.08],hipsR:[0,.37,0],
    gripR:[-.12,h+.4,.35],gripL:[.16,h+.67,.43],
    footL:[.12,spin?.26:.49,.26],footR:[-.10,.16,-.34],fpL:.3,fpR:.66,kneeL:[.15,.67,1]
  };
  const takeoff=curve?{...gather,...POSES.swing}:gather;
  if(t< -300)return blend(drive,takeoff,smooth((t+470)/170));
  const reach:Pose2={
    ...drive,hips:[0,h-.055,0],hipsR:[0,.49,0],chestR:[-.03,spin?-.26:.51,.12],
    gripL:[.15,h+.95,.33],gripR:[spin?-.62:-.45,h+.39,-.49],
    footL:[.14,.16,.53],footR:[-.15,.105,-.42],fpL:-.24,fpR:.32,elbR:[-1,0,-.45]
  };
  if(t< -144)return blend(takeoff,reach,smooth((t+300)/156));
  const release:Pose2={
    ...drive,...(pace?POSES.fast:spin?POSES.spin:{}),
    hips:[0,h-.068,0],hipsR:[.13,spin?-.38:.08,0],
    chestR:[pace?.24:.1,spin?-.55:curve?.24:-.07,spin?-.15:pace?-.30:-.23],
    headR:[.11,.02,-.05],gripL:[.36,h+.09,.24],gripR:[x-side,y,.20],axR:[.88,.06,.45],
    elbR:[-1,.16,-.43],footL:[.115,.085,spin?.27:.39],footR:[-.14,.24,-.48],
    fpR:.81,fpL:0,fyR:spin?-.45:-.18
  };
  if(t<0){
    const k=1+t/144, o=blend(reach,release,smooth(k));
    // Overarm arc behind the head. Straightening the elbow brings the ball
    // exactly to the game's release point, including on a paused redelivery.
    o.gripR![1]+=.25*Math.sin(Math.PI*k);
    o.gripR![2]-=.23*Math.sin(Math.PI*k);
    return o;
  }
  const follow:Pose2={
    ...release,hips:[0,h-.11,0],chestR:[pace?.82:.48,-.67,-.21],
    headR:[.16,.07,0],gripR:[.23,h+.04,.52],gripL:[.42,h+.30,-.29],
    footL:[.1,.088,-.11],footR:[-.18,.55,-.63],fpR:1.25,curlR:.24,axR:[.45,.82,.08]
  };
  if(t<210){
    const k=t/210, o=blend(release,follow,smooth(k));
    o.gripR![2]+=.44*Math.sin(k*Math.PI);
    o.curlR=1-.8*smooth(t/32);
    return o;
  }
  const finish:Pose2={
    ...drive,hips:[0,h-.08,0],chestR:[.24,-.23,0],hipsR:[.1,-.21,0],headR:[-.05,0,0],
    footR:[-.18,.085,.24],footL:[.2,.085,-.21],fpL:.1,fpR:0,
    gripL:[.30,h-.05,.19],gripR:[-.23,h-.11,.25],curlR:.35
  };
  return blend(follow,finish,smooth((t-210)/375));
}

export function Bowler({g,attack}:{g:Game;attack:Attack}){
  const held=useMemo(()=>{const b=makeBall(.071);b.name='Ball in hand';return b},[]);
  const players=useMemo(()=>Object.values(attack),[attack]);
  useFrame(()=>{
    const active=attack[g.bowler], show=!['menu','won','lost'].includes(g.phase);
    for(const player of players)player.root.visible=show&&player===active;
    held.visible=show&&g.phase==='ready';
    if(!show)return;
    active.pose(delivery(g,active,g.now-g.tRel),g.gt);
    const {J,W,root}=active;
    held.position.copy(J.gripR).sub(J.handR).applyQuaternion(W.handR.q).add(W.handR.p).add(root.position);
    held.quaternion.copy(W.handR.q);
  });
  return <>{players.map(c=><primitive key={c.root.uuid} object={c.root}/>)}<primitive object={held}/></>;
}

import { modelURL } from './assets';
import { Char2 } from './char2';
import { fitHead } from './academy';
import { KIT } from './kits';
import { FIELDERS } from '../game/game';

// A single light skin and sculpt are shared by seven independently posed rigs.
export async function loadFielders(){
  const asset=async (name:string)=>{
    const r=await fetch(modelURL('academy-'+name));
    if(!r.ok)throw new Error('Missing fielder asset '+name);
    return name.endsWith('.bin')?r.arrayBuffer():r.json();
  };
  const [model,body,src,buffer]=await Promise.all(['player.json','player.bin','far.json','far.bin'].map(asset));
  return FIELDERS.map((_,i)=>{
    const profile=['seam','spin','swing','fast','spin','seam','swing'][i];
    const kit=KIT[profile].over;
    const gold=i%2===1;
    const shirt=gold ? {base:'#ffb620',shade:'#cc5128',accent:'#752138',accentShade:'#471831'}:
      {base:'#f14a32',shade:'#ab2631',accent:'#fadc51',accentShade:'#dd831b'};
    const player=new Char2(model,body,{
      skin:kit.skin,shirt,trim:{base:shirt.accent,shade:shirt.accentShade},
      pants:{base:'#39365d',shade:'#20173c',accent:shirt.base,accentShade:shirt.shade},
      shoe:{base:'#fff6e3',shade:'#9f97ba'},shoe2:{base:shirt.base,shade:shirt.shade}
    },undefined,true);
    player.sculpt=fitHead({src,buffer},profile,player.J,i);
    player.bones.head.add(player.sculpt.portrait);
    player.root.add(player.sculpt.neck);
    player.root.name='Fielder '+(i+1);
    player.root.scale.setScalar([.98,.93,.91,.99,.92,1,.96][i]);
    return player;
  });
}

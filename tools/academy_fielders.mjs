// Offline LOD bake. Meshoptimizer is already in the locked three.js toolchain.
// Keep joint weights and part boundaries, so the same IK and shaders work.
import {MeshoptSimplifier as opt} from 'meshoptimizer';
import fs from 'node:fs';
await opt.ready;
const dir='public/models/';
for (const face of [false,true]){
  const id=face?'academy':'swing2', file=dir+(face?'academy-far':'academy-player');
  const info=JSON.parse(fs.readFileSync(dir+id+'.json','utf8'));
  const bytes=fs.readFileSync(dir+id+'.bin');
  const offset=face?info.vertices*16:info.offs[6];
  const I=new Uint32Array(bytes.buffer,bytes.byteOffset+offset,(bytes.length-offset)/4);
  const stride=face?4:3;
  const P=new Float32Array(bytes.buffer,bytes.byteOffset,(face?info.vertices:info.n)*stride);
  const remap=new Map(), indexes=[], parts=[];
  for(const group of (face?info.parts:info.groups)) {
    const [mat,start,count]=face?[group[2],group[3],group[4]]:group;
    if(face?/hatch|hem|Knot|Loop|blade of light|seam|Nostril|accent|reflection|crease|Brow • line|Brow • cut/.test(mat)
      :/eye|teeth|ink|face|hair|lace|In$|tread/.test(mat))continue;
    const fraction=face?.044:.17;
    const min=face?24:100;
    const reduced=opt.simplify(I.slice(start,start+count),P,stride,Math.min(count,Math.max(min*3,Math.floor(count*fraction/3)*3)),.055,['Sparse'])[0];
    if(!reduced.length)continue;
    parts.push(face?[...group.slice(0,3),indexes.length,reduced.length]:[mat,indexes.length,reduced.length,0]);
    for(const i of reduced){
      if(!remap.has(i))remap.set(i,remap.size);
      indexes.push(remap.get(i));
    }
  }
  const blocks=[],offs=[];
  let size=0;
  for(const [j,width] of (face?[16]:[12,8,8,4,4,4]).entries()){
    const block=Buffer.alloc(width*remap.size),start=face?0:info.offs[j];
    for(const [from,to] of remap)bytes.copy(block,width*to,start+from*width,start+(from+1)*width);
    blocks.push(block);offs.push(size);size+=block.length;
  }
  offs.push(size);
  blocks.push(Buffer.from(Uint32Array.from(indexes).buffer));
  const result=face?{vertices:remap.size,parts}:{...info,groups:parts,n:remap.size,tri:indexes.length/3,offs,maps:{}};
  fs.writeFileSync(file+'.json',JSON.stringify(result));
  fs.writeFileSync(file+'.bin',Buffer.concat(blocks));
  console.log(file,remap.size,'vertices,',indexes.length/3,'triangles');
}

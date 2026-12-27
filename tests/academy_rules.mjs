// npm install, then node tests/academy_rules.mjs. No DOM, WebGL or test library needed.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import ts from 'typescript';
const code=ts.transpileModule(fs.readFileSync(new URL('../src/game/game.ts',import.meta.url),'utf8'),{
  compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}
}).outputText;
const {Game,CHASES,BALLS,HIT_Z,LEAD}=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,a+' differs from '+b);
let seed=1399;
const sample=()=>((seed=Math.imul(1664525,seed)+1013904223)>>>0)/4294967296;
assert.equal(LEAD,60);
assert.equal(CHASES.length,7);
for(let index=-1;index<7;index++){
  for(let round=0;round<6;round++){
    const g=new Game(undefined,sample);
    g.start(index);
    for(let i=0;i<12;i++){
      const ub=g.bounceU, [x,y,z]=g.ballAt(0), [bx,by,bz]=g.ballAt(ub);
      const [hx,hy,hz]=g.ballAt(1), mid=g.ballAt(ub/2);
      near(by,.036);near(bz,g.bounce);assert.ok(Math.abs(g.bounce-BALLS[g.type].bounce)<=.45+1e-9,'legal length');assert.ok(g.dev===1||g.dev===-1);
      if(g.type==='yorker')assert.ok(g.bounce>6);
      near(hx,g.line);near(hy,BALLS[g.type].hitY);near(hz,HIT_Z);
      if(g.bowler==='swing')assert.ok((mid[0]-(bx+x)/2)*g.dev>.25);
      else near(mid[0],(bx+x)/2);
      if(g.bowler==='spin')assert.ok(g.ballAt(ub*.25)[1]>y);
      if(g.bowler==='seam'||g.bowler==='spin')assert.ok(Math.sign((hx-bx)/(hz-bz)-(bx-x)/(bz-z))===(g.bowler==='spin'?1:-1)*g.dev,'turn matches the hint');
      if(g.bowler==='seam'||g.bowler==='spin')assert.ok(Math.abs((hx-bx)/(hz-bz)-(bx-x)/(bz-z))>.03);
      const rel=g.tRel,travel=g.travel;
      g.update(rel);
      if(i===0){g.redo();g.update(g.tRel);assert.equal(g.phase,'bowl')}
      const key=g.ideal;
      for(let k=0;k<10;k++) {
        g.update(g.tRel+travel*k*.09);
        near(g.ballNow()[2],z+(HIT_Z-z)*k*.09);
        near(g.travel,travel);
      }
      g.update(key);g.down(key);
      g.update(key+59);assert.equal(g.phase,'bowl');
      g.update(key+60);assert.equal(g.phase,'stop');
      near(g.ballNow()[2],HIT_Z);
      for(let j=0;j<180&&['stop','flight','after'].includes(g.phase);j++) g.update(g.now+58);
      assert.ok(['ready','won','lost'].includes(g.phase));
      if(g.phase!=='ready')break;
    }
  }
}
console.log('PASS • 7 chases + nets, 6 runs each • trajectory, pause, bounce and 60 ms contact');

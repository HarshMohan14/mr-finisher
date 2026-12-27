// Procedural one-shots. No audio downloads or continuously running sources.
export const mood = { heat: 0, playing: false };
let ac: AudioContext | undefined;
let out: GainNode, noise: AudioBuffer;
let muted = false, paused = false;
const level = .76;
export const sound = {
  get muted() { return muted; },
  wake() {
    if (!ac) {
      try { ac = new AudioContext({latencyHint:'interactive'}); } catch { return; }
      out = ac.createGain();
      out.gain.value = muted ? 0 : level;
      const guard = ac.createDynamicsCompressor();
      guard.threshold.value = -11;
      guard.knee.value = 6;
      guard.ratio.value = 5;
      guard.attack.value = .003;
      guard.release.value = .10;
      out.connect(guard).connect(ac.destination);
      noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
      const data = noise.getChannelData(0);
      for (let i=0;i<data.length;i++) data[i]=Math.random()*2-1;
    }
    if (!paused && ac.state === 'suspended') void ac.resume();
  },
  mute(m:boolean) {
    muted=m;
    if (ac) out.gain.setTargetAtTime(m?0:level, ac.currentTime, .012);
  },
  pause(p:boolean) {
    paused=p;
    if (ac) void (p?ac.suspend():ac.resume());
  },
};

// Short attack prevents clicks. Every source stops at the end of its decay.
function envelope(ctx:AudioContext,t:number,d:number,peak:number,rise=.002) {
  const a=ctx.createGain();
  a.gain.setValueAtTime(0,t);
  a.gain.linearRampToValueAtTime(peak,t+rise);
  a.gain.exponentialRampToValueAtTime(.00005,t+d);
  a.gain.linearRampToValueAtTime(0,t+d+.004);
  a.connect(out);
  return a;
}
function mode(hz:number,end:number,d:number,gain:number,delay=0) {
  if(!ac||muted||paused)return;
  const t=ac.currentTime+delay, o=ac.createOscillator();
  o.frequency.setValueAtTime(hz,t);
  o.frequency.exponentialRampToValueAtTime(end,t+d);
  o.connect(envelope(ac,t,d,gain));
  o.start(t);o.stop(t+d+.005);
}
function air(from:number,to:number,d:number,gain:number,rise=.002,delay=0) {
  if(!ac||muted||paused)return;
  const t=ac.currentTime+delay,s=ac.createBufferSource(),f=ac.createBiquadFilter();
  s.buffer=noise; f.type='bandpass';f.Q.value=1.05;
  f.frequency.setValueAtTime(from,t);
  f.frequency.exponentialRampToValueAtTime(to,t+d);
  s.connect(f).connect(envelope(ac,t,d,gain,rise));
  s.start(t,Math.random()*(.98-d));s.stop(t+d+.005);
}
// A dry blade crack, a hollow willow resonance and a low impact.
// Slight variation avoids identical transients on successive hits.
function willow(grade:string){
  const clean=grade==='perfect', solid=grade==='good';
  const k=clean?1:solid?.74:.48, pitch=(clean?1:solid?.91:.81)*(.98+.04*Math.random());
  air(2250,950,.046,.50*k,.001);
  mode(612*pitch,468*pitch,.082,.21*k);
  mode(346*pitch,288*pitch,.144,.235*k,.001);
  mode(162,76,clean?.235:.145,.26*k,.004);
  if(clean){
    mode(1050*pitch,1010*pitch,.214,.056,.012);
    air(1050,480,.11,.079,.006,.052);
  }
}
// A small metallic reward with inharmonic overtones. A second result arriving
// immediately after a boundary replaces the flourish with a softer accent.
let lastReward=-10;
function badge(hz:number,d=.31,gain=.121){
  if(!ac||muted||paused)return;
  const now=ac.currentTime;
  const k=now-lastReward<.38?.42:1;
  lastReward=now;
  mode(hz*1.01,hz,d,gain*k);
  mode(hz*2.13,hz*2.10,d*.46,gain*.28*k);
  mode(hz*.5,hz*.49,d*.73,gain*.57*k,.008);
}
function boundary(big:boolean){
  badge(big?825:668,big?.45:.27);
  if(big)mode(1236,1232,.34,.067,.092);
}
function bonus(){
  mode(235,116,.18,.13);
  badge(958,.42);
  mode(1434,1422,.29,.057,.068);
}
export const sfx={
  tap:()=>mode(490,338,.068,.086),
  warm:()=>{if(mood.playing && mood.heat>=.8)mode(116,71,.18,.07)},
  visitor:()=>{}, // The visual target tag is enough.
  mark:()=>mode(784,768,.086,.057),
  release:()=>{mode(264,144,.075,.105);air(1100,535,.065,.087)},
  tak:()=>{air(1330,640,.052,.19);mode(296,144,.093,.164)},
  swing:()=>air(420,1460,.128,.148,.041),
  hit:willow,
  four:()=>boundary(false), six:()=>boundary(true), drone:bonus,
  glass:()=>{mode(1590,1470,.105,.048);mode(1190,1110,.157,.052,.034)},
  wicket:()=>{mode(416,278,.112,.184);mode(654,418,.121,.136,.048);air(1290,510,.112,.166)},
  dot:()=>mode(232,163,.109,.075),
  hen:()=>{mode(536,733,.098,.082);badge(860,.24)},
  dog:()=>boundary(true),
  dabba:()=>{badge(567,.22);mode(941,866,.18,.058,.068)},
  pigeons:()=>{air(742,440,.19,.097,.062);badge(756,.21)},
  cart:()=>badge(998,.39),
  kite:()=>{air(450,1400,.27,.084,.038);badge(879,.36)},
  office:()=>{mode(256,122,.139,.108);badge(628,.28)},
  win:()=>{badge(658,.58,.13);mode(984,980,.48,.081,.104);mode(1316,1310,.57,.066,.205)},
  lose:()=>mode(322,179,.32,.096),
  zone:()=>{if(mood.playing)mode(866,1035,.178,.066)},
};

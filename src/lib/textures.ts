import * as THREE from 'three';
import { PITCH, rng } from './dims';

const F = '"Baloo 2", "Arial Rounded MT Bold", sans-serif';
function canvas(w: number, h: number) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')!] as const; }
function tex(c: HTMLCanvasElement, o: { repeat?: boolean; aniso?: number; linear?: boolean } = {}) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = o.linear ? THREE.NoColorSpace : THREE.SRGBColorSpace; t.anisotropy = o.aniso ?? 4;
  if (o.repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

export function bannerTexture(big: string, bg: string, fg: string) {
  // Artwork only. The mesh, movement and scoring bounds belong to gameplay.
  const [c, g] = canvas(1024, 640);
  const ink='#191630', edge='#fff3d7', warm=big==='+30';
  const polygon=(colour:string,...v:number[])=>{
    g.fillStyle=colour;g.beginPath();g.moveTo(v[0],v[1]);
    for(let i=2;i<v.length;i+=2)g.lineTo(v[i],v[i+1]);
    g.closePath();g.fill();
  };
  g.fillStyle=ink;g.fillRect(0,0,c.width,c.height);
  g.fillStyle=edge;g.fillRect(16,16,992,608);
  const paint=g.createLinearGradient(110,30,265,610);
  paint.addColorStop(0,warm?'#ff8039':'#21d5c3');
  paint.addColorStop(.54,bg);
  paint.addColorStop(1,warm?'#ac183f':'#095384');
  g.fillStyle=paint;g.fillRect(40,40,944,560);
  g.save();g.beginPath();g.rect(40,40,944,560);g.clip();
  for(let y=50;y<600;y+=24)for(let x=50;x<984;x+=24){
    const r=7*Math.max(0,1-Math.min(x+600-y,1024-x+y)/520);
    if(r>1){g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fillStyle='#25173377';g.fill()}
  }
  for(let i=0;i<2;i++){
    g.save();if(i){g.translate(1024,640);g.rotate(Math.PI)}
    polygon(ink,0,0,405,0,0,142);
    polygon(fg,10,15,284,15,0,91);
    polygon(ink,0,256,170,315,0,400);
    polygon(edge,0,292,116,320,0,361);
    g.restore();
  }
  g.translate(512,320);g.rotate(-.078);
  g.font='400 495px Bangers, Impact, sans-serif';
  g.textAlign='center';g.textBaseline='alphabetic';g.lineJoin='round';
  const box=g.measureText(big);
  const y=(box.actualBoundingBoxAscent-box.actualBoundingBoxDescent)/2;
  g.strokeStyle=ink;g.lineWidth=58;
  g.strokeText(big,-12,y+21,676);g.strokeText(big,0,y,676);
  g.fillStyle=warm?'#f78821':'#69dfdf';g.fillText(big,-6,y+13,676);
  g.fillStyle=fg;g.fillText(big,0,y,676);
  g.restore();
  return tex(c,{aniso:8});
}
/** 16 anime fans in a 4x4 sheet, plus a mask that says where the shirt colour goes. */
export function crowdTextures() {
  const S = 256, [c, g] = canvas(S * 4, S * 4), [mc, m] = canvas(S * 4, S * 4), r = rng(21);
  const skins = ['#f0bd92', '#dc9a6c', '#c07f52', '#a3653f'], hairs = ['#2a1b2e', '#3b2430', '#53301f', '#1d1b33', '#2a1b2e', '#7a3b22', '#27406e', '#a33b52'];
  m.fillStyle = '#000'; m.fillRect(0, 0, S * 4, S * 4);
  for (let i = 0; i < 16; i++) {
    const ox = (i % 4) * S, oy = Math.floor(i / 4) * S, skin = skins[(i * 7) % 4], hair = hairs[(i * 5) % 8], up = i % 3 !== 1, long = i % 4 === 2;
    for (const x of [g, m]) { x.save(); x.beginPath(); x.rect(ox + 2, oy + 2, S - 4, S - 4); x.clip(); x.translate(ox + S / 2, oy); }
    const ink = '#2a1b3d';
    const both = (fn: (x: CanvasRenderingContext2D) => void, col: string, shirt = 0) => { g.fillStyle = col; g.strokeStyle = ink; g.lineWidth = 7; g.beginPath(); fn(g); g.stroke(); g.fill(); m.fillStyle = shirt ? '#fff' : '#000'; m.beginPath(); fn(m); m.fill(); };
    const limb = (pts: number[][], w: number, col: string, shirt = 0) => { for (const [x, wd, cl] of [[g, w + 8, ink], [g, w, col], [m, w, shirt ? '#fff' : '#000']] as [CanvasRenderingContext2D, number, string][]) { x.strokeStyle = cl; x.lineWidth = wd; x.lineCap = x.lineJoin = 'round'; x.beginPath(); pts.forEach((p, n) => (n ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]))); x.stroke(); } };
    if (long) both((x) => x.ellipse(0, 100, 47, 62, 0, 0, 7), hair);
    // arms behind the body when raised
    if (up) for (const s of [-1, 1]) { const hx = s * (62 + r() * 24), hy = 26 + r() * 28; limb([[s * 40, 172], [s * 70, 118], [hx, hy]], 22, skin); limb([[s * 40, 172], [s * 62, 134]], 28, '#fff', 1); both((x) => x.arc(hx, hy, 14, 0, 7), skin); }
    both((x) => { x.moveTo(-52, 262); x.quadraticCurveTo(-62, 158, -22, 150); x.lineTo(22, 150); x.quadraticCurveTo(62, 158, 52, 262); }, '#fff', 1);
    g.fillStyle = 'rgba(42,27,61,.2)'; g.beginPath(); g.moveTo(16, 152); g.quadraticCurveTo(62, 158, 52, 262); g.lineTo(20, 262); g.fill();
    if (i % 5 === 0) { g.fillStyle = '#fff8ec'; g.fillRect(-46, 196, 92, 16); m.fillStyle = '#000'; m.fillRect(-46, 196, 92, 16); }
    if (!up) for (const s of [-1, 1]) { limb([[s * 44, 176], [s * 56, 218], [s * 14, 226]], 22, '#fff', 1); both((x) => x.arc(s * 12, 224, 13, 0, 7), skin); }
    both((x) => x.rect(-11, 134, 22, 22), skin);
    both((x) => { x.moveTo(-38, 88); x.quadraticCurveTo(-38, 144, 0, 146); x.quadraticCurveTo(38, 144, 38, 88); x.quadraticCurveTo(30, 50, 0, 50); x.quadraticCurveTo(-30, 50, -38, 88); }, skin);
    // face: big eyes, open happy mouth, blush
    for (const s of [-1, 1]) { g.fillStyle = '#fff'; g.beginPath(); g.ellipse(s * 16, 104, 10, 13, 0, 0, 7); g.fill(); g.fillStyle = ink; g.beginPath(); g.ellipse(s * 15, 105, 7, 11, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(s * 15 - 2, 100, 3.4, 0, 7); g.fill(); g.fillStyle = 'rgba(244,85,63,.35)'; g.beginPath(); g.ellipse(s * 26, 119, 8, 4, 0, 0, 7); g.fill(); }
    g.fillStyle = '#8c2436'; g.beginPath(); g.moveTo(-11, 122); g.lineTo(11, 122); g.quadraticCurveTo(0, up ? 146 : 134, -11, 122); g.fill();
    if (i % 4 === 3) { both((x) => { x.moveTo(-42, 84); x.quadraticCurveTo(-40, 40, 0, 40); x.quadraticCurveTo(40, 40, 42, 84); }, '#fff', 1); both((x) => x.ellipse(6, 84, 46, 9, 0, 0, 7), '#fff', 1); }
    else both((x) => { x.moveTo(-43, 100); x.quadraticCurveTo(-50, 38, 0, 36); x.quadraticCurveTo(50, 38, 43, 100); for (let n = 0; n < 5; n++) { const a = 34 - n * 17; x.lineTo(a, 74 + (n % 2 ? 0 : 16) + r() * 6); x.lineTo(a - 9, 72); } }, hair);
    if (i % 8 === 4) { limb([[86, 20], [78, 120]], 5, '#c98a4b'); both((x) => { x.moveTo(84, 14); x.lineTo(22, 22); x.lineTo(26, 58); x.lineTo(82, 52); }, '#fff', 1); }
    g.restore(); m.restore();
  }
  const a = tex(c, { aniso: 4 }), b = tex(mc, { aniso: 4, linear: true });
  a.premultiplyAlpha = true;
  return { map: a, mask: b };
}

/** Four hand-drawn cumulus clouds. Red = how much light hits it, so any time of day can colour it. */
export function cloudTexture() {
  const W = 2048, H = 1024, [c, g] = canvas(W, H), r = rng(3);
  for (let n = 0; n < 4; n++) {
    const cx = (n % 2) * 1024 + 512, by = (n >> 1) * 512 + 420, wide = [420, 360, 440, 300][n], tall = [300, 230, 170, 330][n], puffs: [number, number, number][] = [];
    for (let i = 0; i < 150; i++) { const u = (r() * 2 - 1), env = (1 - u * u) ** 0.8 * (0.65 + 0.35 * Math.sin(u * 5 + n * 2)); const h = r() ** 0.8 * env * tall; puffs.push([cx + u * wide * (1 - (h / tall) * 0.35), by - h * 0.86 - 16, 18 + (1 - Math.abs(u)) * 46 * (1 - (h / tall) * 0.35) + r() * 16]); }
    puffs.sort((a, b) => a[1] - b[1]);
    for (const [x, y, q] of puffs) {
      const G = g.createRadialGradient(x - q * 0.3, y - q * 0.5, 0, x - q * 0.3, y - q * 0.5, q * 1.62), low = Math.max(0, (y - (by - tall)) / tall), v = (k: number) => { const t = Math.round(Math.max(0, Math.min(255, k * 255))); return `rgb(${t},${t},${t})`; };
      G.addColorStop(0, v(1 - low * 0.12)); G.addColorStop(0.55, v(0.93 - low * 0.18)); G.addColorStop(0.64, v(0.74 - low * 0.24)); G.addColorStop(0.84, v(0.62 - low * 0.28)); G.addColorStop(0.93, v(0.46 - low * 0.26));
      g.fillStyle = G; g.beginPath(); g.arc(x, y, q, 0, 7); g.fill();
    }
    g.globalCompositeOperation = 'destination-out'; const f = g.createLinearGradient(0, by - 70, 0, by + 60); f.addColorStop(0, 'rgba(0,0,0,0)'); f.addColorStop(0.8, 'rgba(0,0,0,1)'); g.fillStyle = f; g.fillRect((n % 2) * 1024, by - 70, 1024, 162); g.globalCompositeOperation = 'source-over';
  }
  return tex(c, { linear: true });
}
export function glowTexture() {
  const [c, g] = canvas(256, 256), G = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  G.addColorStop(0, 'rgba(255,255,255,1)'); G.addColorStop(0.12, 'rgba(255,255,255,.6)'); G.addColorStop(0.35, 'rgba(255,255,255,.16)'); G.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = G; g.fillRect(0, 0, 256, 256);
  return tex(c, { linear: true });
}
/** Soft tiling noise for wind bands and close-up grass detail. */
export function noiseTexture() {
  const S = 256, [c, g] = canvas(S, S), r = rng(9); g.fillStyle = '#808080'; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 700; i++) { const x = r() * S, y = r() * S, q = 6 + r() * 30, w = r() < 0.5; for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) { const G = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, q); G.addColorStop(0, w ? 'rgba(255,255,255,.16)' : 'rgba(0,0,0,.16)'); G.addColorStop(1, w ? 'rgba(255,255,255,0)' : 'rgba(0,0,0,0)'); g.fillStyle = G; g.fillRect(x + dx - q, y + dy - q, q * 2, q * 2); } }
  return tex(c, { repeat: true, linear: true });
}

export const GROUND_SPAN = 150;
/** School ground: grass that has survived two hundred lunch breaks. */
export function groundTexture() {
  const S = 2048, [c, g] = canvas(S, S), r = rng(17), k = S / GROUND_SPAN, m = (v: number) => (v + GROUND_SPAN / 2) * k;
  g.fillStyle = '#7dbb48'; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 260; i++) { g.fillStyle = r() < 0.5 ? 'rgba(190,220,96,.20)' : 'rgba(46,130,66,.17)'; g.beginPath(); g.ellipse(r() * S, r() * S, (3 + r() * 11) * k, (2 + r() * 7) * k, r() * 3, 0, 7); g.fill(); }
  for (let i = 0; i < 150; i++) { const a = r() * 6.28, d = r() ** 0.5 * 60; g.fillStyle = 'rgba(226,184,118,.17)'; g.beginPath(); g.ellipse(m(Math.cos(a) * d), m(Math.sin(a) * d), (1 + r() * 5) * k, (1 + r() * 3) * k, r() * 3, 0, 7); g.fill(); }
  for (let i = 0; i < 90; i++) { g.fillStyle = 'rgba(228,186,122,.16)'; g.beginPath(); g.ellipse(m((r() - 0.5) * 9), m((r() - 0.5) * 34), (1 + r() * 2.4) * k, (1.5 + r() * 3) * k, 0, 0, 7); g.fill(); }
  for (let i = 0; i < 22000; i++) { const x = r() * S, y = r() * S, l = (0.2 + r() * 0.5) * k; g.strokeStyle = r() < 0.5 ? 'rgba(222,240,130,.17)' : 'rgba(24,96,52,.16)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * l, y - l); g.stroke(); }
  return tex(c, { aniso: 8 });
}
export function signText(text: string, bg: string, fg: string, w = 1024, h = 160, size = 104) {
  const [c, g] = canvas(w, h); g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = fg; g.lineWidth = 8; g.strokeRect(12, 12, w - 24, h - 24);
  g.font = `800 ${size}px ${F}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = fg; g.fillText(text, w / 2, h / 2 + size * 0.09, w - 70); return tex(c, { aniso: 8 });
}
/** Hero face, painted on a patch of the head. */
export function faceTexture(mood: 'focus' | 'joy' | 'sad') {
  const [c, g] = canvas(512, 512), ink = '#2a1b3d'; g.lineCap = 'round'; g.lineJoin = 'round';
  for (const s of [-1, 1]) {
    const x = 256 + s * 92, y = 268;
    if (mood === 'joy') { g.strokeStyle = ink; g.lineWidth = 17; g.beginPath(); g.arc(x, y + 26, 46, Math.PI * 1.12, Math.PI * 1.88); g.stroke(); }
    else { g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x, y, 47, 62, 0, 0, 7); g.fill(); g.fillStyle = '#7a3b1c'; g.beginPath(); g.ellipse(x - s * 6, y + 5, 35, 51, 0, 0, 7); g.fill(); g.fillStyle = ink; g.beginPath(); g.ellipse(x - s * 6, y + 2, 21, 34, 0, 0, 7); g.fill(); g.fillStyle = '#e9853a'; g.beginPath(); g.ellipse(x - s * 6, y + 38, 20, 12, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x - 18, y - 20, 14, 0, 7); g.arc(x + 10, y + 26, 7, 0, 7); g.fill(); g.strokeStyle = ink; g.lineWidth = 17; g.beginPath(); g.arc(x, y + 6, 60, Math.PI * 1.14, Math.PI * 1.86); g.stroke(); }
    g.strokeStyle = ink; g.lineWidth = 19; g.beginPath(); const by = mood === 'joy' ? 156 : mood === 'sad' ? 176 : 172, tilt = mood === 'focus' ? 26 : mood === 'sad' ? -20 : -6; g.moveTo(x - s * 50, by + tilt); g.lineTo(x + s * 48, by - tilt * 0.5); g.stroke();
    g.fillStyle = 'rgba(240,95,70,.32)'; g.beginPath(); g.ellipse(x + s * 34, y + 86, 34, 17, 0, 0, 7); g.fill();
  }
  if (mood === 'joy') { g.fillStyle = '#8c2436'; g.strokeStyle = ink; g.lineWidth = 11; g.beginPath(); g.moveTo(196, 356); g.quadraticCurveTo(256, 372, 316, 356); g.quadraticCurveTo(306, 446, 256, 446); g.quadraticCurveTo(206, 446, 196, 356); g.fill(); g.stroke(); g.fillStyle = '#fff'; g.fillRect(212, 362, 88, 16); }
  else { g.strokeStyle = ink; g.lineWidth = 13; g.beginPath(); if (mood === 'sad') g.arc(256, 412, 30, Math.PI * 1.15, Math.PI * 1.85); else { g.moveTo(228, 384); g.quadraticCurveTo(262, 396, 292, 374); } g.stroke(); }
  return tex(c, { aniso: 8 });
}
/** Screen on the bowling machine: a face with eyes, or the name of the next ball. */
export function machineScreen() {
  const [c, g] = canvas(512, 256), t = tex(c, { aniso: 8 });
  const draw = (text: string, col: string, eyes: 'open' | 'angry' | 'dizzy') => {
    g.fillStyle = '#1b1430'; g.fillRect(0, 0, 512, 256); g.fillStyle = col;
    for (const s of [-1, 1]) { const x = 256 + s * 96; if (eyes === 'dizzy') { g.strokeStyle = col; g.lineWidth = 16; for (const q of [-1, 1]) { g.beginPath(); g.moveTo(x - 28, 74 - q * 28); g.lineTo(x + 28, 74 + q * 28); g.stroke(); } } else { g.beginPath(); g.roundRect(x - 34, 30, 68, 84, 22); g.fill(); if (eyes === 'angry') { g.fillStyle = '#1b1430'; g.beginPath(); g.moveTo(x - 46, s < 0 ? 18 : 62); g.lineTo(x + 46, s < 0 ? 62 : 18); g.lineTo(x + 46, 8); g.lineTo(x - 46, 8); g.fill(); g.fillStyle = col; } } }
    g.font = `800 112px ${F}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 256, 196, 470); t.needsUpdate = true;
  };
  draw('READY', '#ffd35a', 'open'); return { t, draw };
}
/** The 22-yard strip. */
export function pitchTexture(aniso: number) {
  const W = 512, H = 3072, [c, g] = canvas(W, H), r = rng(11), gw = PITCH.width + 0.5, gl = 24.4, mx = W / gw, my = H / gl;
  g.fillStyle = '#e2bf82'; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 520; i++) { g.fillStyle = r() < 0.5 ? 'rgba(250,226,170,.16)' : 'rgba(176,128,76,.12)'; g.beginPath(); g.ellipse(r() * W, r() * H, 14 + r() * 60, 30 + r() * 190, 0, 0, 7); g.fill(); }
  for (let i = 0; i < 1500; i++) { g.fillStyle = `rgba(150,170,80,${0.05 + r() * 0.12})`; const e = r() ** 2 * W * 0.22; g.fillRect(r() < 0.5 ? e : W - e, r() * H, 3 + r() * 7, 8 + r() * 24); }
  for (let i = 0; i < 90; i++) { // dry cracks, slightly thicker where the ball lands
    let x = r() * W, y = H * (0.5 + (r() < 0.5 ? -1 : 1) * (0.1 + r() * 0.22)); g.strokeStyle = 'rgba(122,78,46,.42)'; g.lineWidth = 1 + r() * 1.8; g.beginPath(); g.moveTo(x, y);
    for (let n = 0; n < 5; n++) { x += (r() - 0.5) * 60; y += (r() - 0.35) * 46; g.lineTo(x, y); } g.stroke();
  }
  for (const s of [-1, 1]) for (let i = 0; i < 90; i++) { // foot marks at both creases
    g.fillStyle = 'rgba(136,88,50,.13)'; g.beginPath(); g.ellipse(W / 2 + (r() - 0.5) * 2 * mx, H / 2 + s * (8.2 + r() * 1.7) * my, 0.12 * mx, 0.26 * my, (r() - 0.5) * 0.5, 0, 7); g.fill();
  }
  return tex(c, { aniso });
}


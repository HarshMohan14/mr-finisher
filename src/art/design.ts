import { KIT, POSES } from './kits';
import * as THREE from 'three';
import { LIGHT } from './cel';
import { buildEnv } from './env';
import { Char2, paintFace, type Pose2 } from './char2';
import { ENV } from './mat';
import { makeBall, makeBat, placeBat, twoHands } from './gear';
const W = innerWidth, H = innerHeight, r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(W, H); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; document.body.append(r.domElement); r.autoClear = false;
const sun = (s: THREE.Scene, at: THREE.Vector3, span = 2, c = new THREE.Vector3()) => { const l = new THREE.DirectionalLight('#fff', 1); l.position.copy(c).addScaledVector(LIGHT.uSun.value, 30); l.target.position.copy(c); l.castShadow = true; l.shadow.mapSize.set(4096, 4096); Object.assign(l.shadow.camera, { left: -span, right: span, top: span, bottom: -span, near: 1, far: 70 }); l.shadow.bias = -0.0006; l.shadow.normalBias = 0.012; s.add(l, l.target); void at; };
const full = (s: THREE.Scene, p: number[], l: number[], f: number) => { const c = new THREE.PerspectiveCamera(f, W / H, 0.05, 2000); c.position.set(p[0], p[1], p[2]); c.lookAt(l[0], l[1], l[2]); r.clear(); r.render(s, c); return c; };
THREE.DefaultLoadingManager.onLoad = () => { (window as any).__tex = 1; }; const wait = () => new Promise((q) => setTimeout(q, 1800));
const studio = () => { LIGHT.uHazeD.value = 0; LIGHT.uSun.value.set(-0.42, 0.62, 0.66).normalize(); LIGHT.uRimDir.value.set(-0.85, 0.35, -0.35).normalize(); ENV.uRim2Dir.value.set(0.85, 0.0, -0.45).normalize(); ENV.uGnd.value.set('#c9b7c4'); r.setClearColor('#a7acc2'); };
const go: Record<string, () => Promise<void>> = {
  async face() { studio(); const h = await Char2.load('hero2', {}, paintFace()), s = new THREE.Scene(); s.add(h.root); sun(s, new THREE.Vector3(), 1, new THREE.Vector3(0, 1.5, 0)); h.pose({ hips: h.J.hips.toArray(), footL: h.J.footL.toArray(), footR: h.J.footR.toArray(), headR: [-0.06, 0, 0] }); await wait(); const e = h.info.face.eyeL[1]; r.setScissorTest(true); const c = new THREE.PerspectiveCamera(15, W / 2 / H, 0.05, 50); [[0.02, 0.02, 2.0], [1.4, -0.12, 1.42]].forEach((p, i) => { r.setViewport((i * W) / 2, 0, W / 2, H); r.setScissor((i * W) / 2, 0, W / 2, H); r.clear(); c.position.set(p[0], e + p[1], p[2]); c.lookAt(0, e + 0.035, 0.03); r.render(s, c); }); },
  async pose() { studio(); const h = await Char2.load('hero2', {}, paintFace({ plaster: true })), s = new THREE.Scene(); s.add(h.root); sun(s, new THREE.Vector3(), 1.5, new THREE.Vector3(0, 0.9, 0)); const g = [0.30, 1.52, -0.02], d = [-0.55, 0.62, -0.45], bat = makeBat(); h.pose({ hips: [0, 0.80, 0], hipsR: [0.05, -0.35, 0], chestR: [0.02, -0.75, 0.06], headR: [0.05, 0.42, 0], ...twoHands(g, d), elbL: [0.5, -0.3, 1], elbR: [-0.6, 0, -1], footL: [0.40, 0.085, 0.10], footR: [-0.34, 0.085, -0.08], fyL: 0.4, fyR: -0.5 } as any, 0.6); placeBat(bat, g, d, [0, 0.3, 1]); h.root.add(bat); const bl = makeBall(0.05); bl.position.set(-0.45, 1.0, 0.7); bl.rotation.set(0.4, 0.5, 0.3); h.root.add(bl); await wait(); r.setScissorTest(true); const c = new THREE.PerspectiveCamera(20, W / 2 / H, 0.05, 50); [[[0.7, 1.45, 3.9], [0.05, 1.32, 0]], [[-2.2, 1.0, 5.2], [0.05, 1.0, 0]]].forEach((p, i) => { r.setViewport((i * W) / 2, 0, W / 2, H); r.setScissor((i * W) / 2, 0, W / 2, H); r.clear(); c.position.set(p[0][0], p[0][1], p[0][2]); c.lookAt(p[1][0], p[1][1], p[1][2]); r.render(s, c); }); },
  async four() { studio(); const s = new THREE.Scene(), ks = ['fast', 'swing', 'seam', 'spin']; sun(s, new THREE.Vector3(), 3, new THREE.Vector3(0, 0.9, 0)); for (let i = 0; i < 4; i++) { const h = await Char2.load(ks[i] + '2', KIT[ks[i]].over, paintFace({ beard: KIT[ks[i]].beard })); h.root.position.x = (i - 1.5) * 1.05; h.pose({ hips: h.J.hips.toArray(), footL: h.J.footL.toArray(), footR: h.J.footR.toArray(), gripL: [0.36, 0.78, 0.10], gripR: [-0.36, 0.78, 0.10], curlL: 0.35, curlR: 0.35 }); s.add(h.root); } await wait(); full(s, [0.4, 1.25, 7.4], [0, 0.98, 0], 18); },
  // The delivery cards are tiny pre-rendered portraits, so the match does not
  // need a second live camera for the HUD. Rebuild with tools/academy_cards.py.
  async card() {
    studio();
    const id=new URLSearchParams(location.search).get('player') || 'fast';
    const s=new THREE.Scene(), ch=await Char2.load(id+'2',KIT[id].over);
    sun(s,new THREE.Vector3(), 1, new THREE.Vector3(0,1.45,0));
    ch.pose({hips:ch.J.hips.toArray(),footL:ch.J.footL.toArray(),footR:ch.J.footR.toArray(),headR:[.02,0,-.035]});
    s.add(ch.root);
    const e=ch.info.face.eyeL[1];
    r.setClearColor(KIT[id].over.shirt.accent);
    await wait();
    full(s,[.46,e+.03,1.73],[0,e+.027,.04],14.6);
  },
  async heads() { studio(); const ks = ['fast', 'swing', 'seam', 'spin'], c = new THREE.PerspectiveCamera(17, W / 4 / H, 0.05, 50), S: any[] = []; for (const k of ks) { const s = new THREE.Scene(); sun(s, new THREE.Vector3(), 1, new THREE.Vector3(0, 1.4, 0)); const h = await Char2.load(k + '2', KIT[k].over, paintFace({ beard: KIT[k].beard })); h.pose({ hips: h.J.hips.toArray(), footL: h.J.footL.toArray(), footR: h.J.footR.toArray(), headR: [-0.03, 0, 0] }); s.add(h.root); S.push([s, h]); } await wait(); r.setScissorTest(true); S.forEach(([s, h], i) => { r.setViewport((i * W) / 4, 0, W / 4, H); r.setScissor((i * W) / 4, 0, W / 4, H); r.clear(); const e = h.info.face.eyeL[1]; c.position.set(0.55, e + 0.02, 2.04); c.lookAt(0, e + 0.033, 0.03); r.render(s, c); }); },
  async body() { studio(); const h = await Char2.load('hero2', {}, paintFace()), s = new THREE.Scene(); s.add(h.root); sun(s, new THREE.Vector3(), 1.3, new THREE.Vector3(0, 0.9, 0)); h.pose({ hips: h.J.hips.toArray(), footL: h.J.footL.toArray(), footR: h.J.footR.toArray(), gripL: [0.40, 0.72, 0.12], gripR: [-0.40, 0.72, 0.12], curlL: 0.35, curlR: 0.35 }); await wait(); r.setScissorTest(true); const c = new THREE.PerspectiveCamera(24, W / 3 / H, 0.05, 50); [[0.9, 1.1, 4.9], [4.4, 1.2, 2.4], [-1.2, 1.2, -4.8]].forEach((p, i) => { r.setViewport((i * W) / 3, 0, W / 3, H); r.setScissor((i * W) / 3, 0, W / 3, H); r.clear(); c.position.set(p[0], p[1], p[2]); c.lookAt(0, 0.95, 0); r.render(s, c); }); },
  async env() { const s = new THREE.Scene(); s.add(await buildEnv([new THREE.Vector3(0, 0, 14)])); sun(s, new THREE.Vector3(), 75); full(s, [0, 2.6, 22], [0, 8.5, -57], 47); },
  /** The target look: new characters standing in the new ground, with HUD left out. */
  async stage() {
    const s = new THREE.Scene(); s.add(await buildEnv([new THREE.Vector3(0, 0, 9), new THREE.Vector3(0, 0, 5)], 60000)); sun(s, new THREE.Vector3(), 34, new THREE.Vector3(0, 0, -4));
    const h = await Char2.load('hero2', {}, paintFace({ plaster: true })), g = [-0.20, 1.13, 0.27], d = [-0.42, 0.88, -0.14], bat = makeBat(); h.root.position.set(-0.62, 0, 7.75); h.root.rotation.y = Math.PI / 2 - 0.12;
    h.pose({ hips: [0, 0.85, 0], hipsR: [0.14, 0.12, 0], chestR: [0.30, 0.22, 0], headR: [0.10, 1.12, 0.04], ...twoHands(g, d), elbL: [0.6, 0.1, 0.9], elbR: [-1, -0.2, -0.3], footL: [0.34, 0.085, 0.03], footR: [-0.27, 0.085, 0], fyL: 0.5, fyR: 0.05, wind: [-0.9, 0.2, 0.35] }, 0.6); placeBat(bat, g, d, [0, 0.2, 1]); h.root.add(bat); s.add(h.root);
    for (const [k, p, x, z, ry] of [['fast', 'fast', -0.55, -8.7, 0], ['swing', 'ready', -13, -16, 0.5], ['seam', 'ready', 14, -19, -0.5], ['spin', 'ready', 9, -8, -0.5]] as const) { const c = await Char2.load(k + '2', KIT[k].over, paintFace({ beard: KIT[k].beard })); c.root.position.set(x, 0, z); c.root.rotation.y = ry; c.pose(POSES[p]); s.add(c.root); if (p === 'fast') { const b = makeBall(0.037), w = c.W.handR; b.position.copy(c.J.gripR.clone().sub(c.J.handR).applyQuaternion(w.q).add(w.p)); c.root.add(b); } }
    await wait(); full(s, [0.85, 2.05, 12.4], [0.12, 1.62, -6], 42);
  },
};
go[new URLSearchParams(location.search).get('shot') || 'stage']().then(() => { (window as any).__done = 1; });

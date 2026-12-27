import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { BANNER, HIT_Z, bannerSize, dronePos, moverPos, type Game } from '../game/game';
import { toon } from '../lib/materials';
import { bannerTexture } from '../lib/textures';
import { PAL, RAD } from '../lib/dims';
import { U, blend, env } from '../lib/env';
import { HERO_AT, part } from './Hero';
import { makeBall } from '../art/gear';
import { ENV } from '../art/mat';
import { finish } from '../art/finish';
import { LIGHT } from '../art/cel';
import { cheer } from './School';

/* ---------- ball, trail, shadow, timing ring, aim arrow ---------- */
export function Ball({ g }: { g: Game }) {
  const m = useMemo(() => {
    const G = new THREE.Group();
    const ball=makeBall(.075,'#fb282c','#9d1028');
    ball.rotation.z=.4; G.add(ball);
    const N = 46, trail = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.75, depthWrite: false }), N); trail.frustumCulled = false;
    const sh = new THREE.Mesh(new THREE.CircleGeometry(0.16, 20), new THREE.MeshBasicMaterial({ color: '#2a1b3d', transparent: true, opacity: 0.4, depthWrite: false })); sh.rotation.x = -Math.PI / 2;
    const rm = () => new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide }), inner = new THREE.Mesh(new THREE.RingGeometry(0.3, 0.355, 44), rm()), outer = new THREE.Mesh(new THREE.RingGeometry(0.94, 1, 52), rm()); inner.renderOrder = outer.renderOrder = 9;
    ball.name='Live ball'; G.add(trail, sh, inner, outer); return { G, ball, trail, sh, inner, outer, N, hist: [] as THREE.Vector3[] };
  }, []), M = useMemo(() => new THREE.Matrix4(), []), { camera } = useThree();
  useFrame((_, dt) => {
    const p = g.ballNow(), on = !!p; m.ball.visible = m.sh.visible = on; const live = g.phase === 'flight' || g.phase === 'after';
    if (p) { m.ball.position.set(...p); const s = live ? Math.min(7, Math.max(1, camera.position.distanceTo(m.ball.position) * 0.135)) : 1; m.ball.scale.setScalar(s); m.ball.rotation.x -= dt * 22 * g.scale; m.sh.position.set(p[0], 0.03, p[2]); m.sh.scale.setScalar(1 + p[1] * 0.12); if (g.phase !== 'stop') { m.hist.unshift(m.ball.position.clone()); if (m.hist.length > m.N) m.hist.pop(); } } else m.hist.length = 0;
    const hot = g.zone || (live && g.grade === 'perfect'); (m.trail.material as THREE.MeshBasicMaterial).color.set(hot ? '#ffc42e' : live && g.grade === 'good' ? '#8ff0e4' : '#fff8ec'); const len = live ? m.N : 9;
    for (let i = 0; i < m.N; i++) { const j = i + (live ? 2 : 1), h = m.hist[Math.min(j, m.hist.length - 1)], r = h && j < Math.min(len, m.hist.length) ? 0.046 * (1 - i / len) * (m.ball.scale.x) * (hot ? 1.5 : 1) : 0; M.makeScale(r, r, r); if (h) M.setPosition(h); m.trail.setMatrixAt(i, M); } m.trail.instanceMatrix.needsUpdate = true;
    // ring closes on the perfect moment
    const left = g.ideal - g.now, show = g.phase === 'bowl' && g.swing < 0 && g.showRing && left > -90 && left < 700, w = show ? g.windows()[0] : 1, inP = show && Math.abs(left) <= w; m.inner.visible = m.outer.visible = show;
    if (show) { const y = g.ballAt(1)[1]; for (const o of [m.inner, m.outer]) { o.position.set(g.line, y, HIT_Z); o.quaternion.copy(camera.quaternion); } const s = 0.34 + Math.max(0, left) * 0.0021; m.outer.scale.setScalar(s); const c = inP ? '#54e07a' : g.zone ? '#ffc42e' : '#fff8ec'; (m.inner.material as any).color.set(c); (m.outer.material as any).color.set(inP ? c : '#ffd35a'); (m.outer.material as any).opacity = Math.min(1, (700 - left) / 160); m.inner.scale.setScalar(inP ? 1.12 : 1); }
  });
  return <primitive object={m.G} />;
}

/* ---------- drone banners ---------- */
export function Drones({ g }: { g: Game }) {
  const ds = useMemo(() => [20, 30].map((runs) => {
    const G = new THREE.Group(), bg = runs === 20 ? PAL.teal : PAL.coral, body = toon({ color: PAL.white }), dk = toon({ color: '#3a2752' }), ac = toon({ color: bg }), bl = new THREE.MeshBasicMaterial({ color: '#fff8ec', transparent: true, opacity: 0.45, depthWrite: false, side: THREE.DoubleSide });
    const cloth = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...U, map: { value: bannerTexture('+' + runs, bg, runs === 20 ? '#fff8ec' : '#ffd35a') } }, vertexShader: `uniform float uTime; varying vec2 vU; varying float vS; void main(){ vU = uv; float k = 1.-uv.y*.85, a = position.x*1.3-uTime*3.; vec3 p = position; p.z += sin(a)*.2*k; vS = 1.+cos(a)*.13*k; gl_Position = projectionMatrix*modelViewMatrix*vec4(p,1.); }`, fragmentShader: `uniform sampler2D map; varying vec2 vU; varying float vS; void main(){ gl_FragColor = vec4(texture2D(map,gl_FrontFacing?vU:vec2(1.-vU.x,vU.y)).rgb*vS,1.);\n#include <colorspace_fragment>\n }` });
    const c = new THREE.Mesh(new THREE.PlaneGeometry(BANNER.w, BANNER.h, 16, 6), cloth); c.position.y = -BANNER.h / 2 - 0.8; G.add(c); const bar = part(new THREE.CylinderGeometry(0.08, 0.08, BANNER.w + 0.4, 8), dk, G); bar.rotation.z = Math.PI / 2; bar.position.y = -0.8;
    const rot: THREE.Group[] = [];
    for (const s of [-1, 1]) { const q = new THREE.Group(); q.position.set(s * BANNER.w * 0.4, 0, 0); G.add(q); rot.push(q); part(new THREE.SphereGeometry(0.42, 16, 10), body, q); const t = part(new THREE.SphereGeometry(0.45, 16, 8), ac, q, false); t.scale.y = 0.45; t.position.y = 0.13; part(new THREE.SphereGeometry(0.16, 10, 8), dk, q, false).position.set(0, -0.08, 0.37); const st = part(new THREE.CylinderGeometry(0.03, 0.03, 0.8, 6), dk, q, false); st.position.y = -0.4; for (const k of [-1, 1]) { const a = part(new THREE.CylinderGeometry(0.05, 0.05, 2.1, 6), dk, q, false); a.rotation.set(0, (k * Math.PI) / 4, Math.PI / 2); } for (let k = 0; k < 4; k++) { const a = Math.PI / 4 + (k * Math.PI) / 2, d = new THREE.Mesh(new THREE.CircleGeometry(0.55, 18), bl); d.rotation.x = -Math.PI / 2; d.position.set(Math.cos(a) * 1.05, 0.22, Math.sin(a) * 1.05); q.add(d); } }
    return { G, runs, dead: -1, v: new THREE.Vector3(), c, bar, rot, w: BANNER.w, h: BANNER.h };
  }), []);
  useEffect(() => g.on((e) => { if (e.type === 'result' && e.what === 'drone') { const d = ds.find((x) => x.runs === g.c.drones[e.drone].runs)!; d.dead = 0; d.v.set((Math.random() - 0.5) * 4, 3, -7); } if (e.type === 'start') ds.forEach((d) => { d.dead = -1; }); }), [g]);
  useFrame((_, dt) => ds.forEach((d) => {
    const i = g.c.drones.findIndex((o) => o.runs === d.runs), gone = g.gone.includes(i); if (d.dead >= 0) { d.dead += dt * g.scale; d.v.y -= 9 * dt * g.scale; d.G.position.addScaledVector(d.v, dt * g.scale); d.G.rotation.z += dt * 4 * g.scale; if (d.dead > 2.2) { d.dead = -1; } d.G.visible = d.G.position.y > -3; return; }
    d.G.visible = i >= 0 && !gone; if (!d.G.visible) return; const o = g.c.drones[i], [w, h] = bannerSize(o), [x, y, z] = dronePos(o, g.gt, i);
    // Each chase sets its own banner size. Cloth, bar and rotors follow the same numbers as the hit rectangle in game.ts.
    if (w !== d.w || h !== d.h) { d.w = w; d.h = h; d.c.scale.set(w / BANNER.w, h / BANNER.h, 1); d.c.position.y = -h / 2 - 0.8; d.bar.scale.y = (w + 0.4) / (BANNER.w + 0.4); d.rot.forEach((q, k) => q.position.x = (k ? 1 : -1) * w * 0.4); } d.G.position.set(x, y, z); d.G.rotation.set(0, Math.atan2(-x, HIT_Z - z), 0.05 * Math.sin(g.gt * 1.7));
  }));
  return <>{ds.map((d) => <primitive key={d.runs} object={d.G} />)}</>;
}

/* ---------- confetti, dust, glass ---------- */
export function Bits({ g }: { g: Game }) {
  const s = useMemo(() => { const N = 420, m = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), N); m.frustumCulled = false; const p = Array.from({ length: N }, () => ({ x: 0, y: -9, z: 0, vx: 0, vy: 0, vz: 0, l: 0, s: 0.1, g: 9, r: 0, d: 0 })), c = new THREE.Color(); for (let i = 0; i < N; i++) m.setColorAt(i, c.set('#fff')); return { m, p, n: 0, N, c }; }, []), O = useMemo(() => new THREE.Object3D(), []);
  const burst = (at: number[], n: number, sp: number, cols: string[], size: number, grav: number, life: number, up = 0.6) => { for (let i = 0; i < n; i++) { const k = s.n++ % s.N, q = s.p[k], a = Math.random() * 6.283, u = Math.random() * 1.4 - 0.3 + up; q.x = at[0]; q.y = at[1]; q.z = at[2]; const v = sp * (0.35 + Math.random()); q.vx = Math.cos(a) * v; q.vz = Math.sin(a) * v; q.vy = u * v; q.l = life * (0.6 + Math.random() * 0.6); q.s = size * (0.6 + Math.random() * 0.8); q.g = grav; q.r = Math.random() * 6; q.d = grav < 5 ? 1.6 : 0.4; s.c.set(cols[i % cols.length]);
      if(finish>=11 && size===.07 && g.grade==='perfect')s.c.multiplyScalar(i%3===0?7:4.5);
      s.m.setColorAt(k,s.c); } s.m.instanceColor!.needsUpdate = true; };
  const party = [PAL.coral, PAL.marigold, PAL.teal, PAL.pink, '#fff8ec', '#2f7fe0'];
  useEffect(() => g.on((e) => {
    if (e.type === 'contact') { const gr = e.grade; if (gr === 'perfect' && e.big) burst(e.at, 34, 5.5, ['#fff8ec', '#ffd35a', '#ff8a1f'], 0.07, 3, 0.45, 0.2); else burst(e.at, 8, 2.6, ['#fff8ec', '#e2bf82'], 0.05, 4, 0.35, 0.2); burst([0, 0.05, 7.2], 9, 1.6, ['#e2bf82', '#f3dcae'], 0.12, 1.5, 0.6, 0.3); }
    if (e.type === 'result') { const b = g.ballNow() || [0, 1, 0]; if (e.kind === 'drone') burst(b, 110, 9, party, 0.38, 3.5, 2.4); else if (e.kind === 'target') { if (e.what === 'hen' || e.what === 'pigeons') burst([b[0], 1.4, b[2]], 60, 4.5, ['#fff8ec', '#f4e6d0', e.what === 'hen' ? '#ffd35a' : '#8d9bb5'], 0.26, 0.9, 2.2, 0.8); else burst([b[0], 1.6, b[2]], 60, 6, party, 0.24, 3.5, 1.8, 0.9); } else if (e.kind === 'six') burst([b[0], b[1] + 0.5, b[2]], 26, 5, party, 0.22, 3, 1.4); if (e.kind === 'bowled') burst([0, 0.4, 10], 14, 2.5, ['#e2bf82', '#ffb21a'], 0.06, 7, 0.7); }
    if (e.type === 'glass') burst(e.at, 46, 5, ['#c8f1f5', '#ffffff', '#8fd2dc'], 0.3, 10, 1.3, 0.3); if (e.type === 'won') { burst([-1, 3.2, 6.5], 130, 4.5, party, 0.11, 1.7, 4, 0.8); }
  }), [g]);
  const seen = useRef<any>(null);
  useFrame((_, dt) => { const F = g.flight; if (F && F.window >= 0 && g.ft >= F.window && seen.current !== F) { seen.current = F; (g as any).emit('glass', { at: g.ballNow() }); }
    const d = Math.min(0.05, dt) * (g.phase === 'flight' || g.phase === 'stop' ? Math.max(0.12, Math.min(1, g.scale)) : 1); for (let i = 0; i < s.N; i++) { const q = s.p[i]; if (q.l > 0) { q.l -= d; const k = Math.exp(-q.d * d); q.vx *= k; q.vz *= k; q.vy = q.vy * k - q.g * d; q.x += q.vx * d; q.y = Math.max(0.03, q.y + q.vy * d); q.z += q.vz * d; q.r += d * 7; O.position.set(q.x, q.y, q.z); O.rotation.set(q.r, q.r * 0.7, 0); O.scale.setScalar(q.s * Math.min(1, q.l * 3)); } else O.scale.setScalar(0); O.updateMatrix(); s.m.setMatrixAt(i, O.matrix); } s.m.instanceMatrix.needsUpdate = true; });
  return <primitive object={s.m} />;
}

/* ---------- light ---------- */
export function Light({ g, shadow, still }: { g: Game; shadow: number; still: boolean }) {
  const sun = useRef<THREE.DirectionalLight>(null!), hemi = useRef<THREE.HemisphereLight>(null!), { scene } = useThree(); useEffect(() => { scene.fog = new THREE.FogExp2('#fff', U.uFogD.value); }, [scene]);
  useFrame((_, dt) => { U.uTime.value += Math.min(0.1, dt); blend(g.c.time, still ? 1 : 1 - Math.exp(-Math.min(0.1, dt) * 3)); // Align the painted highlights with actual cast shadows.
    LIGHT.uSun.value.copy(env.sun);
    LIGHT.uHaze.value.copy(env.fog);
    if(finish>=5){
      LIGHT.uRimC.value.copy(env.sunC);
      LIGHT.uRimDir.value.copy(env.sun);
      ENV.uSkyT.value.copy(env.top);ENV.uSkyH.value.copy(env.low);
      ENV.uRim2Dir.value.set(-env.sun.x,.46,-env.sun.z).normalize();
      ENV.uSunC.value.copy(env.sunC);ENV.uGnd.value.set('#8cb472');
      LIGHT.uHazeD.value=.0033;
    }
    LIGHT.uTint.value.copy(env.lit).multiplyScalar(0.80).addScalar(0.20);
    const lamps=scene.getObjectByName('Stadium lights') as THREE.Mesh<THREE.BufferGeometry,THREE.MeshBasicMaterial>|undefined;
    if(lamps) lamps.material.color.setScalar(finish>=11?.7+env.beam*7.5:.7);
    sun.current.position.copy(env.sun).multiplyScalar(110); sun.current.color.copy(env.sunC); sun.current.intensity = env.sunI; hemi.current.color.copy(env.hemiS); hemi.current.groundColor.copy(env.hemiG); hemi.current.intensity = env.hemiI; (scene.fog as THREE.FogExp2).color.copy(env.fog); cheer.value += ((g.phase === 'won' ? 1 : (g.phase === 'flight' || g.phase === 'after') && (g.flight?.kind === 'six' || g.flight?.kind === 'drone' || g.flight?.kind === 'target') ? 1 : g.tense ? 0.35 : 0.12) - cheer.value) * Math.min(1, dt * 5); }, -5);
  return <><hemisphereLight ref={hemi} /><directionalLight name="School sun" ref={sun} castShadow shadow-mapSize={[shadow, shadow]} shadow-radius={2.2} shadow-normalBias={0.008} shadow-bias={-0.00013}><orthographicCamera attach="shadow-camera" args={[-62, 62, 62, -62, 10, 230]} /></directionalLight></>;
}

/* ---------- camera: this is half of the feeling of a six ---------- */
export function Cam({ g, calm }: { g: Game; calm: boolean }) {
  const { camera, size } = useThree(), cam = camera as THREE.PerspectiveCamera, s = useMemo(() => ({ p: new THREE.Vector3(0.4, 2.6, 14), l: new THREE.Vector3(0, 1.5, 0), fov: 50, shake: 0, cut: true, P: new THREE.Vector3(), L: new THREE.Vector3(), t: 0, punch: 0 }), []);
  useEffect(() => g.on((e) => { if (e.type === 'contact') { s.punch = e.big ? (e.grade === 'perfect' ? 1 : e.grade === 'good' ? 0.55 : 0.2) : 0.12; s.shake = calm ? 0 : e.big ? (e.grade === 'perfect' ? 0.5 : e.grade === 'good' ? 0.3 : 0.08) : 0.03; } if (e.type === 'result' && e.kind === 'drone') s.shake = calm ? 0 : 0.7; if (e.type === 'glass') s.shake = calm ? 0 : 0.35; if (e.type === 'stumps') s.shake = calm ? 0 : 0.35; if (e.type === 'ball' || e.type === 'start' || e.type === 'menu') s.cut = e.type !== 'ball' || !!g.flight; if (e.type === 'ball' || e.type === 'won' || e.type === 'lost') s.cut = true; }), [g, calm]);
  useFrame((_, dt) => {
    const tall = size.width / size.height < 0.8, t = U.uTime.value, d = Math.min(0.05, dt); let k = 6, fov = tall ? 58 : 44; const F = g.flight, ph = g.phase; s.t += dt;
    if (ph === 'menu') { const a = Math.sin(t * 0.18) * 0.22 - 0.42, r = tall ? 4.6 : 3.34; s.P.set(HERO_AT.x + Math.sin(a) * r + (tall ? 0 : 0.75), .89, HERO_AT.z - Math.cos(a) * r); s.L.set(HERO_AT.x + (tall ? 0 : 0.81), tall ? 0.55 : .975, HERO_AT.z); fov = 42; k = 3; }
    else if (ph === 'won') { const a = Math.sin(t * 0.45) * 0.5; s.P.set(HERO_AT.x + Math.sin(a) * 4.4, 1.5 + 0.3 * Math.sin(t * 0.7), HERO_AT.z - Math.cos(a) * 4.4); s.L.set(HERO_AT.x, tall ? 0.7 : 1.25, HERO_AT.z); fov = 48; k = 4; }
    else if (ph === 'lost') { s.P.set(HERO_AT.x + 0.7, 1.3, HERO_AT.z - 3.8); s.L.set(HERO_AT.x, tall ? 0.6 : 1, HERO_AT.z); fov = 42; k = 1.6; }
    else if ((ph === 'flight' || ph === 'after') && F) {
      const big = F.kind === 'six' || F.kind === 'drone' || (g.grade !== 'contact' && g.shot !== 'run' && g.played?.fit === 'right'), b = g.ballNow()!, az = F.az * RAD, dx = Math.sin(az), dz = -Math.cos(az), el = (g.now - g.tPhase) / 1000, slow = ph === 'flight' && el * 1000 < g.slowMs;
      if (big && slow && !calm) { // low hero shot while time is slow
        s.P.set(HERO_AT.x + 1.9 * (F.az > 100 || F.az < -100 ? -0.4 : 1) + el * 0.35, 0.85, HERO_AT.z + (Math.abs(F.az) > 100 ? -3.1 : 2.9) - el * 0.25); s.L.set(HERO_AT.x + 0.35 + dx * 0.8, 1.45 + el * 0.7, HERO_AT.z + dz * 1.2); k = 30; fov = tall ? 62 : 52;
      } else if (big) { const run = Math.hypot(b[0], b[2] - HIT_Z), back = 6.5, f = Math.max(0, Math.min(run * 0.56, 34)); s.P.set(dx * (f - back) - dz * 1.4, 2.6 + Math.min(9, run * 0.12) + b[1] * 0.22, HIT_Z + dz * (f - back) + dx * 1.4); s.L.set(b[0], Math.max(0.6, b[1] * 0.8), b[2]); k = 7; fov = tall ? 60 : 46; }
      else if (g.played?.fit === 'wrong') { s.P.set(0.5, 2.2, 15); s.L.set(b[0] * 0.7, Math.max(1, b[1] * 0.75), b[2] * 0.7); k = 5; fov = tall ? 66 : 52; }
      else { const run = Math.hypot(b[0], b[2] - HIT_Z), hit = F.kind === 'target', f = Math.max(0, run * (hit ? 0.72 : 0.55) - 1), M = g.mover; let lx = b[0], lz = b[2]; if (hit && M) { const q = g.ft >= F.at ? { x: F.fx, z: F.fz } : moverPos(M, g.gt); lx = q.x; lz = q.z; } const sd = (F.az < 0 ? 1 : -1) * (hit ? Math.min(4.2, 1.2 + run * 0.16) : 1.2); s.P.set(dx * (f - 5) + dz * sd, 2.5 + run * 0.03, HIT_Z + dz * (f - 5) - dx * sd); s.L.set(lx, hit ? 1.5 : 0.8, lz); k = 6; fov = tall ? 58 : 44; }
    } else { const w = g.tense ? 0.7 : 0; { // the view leans with the batter, so you can see where you are aiming
      const ya = (Math.max(-90, Math.min(90, g.face)) * (tall ? 0.13 : 0.24) * (g.shot === 'scoop' ? 0.3 : 1) * Math.PI) / 180, cs = Math.cos(ya), sn = Math.sin(ya), ox = 0.72 - w * 0.2, oz = (tall ? 14.3 : 13.37) - w - HIT_Z, lz = -6 - HIT_Z; s.P.set(ox * cs - oz * sn, 2.25 - w * 0.25, HIT_Z + ox * sn + oz * cs); s.L.set(0.12 * cs - lz * sn, tall ? 1.55 : 1.75, HIT_Z + 0.12 * sn + lz * cs); } fov = (tall ? 62 : 45) - w * 3; k = 5; if (ph === 'stop') k = 0; }
    if (!tall && (ph === 'won' || ph === 'lost')) { const fx = s.L.x - s.P.x, fz = s.L.z - s.P.z, l = Math.hypot(fx, fz) || 1; s.P.x += (fz / l) * 0.95; s.P.z -= (fx / l) * 0.95; s.L.x += (fz / l) * 0.95; s.L.z -= (fx / l) * 0.95; }
    if (s.cut) { s.p.copy(s.P); s.l.copy(s.L); s.fov = fov; s.cut = false; } const a = 1 - Math.exp(-k * d); s.p.lerp(s.P, a); s.l.lerp(s.L, Math.min(1, a * 1.5)); s.fov += (fov - s.fov) * Math.min(1, a * 1.4);
    s.punch *= Math.exp(-d * 7); s.shake *= Math.exp(-d * 6); cam.position.copy(s.p); if (s.p.y < 0.3) cam.position.y = 0.3; const q = s.shake * 0.16; cam.position.x += Math.sin(t * 91) * q; cam.position.y += Math.sin(t * 77 + 1) * q; cam.lookAt(s.l); cam.rotateZ(Math.sin(t * 63) * s.shake * 0.02); const nf = s.fov - (calm ? 0 : s.punch * 7); if (Math.abs(nf - cam.fov) > 0.01) { cam.fov = nf; cam.updateProjectionMatrix(); }
  }, -1);
  return null;
}

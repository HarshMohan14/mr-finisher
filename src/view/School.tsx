import type { Char2 } from '../art/char2';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { BALLS, FIELD_R, SCHOOL, STUMP_Z, FIELDERS, fielderAt, homeOf, type Game } from '../game/game';
import { PAL, pick, rng } from '../lib/dims';
import { toon, FOG_FRAG } from '../lib/materials';
import { U } from '../lib/env';
import { Batch } from '../lib/batch';
import { GROUND_SPAN, crowdTextures, groundTexture, noiseTexture, pitchTexture, signText, machineScreen } from '../lib/textures';
import { BatchMesh } from './BatchMesh';
import { ink, part } from './Hero';

type Fan = { x: number; y: number; z: number; s: number };
const plan = () => {
  const b = new Batch(), r = rng(42), fans: Fan[] = [], JEANS = ['#1f5f8f', '#1f5f8f', '#3a2752'];
  const stand = (x: number, y: number, z: number) => { fans.push({ x, y: y + 0.62, z, s: 1 }); const a = Math.atan2(-x, HERO_Z - z), c = pick(r, JEANS); for (const s of [-1, 1]) b.b(x + s * 0.11 * Math.cos(a), y, z - s * 0.11 * Math.sin(a), 0.16, 0.85, 0.16, c); }, HERO_Z = 7;
  // school building
  const Z = SCHOOL.z, W = SCHOOL.w * 2, F = 4, wall = '#f8dfa8', trim = '#b8404a';
  b.b(0, 0, Z - 5.2, W, 12.4, 8, wall); b.b(0, 0, Z - 0.6, W + 1, 0.5, 2.6, '#d8c3b4');
  for (let f = 1; f <= 3; f++) b.b(0, f * F - 0.3, Z - 0.5, W + 1.2, 0.42, 2.8, f === 3 ? trim : '#fff8ec');
  for (let i = 0; i <= 17; i++) { const x = -W / 2 + (i * W) / 17; b.b(x, 0, Z + 0.5, 0.55, 12, 0.55, trim); b.b(x, 0, Z + 0.5, 0.75, 0.7, 0.75, '#fff8ec'); }
  for (let f = 0; f < 3; f++) for (let i = 0; i < 17; i++) { const x = -W / 2 + ((i + 0.5) * W) / 17, y = f * F; if (Math.abs(x) < 5.4 && f === 0) continue; const door = i % 3 === 1; b.b(x, y + 0.45, Z - 1.18, door ? 1.6 : 2.5, door ? 2.7 : 1.9, 0.1, '#fff8ec'); if (door) b.b(x, y + 0.45, Z - 1.12, 1.3, 2.5, 0.1, '#2f8c8f'); else { b.l(x, y + 1.0 - 0.42, Z - 1.12, 2.2, 1.6, 0.1, pick(r, ['#8fd2dc', '#8fd2dc', '#ffe3a6'])); b.b(x, y + 0.58, Z - 1.06, 0.08, 1.6, 0.06, '#fff8ec'); }
    if (f) { b.b(x, y + 0.95, Z + 0.5, W / 17, 0.12, 0.16, '#fff8ec'); for (let k = 0; k < 6; k++) b.b(x - 1.6 + k * 0.62, y + 0.12, Z + 0.5, 0.09, 0.85, 0.09, '#fff8ec'); if (r() < 0.62) stand(x + (r() - 0.5) * 2, y + 0.12, Z + 0.05); if (r() < 0.4) stand(x + (r() - 0.5) * 2.4, y + 0.12, Z + 0.1); } }
  // clock tower in the middle
  b.b(0, 0, Z - 0.4, 11, 13.6, 3.2, '#fff0c9'); b.b(0, 13.6, Z - 0.4, 12, 0.5, 4, trim); b.b(0, 14.1, Z - 1, 6, 6.4, 5, '#fff0c9'); b.b(0, 20.5, Z - 1, 7, 0.5, 6, trim); for (let k = 0; k < 4; k++) b.b(0, 21 + k * 0.75, Z - 1, 6 - k * 1.6, 0.75, 5 - k * 1.3, '#d9604f'); b.b(0, 0, Z + 1.25, 5, 5.2, 0.2, '#3a2752'); b.b(0, 5.2, Z + 1.4, 6.4, 0.4, 1.4, '#fff8ec'); for (const s of [-1, 1]) b.c(s * 2.9, 0, Z + 1.9, 0.28, 5.2, '#fff8ec'); for (let k = 0; k < 3; k++) b.b(0, k * 0.18, Z + 3.2 - k * 0.5, 8 - k, 0.18, 1.6, '#e6d3c2');
  for (const s of [-1, 1]) { b.c(s * 15.5, 0, Z + 5, 0.09, 13, '#fff8ec'); b.b(s * 15.5 + 1.2, 11.2, Z + 5, 2.4, 1.5, 0.06, s < 0 ? PAL.marigold : PAL.teal); }
  // compound wall, gate and houses behind it
  const seg = 72; for (let i = 0; i < seg; i++) { const a = (i / seg) * Math.PI * 2, x = Math.cos(a) * 54, z = Math.sin(a) * 54; if (z < -44) continue; const m = new THREE.Matrix4().makeRotationY(-a + Math.PI / 2).setPosition(x, 0, z); b.at(m, () => { b.b(0, 0, 0, 4.8, 2.1, 0.35, i % 2 ? '#f3b38a' : '#f7c79c'); b.b(0, 2.1, 0, 4.9, 0.16, 0.5, '#fff8ec'); b.b(-2.4, 0, 0, 0.5, 2.5, 0.55, trim); }); }
  const WALLS = ['#f7b05b', '#ef7f6c', '#6fc3c0', '#f4d06f', '#e98bb0', '#8fb7e8', '#f2e2c4', '#a7cf8a'];
  const house = (x: number, z: number, w: number, d: number, fl: number, ry: number, c: string) => b.at(new THREE.Matrix4().makeRotationY(ry).setPosition(x, 0, z), () => {
    const H = fl * 3.1; b.b(0, 0, 0, w, H, d, c); for (let f = 1; f <= fl; f++) b.b(0, f * 3.1 - 0.16, 0, w + 0.45, 0.24, d + 0.45, '#fff8ec'); const n = Math.max(2, Math.floor(w / 2.6));
    for (let f = 0; f < fl; f++) for (let i = 0; i < n; i++) { const q = -w / 2 + (w * (i + 0.5)) / n, y = f * 3.1 + 0.95; b.b(q, y, d / 2, 1.5, 1.6, 0.16, '#fff8ec'); b.l(q, y + 0.13, d / 2 + 0.03, 1.2, 1.34, 0.16, pick(r, ['#ffd27a', '#ffe3a6', '#8fd2dc'])); b.b(q, y + 1.72, d / 2 + 0.35, 1.9, 0.1, 0.7, pick(r, [PAL.coral, PAL.teal, '#fff8ec'])); }
    b.b(0, H, d / 2, w, 0.7, 0.2, c); b.b(w / 2 - 1.6, H, 0, 2.6, 2.3, 2.6, pick(r, WALLS)); for (let k = 0; k < 4; k++) b.c(-w / 2 + 1.5, H + 0.9 + k * 0.42, 0, k % 2 ? 0.86 : 0.92, 0.42, k % 2 ? '#2b2740' : '#38324f'); for (let k = 0; k < 3; k++) if (r() < 0.6) b.b(-0.5 + k * 1.2, H + 1.1, d / 2 - 1, 0.7, 0.9, 0.05, pick(r, ['#f4553f', '#ffb21a', '#2f7fe0', '#f0578f'])); });
  for (let row = 0; row < 2; row++) for (let i = 0; i < 46; i++) { const a = (i / 46) * Math.PI * 2 + row * 0.07, R = 66 + row * 17 + r() * 3, x = Math.cos(a) * R, z = Math.sin(a) * R; if (z < -42 && Math.abs(x) < 44 + row * 4 && row === 0) continue; house(x, z - (z < -40 ? 12 : 0), 7.4 + r() * 1.4, 8, 2 + row + Math.floor(r() * 2), Math.atan2(-x, -z), pick(r, WALLS)); }
  // trees
  const tree = (x: number, z: number, s: number, cols: string[]) => { b.beam({ x, y: 0, z }, { x: x + s * 0.35, y: s * 4.2, z }, s * 0.3, '#7b4a3a'); for (let k = 0; k < 9; k++) { const a = k * 2.4, q = k ? 1.5 + r() * 0.8 : 0; b.s(x + Math.cos(a) * q * s, s * (5.3 + (k % 3) * 0.9), z + Math.sin(a) * q * s, s * (1.5 + r() * 0.6), cols[k % cols.length], 0.8); } };
  const green = ['#3f9a4a', '#57b04e', '#2f8450'], red = ['#f4553f', '#ff7a45', '#e23f45']; for (const [x, z, s, q] of [[-31, -44, 1.5, 0], [33, -43, 1.6, 1], [-47, -19, 1.4, 0], [48, -17, 1.5, 0], [-50, 8, 1.6, 1], [50, 10, 1.4, 0], [-39, 33, 1.5, 0], [38, 34, 1.5, 0], [-15, 51, 1.4, 0], [17, 51, 1.5, 1]]) tree(x, z, s, q ? red : green);
  // boundary: painted stones and little flags
  for (let i = 0; i < 96; i++) { const a = (i / 96) * Math.PI * 2, x = Math.cos(a) * FIELD_R, z = Math.sin(a) * FIELD_R; b.b(x, 0, z, 0.55, 0.26, 0.4, i % 2 ? '#fff8ec' : PAL.coral, [0, -a, 0]); if (i % 8 === 0) { b.c(x, 0, z, 0.035, 1.5, '#fff8ec'); b.b(x + 0.3, 1.08, z, 0.6, 0.4, 0.03, i % 16 ? PAL.marigold : PAL.teal, [0, -a, 0]); } }
  // benches, bags, cycle stand, water cooler, basketball hoop
  for (const [cx, cz] of [[-49, -6], [49, -3], [-45, 21], [46, 22], [-28, 41], [27, 42], [0, 49]]) { const ry = Math.atan2(-cx, -cz), m = new THREE.Matrix4().makeRotationY(ry).setPosition(cx, 0, cz); b.at(m, () => { for (const s of [0, 1]) { b.b(0, 0.32 + s * 0.4, -s * 0.9, 9, 0.12, 0.5, PAL.timber); for (const x of [-4, 0, 4]) b.b(x, 0, -s * 0.9, 0.14, 0.32 + s * 0.4, 0.4, '#5f4a6a'); } }); for (let s = 0; s < 2; s++) for (let i = 0; i < 11; i++) { if (r() < 0.12) continue; const p = new THREE.Vector3(-4.1 + i * 0.82, 0, 0.55 - s * 1.4).applyMatrix4(m); stand(p.x, s * 0.42, p.z); } }
  for (let i = 0; i < 44; i++) { const a = -Math.PI / 2 + (i - 21.5) * 0.031 + (i < 22 ? -0.14 : 0.14), q = 48.6 + r() * 1.6; stand(Math.cos(a) * q, 0, Math.sin(a) * q); }
  b.at(new THREE.Matrix4().makeRotationY(0.9).setPosition(-41, 0, -30), () => { b.b(0, 2.7, 0, 9, 0.14, 3, PAL.teal); for (const x of [-4.2, 0, 4.2]) b.c(x, 0, -1.2, 0.07, 2.7, '#fff8ec'); for (let i = 0; i < 7; i++) { const x = -3.6 + i * 1.2, c = pick(r, [PAL.coral, PAL.marigold, '#2f7fe0', '#3a2752']); for (const z of [-0.5, 0.55]) { b.beam({ x: x - 0.02, y: 0.34, z }, { x: x + 0.02, y: 0.34, z }, 0.33, '#3a2752'); } b.beam({ x, y: 0.34, z: -0.5 }, { x, y: 0.85, z: 0.35 }, 0.03, c); b.beam({ x, y: 0.82, z: -0.3 }, { x, y: 0.85, z: 0.35 }, 0.03, c); b.b(x, 0.95, 0.35, 0.5, 0.05, 0.05, '#3a2752'); } });
  b.at(new THREE.Matrix4().makeRotationY(-0.8).setPosition(42, 0, -30), () => { b.c(0, 0, 0, 0.12, 4, '#fff8ec'); b.b(0, 3.3, 0.5, 2.4, 1.6, 0.1, '#fff8ec'); b.b(0, 3.6, 0.56, 0.9, 0.6, 0.06, PAL.coral); b.b(0, 3.4, 0.95, 0.6, 0.06, 0.6, PAL.coral); });
  // stumps at the batter's end
  const g = 0.095; for (const x of [-g, 0, g]) b.c(x, 0, -8.6, 0.024, 0.71, PAL.marigold);
  return { b, fans };
};
const PLAN = plan();

export function School({ outline }: { outline: boolean }) {
  const map = useMemo(groundTexture, []), noise = useMemo(noiseTexture, []), pm = useMemo(() => toon({ map: pitchTexture(8), polygonOffset: true, polygonOffsetFactor: -1 }), []);
  const ground = useMemo(() => { const m = toon({ map }); m.onBeforeCompile = (s) => { Object.assign(s.uniforms, { uTime: U.uTime, uNoise: { value: noise } }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <project_vertex>', '#include <project_vertex>\nvW = (modelMatrix*vec4(transformed,1.)).xyz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; uniform sampler2D uNoise; uniform float uTime;').replace('#include <map_fragment>', `#include <map_fragment>
    { float near = 1.-smoothstep(8.,50.,distance(vW,cameraPosition)); diffuseColor.rgb *= 1.+(texture2D(uNoise,vW.xz*vec2(1.7,.8)).r*.6+texture2D(uNoise,vW.zx*.3).r*.4-.5)*1.1*near; float w = texture2D(uNoise,vW.xz*.01+uTime*.012).r*texture2D(uNoise,vW.xz*.024-vec2(uTime*.02,0.)).r; diffuseColor.rgb += vec3(.1,.1,.01)*smoothstep(.27,.4,w); }`); }; return m; }, [map, noise]);
  const line = useMemo(() => toon({ color: '#fffdf4', polygonOffset: true, polygonOffsetFactor: -3 }), []), name = useMemo(() => signText('PATANG PUBLIC SCHOOL', '#b8404a', '#fff3cf', 1400, 170, 118), []), notice = useMemo(() => signText('PLEASE DO NOT BREAK WINDOWS', '#12909a', '#fff8ec', 1400, 150, 80), []);
  const marks: [number, number, number, number][] = []; for (const [z, s] of [[STUMP_Z, 1], [-8.6, -1]]) { marks.push([0, z, 2.64, 0.055], [0, z - s * 1.22, 3.5, 0.055]); for (const x of [-1.32, 1.32]) marks.push([x, z, 0.055, 2.44]); }
  return <group>
    <mesh rotation-x={-Math.PI / 2} receiveShadow material={ground}><planeGeometry args={[GROUND_SPAN, GROUND_SPAN]} /></mesh>
    <mesh rotation-x={-Math.PI / 2} position-y={-0.08} receiveShadow material={useMemo(() => toon({ color: '#cbb487' }), [])}><circleGeometry args={[900, 40]} /></mesh>
    <mesh rotation-x={-Math.PI / 2} position-y={0.012} receiveShadow material={pm}><planeGeometry args={[3.4, 24]} /></mesh>
    {marks.map(([x, z, w, h], i) => <mesh key={i} rotation-x={-Math.PI / 2} position={[x, 0.02, z]} material={line} receiveShadow><planeGeometry args={[w, h]} /></mesh>)}
    <BatchMesh batch={PLAN.b} outline={outline} name="school" />
    <mesh position={[0, 11.5, SCHOOL.z + 1.3]}><planeGeometry args={[10.4, 1.28]} /><meshBasicMaterial map={name} /></mesh>
    <mesh position={[0, 7.9, SCHOOL.z + 1.3]}><planeGeometry args={[9.2, 1]} /><meshBasicMaterial map={notice} /></mesh>
    <Clock /><Fans />
  </group>;
}
function Clock() { const h = useRef<THREE.Mesh>(null!), m = useRef<THREE.Mesh>(null!); useFrame(() => { m.current.rotation.z = -U.uTime.value * 0.1; h.current.rotation.z = -0.9 - U.uTime.value * 0.01; });
  return <group position={[0, 17.4, SCHOOL.z + 1.56]}><mesh><circleGeometry args={[1.9, 32]} /><meshBasicMaterial color="#2a1b3d" /></mesh><mesh position-z={0.02}><circleGeometry args={[1.65, 32]} /><meshBasicMaterial color="#fff8ec" /></mesh><mesh ref={h} position-z={0.05}><boxGeometry args={[0.2, 1.7, 0.02]} /><meshBasicMaterial color="#2a1b3d" /></mesh><mesh ref={m} position-z={0.07}><boxGeometry args={[0.12, 2.7, 0.02]} /><meshBasicMaterial color="#f4553f" /></mesh></group>; }

export const cheer = { value: 0.2 };
/** Classmates: one draw call. They jump when `cheer` goes up. */
function Fans() {
  const { geo, mat } = useMemo(() => {
    const r = rng(5), pos: number[] = [], rnd: number[] = [], col: number[] = [], C = new THREE.Color(); for (const f of PLAN.fans) { pos.push(f.x, f.y, f.z); rnd.push(Math.floor(r() * 16), r() * 6.28, r(), f.s * (0.94 + r() * 0.14)); C.set(r() < 0.66 ? '#fdf8ee' : pick(r, [PAL.marigold, PAL.coral, PAL.teal, '#8fb7e8'])); col.push(C.r, C.g, C.b); }
    const geo = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1, 1) as any); geo.setAttribute('aPos', new THREE.InstancedBufferAttribute(new Float32Array(pos), 3)); geo.setAttribute('aRnd', new THREE.InstancedBufferAttribute(new Float32Array(rnd), 4)); geo.setAttribute('aCol', new THREE.InstancedBufferAttribute(new Float32Array(col), 3)); geo.instanceCount = PLAN.fans.length;
    const { map, mask } = crowdTextures();
    const mat = new THREE.ShaderMaterial({ side: THREE.DoubleSide, alphaToCoverage: true, uniforms: { ...U, map: { value: map }, mask: { value: mask }, uCheer: cheer },
      vertexShader: `attribute vec3 aPos; attribute vec4 aRnd; attribute vec3 aCol; uniform float uTime,uCheer; varying vec2 vU; varying vec3 vC; varying float vD;
        void main(){ vec2 f = normalize(cameraPosition.xz-aPos.xz); vec3 R = vec3(f.y,0.,-f.x); float hop = pow(abs(sin(uTime*(2.6+aRnd.z*1.6)*(1.+uCheer*.35)+aRnd.y)),1.5)*(.02+uCheer*.5*(.5+aRnd.z)); float s = aRnd.w;
        vec3 p = aPos + R*(position.x*s*.92+sin(uTime*2.+aRnd.y)*.05*uv.y) + vec3(0.,(position.y+.5)*s*1.02+hop,0.); float i = aRnd.x; vU = (vec2(mod(i,4.),3.-floor(i/4.))+uv)*.25; vC = aCol; vD = distance(p,cameraPosition); gl_Position = projectionMatrix*viewMatrix*vec4(p,1.); }`,
      fragmentShader: `uniform sampler2D map,mask; uniform vec3 uCrowd; ${FOG_FRAG} varying vec2 vU; varying vec3 vC; varying float vD; void main(){ vec4 t = texture2D(map,vU); if(t.a<.35) discard; float m = texture2D(mask,vU).r; vec3 c = t.rgb/max(t.a,.02); c = mix(c,c*vC,m)*uCrowd; gl_FragColor = vec4(haze(c,vD),smoothstep(.3,.6,t.a));\n#include <colorspace_fragment>\n }` });
    return { geo, mat };
  }, []);
  return <mesh geometry={geo} material={mat} frustumCulled={false} />;
}

/** The batter's stumps: they fly when you miss. */
export function Stumps({ g }: { g: Game }) {
  const root = useMemo(() => { const G = new THREE.Group(), w = toon({ color: PAL.marigold }), c = toon({ color: PAL.coral }); for (const x of [-0.095, 0, 0.095]) { const h = new THREE.Group(); h.position.set(x, 0, STUMP_Z); const a = part(new THREE.CylinderGeometry(0.024, 0.024, 0.71, 12), w, h); a.position.y = 0.355; const k = part(new THREE.CylinderGeometry(0.0255, 0.0255, 0.05, 12), c, h, false); k.position.y = 0.55; G.add(h); } for (const x of [-0.048, 0.048]) { const b = part(new THREE.CylinderGeometry(0.014, 0.014, 0.1, 8), c, G); b.rotation.z = Math.PI / 2; b.position.set(x, 0.722, STUMP_Z); } return G; }, []), s = useRef(-1);
  useEffect(() => g.on((e) => { if (e.type === 'stumps') s.current = 0; if (e.type === 'ball') s.current = -1; }), [g]);
  useFrame((_, dt) => { const k = root.children, t = s.current; if (t >= 0) s.current += dt; for (let i = 0; i < 3; i++) { k[i].rotation.set(t < 0 ? 0 : Math.min(1.35, t * 7) * [0.75, 1, 0.6][i], 0, t < 0 ? 0 : Math.min(0.4, t * 2) * (i - 1)); } for (let i = 0; i < 2; i++) { const o = k[3 + i]; const u = Math.max(0, t); o.position.set((i ? 0.048 : -0.048) + (i ? 1 : -1) * u * 0.8, Math.max(0.02, 0.722 + u * 3.6 - u * u * 6), STUMP_Z + u * 1.6); o.rotation.x = u * 14; } });
  return <primitive object={root} />;
}

/** "Dhamaka 3000", the bowling machine with a face. */
export function Machine({ g }: { g: Game }) {
  const k = useMemo(() => {
    const G = new THREE.Group(), body = new THREE.Group(), M = { a: toon({ color: PAL.coral }), b: toon({ color: '#3a2752' }), w: toon({ color: PAL.white }), y: toon({ color: PAL.marigold }), t: toon({ color: PAL.teal }) }; G.position.set(0, 0, -10.6); body.position.y = 1.5; G.add(body);
    for (let i = 0; i < 3; i++) { const a = (i / 3) * 6.283 + 0.5, l = part(new THREE.CylinderGeometry(0.05, 0.07, 1.35, 10), M.b, G); l.position.set(Math.cos(a) * 0.36, 0.62, Math.sin(a) * 0.36); l.rotation.set(Math.sin(a) * 0.55, 0, -Math.cos(a) * 0.55); }
    const box = part(new THREE.BoxGeometry(1.25, 0.95, 0.85, 1, 1, 1), M.a, body); box.position.y = 0.2; const top = part(new THREE.BoxGeometry(1.35, 0.12, 0.95), M.y, body); top.position.y = 0.72;
    const scr = machineScreen(), s = new THREE.Mesh(new THREE.PlaneGeometry(1.08, 0.54), new THREE.MeshBasicMaterial({ map: scr.t })); s.position.set(0, 0.37, 0.431); body.add(s);
    const wheels = [-1, 1].map((q) => { const w = part(new THREE.CylinderGeometry(0.36, 0.36, 0.17, 24), M.b, body); w.rotation.x = 0; w.position.set(q * 0.45, -0.1, 0.52); const h = part(new THREE.BoxGeometry(0.56, 0.19, 0.1), M.y, w, false); h.position.y = 0; return w; });
    const tube = part(new THREE.CylinderGeometry(0.15, 0.13, 0.55, 18), M.w, body); tube.rotation.x = Math.PI / 2; tube.position.set(0, -0.08, 0.62); const hole = part(new THREE.CylinderGeometry(0.1, 0.1, 0.02, 16), M.b, body, false); hole.rotation.x = Math.PI / 2; hole.position.set(0, -0.08, 0.9);
    const pole = part(new THREE.CylinderGeometry(0.03, 0.03, 0.4, 8), M.b, body); pole.position.y = 0.98; const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.17, 18, 12), new THREE.MeshBasicMaterial({ color: '#555' })); lamp.position.y = 1.25; body.add(lamp, ); const halo = new THREE.Mesh(new THREE.CircleGeometry(0.6, 28), new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); halo.position.y = 1.25; body.add(halo);
    for (const q of [-1, 1]) { const e = part(new THREE.SphereGeometry(0.1, 12, 10), M.t, body); e.position.set(q * 0.7, 0.3, 0); }
    return { G, body, wheels, lamp: lamp.material as THREE.MeshBasicMaterial, halo: halo.material as THREE.MeshBasicMaterial, scr };
  }, []), st = useRef({ kick: 9, hurt: 9, told: false });
  useEffect(() => g.on((e) => { if (e.type === 'ball') { k.scr.draw('. . .', '#ffd35a', e.last ? 'angry' : 'open'); st.current.told = false; } if (e.type === 'release') st.current.kick = 0; if (e.type === 'result' && (e.kind === 'six' || e.kind === 'drone' || e.kind === 'target')) { k.scr.draw(e.kind !== 'six' ? 'OH NO!' : 'OUCH!', '#ff5a5a', 'dizzy'); st.current.hurt = 0; } if (e.type === 'result' && (e.kind === 'bowled' || e.kind === 'caught')) k.scr.draw('HA HA', '#7fe0dc', 'open'); if (e.type === 'menu') k.scr.draw('READY', '#ffd35a', 'open'); }), [g]);
  useFrame((_, dt) => {
    const s = st.current, t = U.uTime.value; if (g.reading && !s.told) { s.told = true; k.scr.draw(BALLS[g.type].label, BALLS[g.type].col, g.ballsLeft === 1 ? 'angry' : 'open'); } s.kick += dt; s.hurt += dt; const left = g.tRel - g.now, warm = g.phase === 'ready' && left < 700, on = g.phase === 'ready' || g.phase === 'bowl';
    k.wheels.forEach((w, i) => { w.rotation.y += dt * (on ? 26 : 4) * (i ? -1 : 1); }); const tilt: any = { short: 0.12, yorker: 0.02, good: 0.06, slow: -0.08, fast: 0.05 };
    k.body.rotation.x = THREE.MathUtils.lerp(k.body.rotation.x, tilt[g.type] ?? 0, 0.1); k.body.position.z = -0.35 * Math.exp(-s.kick * 9); k.body.rotation.z = (warm ? Math.sin(t * 60) * 0.012 : 0) + (s.hurt < 0.9 ? Math.sin(s.hurt * 26) * 0.12 * (1 - s.hurt / 0.9) : 0); k.body.position.y = 1.5 + Math.sin(t * 2.4) * 0.02;
    const c = g.phase === 'bowl' ? '#54e07a' : warm ? '#ffc21a' : '#6b5d85'; k.lamp.color.set(c); k.halo.color.set(c); k.halo.opacity = g.phase === 'bowl' ? 0.55 : warm ? 0.22 + 0.2 * Math.sin(t * 24) : 0;
  });
  return <primitive object={k.G} />;
}

/** The same seven home positions and intercept times, with light academy rigs. */
export function Kids({ g, fielders }: { g: Game; fielders: Char2[] }) {
  const ks = useMemo(() => FIELDERS.map((f, i) => {
    const [x,z]=homeOf(f), player=fielders[i], G=player.root;
    G.position.set(x,0,z);
    return {player,G,x,z,ph:rng(i+60)()*6,stance:''};
  }), [fielders]);
  useEffect(() => g.on((e) => { if (e.type === 'start' || e.type === 'menu') ks.forEach((k) => k.G.position.set(k.x, 0, k.z)); }), [g]);
  useFrame((_, dt) => {
    const F = g.flight, t = U.uTime.value; ks.forEach((k, i) => {
      let tx = k.x, tz = k.z, speed = 5; const chase = !!F && (g.phase === 'flight' || g.phase === 'after') && F.fielder === i;
      if (g.phase === 'won') { tx = -0.66 + (i - 3) * 0.78; tz = 9.5 + (i % 2) * 0.8; speed = 15; }
      // The chaser reacts, sprints to the interception point, then dives, jumps or reaches so the hands meet the ball as it arrives.
      const C = chase ? fielderAt(F!, g.ft) : null, sc = k.G.scale.x || 1;
      if (C) { k.G.position.set(C.x, C.lift, C.z); k.G.rotation.y = C.yaw; }
      else { const dx = tx - k.G.position.x, dz = tz - k.G.position.z, d = Math.hypot(dx, dz), m = Math.min(d, speed * dt); if (d > 0.02) { k.G.position.x += (dx / d) * m; k.G.position.z += (dz / d) * m; } }
      const mv = C ? C.moving && C.k < 0.5 : Math.hypot(tx - k.G.position.x, tz - k.G.position.z) > 0.1, party = g.phase === 'won' && !mv;
      if (!C) k.G.rotation.y = mv ? Math.atan2(tx - k.G.position.x, tz - k.G.position.z) : Math.atan2(-0.6 - k.G.position.x, 7.8 - k.G.position.z);
      const sw = mv ? Math.sin(t * 17 + k.ph) : 0, pose = C ? F!.pose : '', reach = C && C.k > 0;
      const state = party ? 'cheer' : reach ? 'reach' : mv ? 'run' : 'ready';
      if (!C) k.G.position.y = party ? Math.abs(Math.sin(t * 6 + k.ph)) * .37 : mv ? Math.abs(sw) * .065 : 0; else if (mv) k.G.position.y += Math.abs(sw) * .065;
      // Standing players can reuse their last pose. Solve only the moving or reaching rig.
      if (state === k.stance && !mv && !party && !reach) return;
      k.stance = state;
      if (reach && C) {
        const hy = C.handY / sc, hf = C.handF / sc, dive = pose === 'dive' ? C.k : 0, low = pose === 'gather' || C.handY < 0.75 ? C.k : 0, up = C.handY > 1.4 ? C.k : 0;
        k.player.pose({
          hips: [0, .8 - .32 * Math.max(dive, low) + .08 * up, 0], hipsR: [.17 + .5 * dive, 0, 0],
          chestR: [.58 * (1 - up) + .5 * Math.max(dive, low) - .12 * up, 0, 0], headR: [.02 + .3 * low - .2 * up, 0, 0],
          footL: [.274, .085, dive * -.35], footR: [-.274, .085 + dive * .2, dive * .3], fyL: .28, fyR: -.28,
          gripL: [.082, hy, hf], gripR: [-.082, hy, hf], curlL: .38, curlR: .38, elbL: [1, -.28, -.25], elbR: [-1, -.28, -.25]
        }, t);
        return;
      }
      const hands = party ? 1.95 : .67, spread = party ? .37 : .245;
      k.player.pose({
        hips:[0,party?.99:mv?.93:.80,0],hipsR:[.17,-sw*.24,0],
        chestR:[party?-.09:mv?.24:.58,sw*.31,0],
        headR:[party?-.27:.02,0,0],
        footL:[mv?.11:.274,.085+Math.max(0,-sw)*.25,sw*.39],
        footR:[mv?-.11:-.274,.085+Math.max(0,sw)*.25,-sw*.39],fyL:.28,fyR:-.28,
        gripL:mv?[.26,1.18-.19*sw,.26-.27*sw]:[spread,hands,party?.04:.38],
        gripR:mv?[-.26,1.18+.19*sw,.26+.27*sw]:[-spread,hands,party?.04:.38],
        curlL:.38,curlR:.38,elbL:[1,-.28,-.25],elbR:[-1,-.28,-.25]
      },t);
    });
  });
  return <>{ks.map((k, i) => <primitive key={i} object={k.G} />)}</>;
}

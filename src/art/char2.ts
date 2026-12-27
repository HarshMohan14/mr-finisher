import { finish } from './finish';
import { modelURL } from './assets';
import * as THREE from 'three';
import { fitHead, loadHeads } from './academy';
import { inkLine } from './cel';
import { mat, type Kind } from './mat';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), A3 = (a: number[]) => V(a[0], a[1], a[2]);
type MD = Partial<Parameters<typeof mat>[0]> & { kind: Kind; base: string; shade: string };
export const MATS: Record<string, MD> = {
  skin: { kind: 'skin', base: '#e79c60', shade: '#ab5c39', rough: 0.52, spec: 0.32, refl: 0.10 }, face: { kind: 'skin', base: '#e79c60', shade: '#ab5c39', rough: 0.50, spec: 0.34, refl: 0.10 },
  eye: { kind: 'eye', base: '#ffffff', shade: '#ffffff', iris: ['#3d1508', '#d9822b'] }, ink: { kind: 'leather', base: '#22152c', shade: '#120a1c', rough: 0.5, spec: 0.12, refl: 0.05 }, teeth: { kind: 'teeth', base: '#fffaf0', shade: '#dccfd6', rough: 0.25, spec: 0.5, refl: 0.2 },
  hair: { kind: 'hair', base: '#352a63', shade: '#150e30', tip: '#e8b04c', rough: 0.4, refl: 0.10, side: THREE.DoubleSide }, shirt: { kind: 'cloth', base: '#e2dbf0', shade: '#9183c2', rough: 0.8, spec: 0.10, refl: 0.05, sheen: 0.20, weave: 520, bump: 1, cut: 0.34, side: THREE.DoubleSide }, tie: { kind: 'cloth', base: '#d42c43', shade: '#74142f', rough: 0.55, spec: 0.3, refl: 0.12, sheen: 0.25, weave: 420, bump: 1 },
  shirt2: { kind: 'cloth', base: '#e4ddf2', shade: '#9183c2', rough: 0.8, spec: 0.10, refl: 0.05, sheen: 0.20, weave: 520, bump: 1, cut: 0.22, side: THREE.DoubleSide }, thread: { kind: 'cloth', base: '#8f82b8', shade: '#5a4c8a' }, lace: { kind: 'cloth', base: '#fff8ea', shade: '#b8a8b4', weave: 600, bump: 1 }, tread: { kind: 'leather', base: '#c9b49a', shade: '#6a5560' }, badgeEdge: { kind: 'cloth', base: '#ffffff', shade: '#a99cc4' },
  badge: { kind: 'cloth', base: '#3f8ff2', shade: '#1f4f9f', weave: 500, bump: 1 }, pants: { kind: 'cloth', base: '#4b4192', shade: '#221a52', rough: 0.7, spec: 0.16, refl: 0.07, sheen: 0.28, weave: 420, bump: 1, cut: 0.30, side: THREE.DoubleSide }, belt: { kind: 'leather', base: '#352a3c', shade: '#17101f', rough: 0.42, spec: 0.45, refl: 0.14, bump: 1 }, metal: { kind: 'metal', base: '#ffe9c0', shade: '#8a6a50', rough: 0.18, spec: 1, refl: 0.9 },
  cream: { kind: 'leather', base: '#fbeed8', shade: '#b39a9c', rough: 0.45, spec: 0.35, refl: 0.16, bump: 1 }, red: { kind: 'leather', base: '#d62b42', shade: '#74122f', rough: 0.36, spec: 0.55, refl: 0.24, bump: 1 }, shoe: { kind: 'leather', base: '#d62b42', shade: '#74122f', rough: 0.34, spec: 0.6, refl: 0.26, bump: 1 }, shoe2: { kind: 'leather', base: '#fff3e2', shade: '#b39ca6', rough: 0.4, spec: 0.4, refl: 0.18, bump: 1 }, trim: { kind: 'cloth', base: '#ffffff', shade: '#9a90c0', weave: 420, bump: 1, cut: 0.2, side: THREE.DoubleSide }, threadred: { kind: 'cloth', base: '#e02a3c', shade: '#7a1430' }, sole: { kind: 'leather', base: '#fff6e6', shade: '#b9a5aa', rough: 0.5, spec: 0.25, refl: 0.12 }, band: { kind: 'cloth', base: '#ffc42a', shade: '#c26f12', rough: 0.6, spec: 0.22, refl: 0.10, sheen: 0.25, weave: 300, bump: 1, side: THREE.DoubleSide }, button: { kind: 'leather', base: '#ffffff', shade: '#a99cc4', rough: 0.2, spec: 0.8, refl: 0.4 },
};
const TL = new THREE.TextureLoader(), tex = (n: string) => { const t = TL.load(modelURL(n+".jpg")); t.anisotropy = 8; return t; };
export type Pose2 = { hips: number[]; hipsR?: number[]; chestR?: number[]; headR?: number[]; gripL?: number[]; gripR?: number[]; axL?: number[]; axR?: number[]; elbL?: number[]; elbR?: number[]; footL: number[]; footR: number[]; fyL?: number; fyR?: number; fpL?: number; fpR?: number; kneeL?: number[]; kneeR?: number[]; curlL?: number; curlR?: number; wind?: number[]; flap?: number };
export class Char2 {
  sculpt?: ReturnType<typeof fitHead>;
  root = new THREE.Group(); J: Record<string, THREE.Vector3> = {}; bones: Record<string, THREE.Bone> = {}; mats: Record<string, THREE.ShaderMaterial> = {}; W: Record<string, { p: THREE.Vector3; q: THREE.Quaternion }> = {}; info: any; tails: THREE.Mesh[] = []; ink = inkLine('#2a1630', 0.00047, 0.007);
  static async load(name: string, over: Record<string, Partial<MD>> = {}, paint?: (info: any, J: any) => THREE.Texture) { const [m, b, head] = await Promise.all([fetch(modelURL(name+".json")).then((r) => r.json()), fetch(modelURL(name+".bin")).then((r) => r.arrayBuffer()), /^(hero|fast|swing|seam|spin)2$/.test(name) ? loadHeads() : null]);
    const ch = new Char2(m, b, over, head ? undefined : paint, !!head);
    if (head) {
      ch.sculpt = fitHead(head, name.replace(/2$/, ''), ch.J);
      ch.bones.head.add(ch.sculpt.portrait);
      ch.root.add(ch.sculpt.neck);
    }
    return ch;
   }
  constructor(m: any, b: ArrayBuffer, over: Record<string, Partial<MD>>, paint?: (info: any, J: any) => THREE.Texture, sculpt=false) {
    const n = m.n, o = m.offs, g = new THREE.BufferGeometry(), cp = (a: number, l: number) => b.slice(a, a + l); this.info = m;
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(cp(o[0], n * 12)), 3)); const nr = new Int16Array(cp(o[1], n * 8)), N3 = new Float32Array(n * 3); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) N3[i * 3 + k] = nr[i * 4 + k] / 32767; g.setAttribute('normal', new THREE.BufferAttribute(N3, 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(cp(o[2], n * 8)), 2)); g.setAttribute('aux', new THREE.BufferAttribute(new Uint8Array(cp(o[3], n * 4)), 4, true)); g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array(cp(o[4], n * 4)), 4)); const w8 = new Uint8Array(cp(o[5], n * 4)), w = new Float32Array(n * 4); for (let i = 0; i < n; i++) { let t = 0; for (let k = 0; k < 4; k++) t += w8[i * 4 + k]; for (let k = 0; k < 4; k++) w[i * 4 + k] = w8[i * 4 + k] / t; } g.setAttribute('skinWeight', new THREE.BufferAttribute(w, 4)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(cp(o[6], m.tri * 12)), 1));
    for (const k in m.joints) this.J[k] = A3(m.joints[k]); const bl: THREE.Bone[] = m.bones.map((k: string) => { const q = new THREE.Bone(); q.name = k; q.position.copy((this.J[k] ??= this.J.chest)); this.bones[k] = q; this.root.add(q); return q; }); this.root.updateMatrixWorld(true);
    const ms: THREE.Material[] = [], ls: THREE.Material[] = [], none = new THREE.MeshBasicMaterial({ visible: false }); m.groups.forEach(([k, s, c, line]: [string, number, number, number], i: number) => { 
      if (sculpt && (['face','eye','teeth','ink','band'].includes(k) || (k==='hair' && this.J.knot))) return;
      // Fit the individual hairstyles to the new skull. Keep the rig weights.
      if (sculpt && !this.J.knot && (k==='hair'||k==='shirt'||k==='shirtIn')) {
        const pos = g.getAttribute('position'), h=this.J.head;
        const ids = new Set(g.index!.array.subarray(s,s+c));
        for(const v of ids) {
          const x=pos.getX(v), y=pos.getY(v), z=pos.getZ(v);
          if(k==='hair') {
            const crest = Math.max(0,y-h.y-.11);
            const sweep = h.y>1.72 ? -.36 : h.y>1.66 ? .46 : 0;
            pos.setXYZ(v, x*1.1+crest*sweep, h.y+(y-h.y)*1.13+.018, h.z+(z-h.z)*(h.y>1.58&&h.y<1.66?.965:1.12)-.01);
          } else {
            const a=.038*(1-THREE.MathUtils.smoothstep(y,this.J.hips.y,this.J.hips.y+.17));
            pos.setXYZ(v,x*(1+a),y,z+(z-this.J.hips.z)*a);
          }
        }
      }
      g.addGroup(s, c, ms.length); const d = { ...(MATS[k] ?? MATS.cream), ...(k === 'face' ? over.skin : {}), ...over[k] } as MD; const mp = m.maps?.[k]; if (mp) { d.nmap = tex(mp + '_n'); d.dmap = tex(mp + '_d'); } if (k.endsWith('In')) Object.assign(d, MATS[k.slice(0, -2)], over[k.slice(0, -2)]); if (k === 'face' && paint) d.paint = paint(m.face, this.J); const q = mat(d as any); if(finish>=6){
        if(k==='tie')q.defines.SCHOOL_TIE=1;
        if(k==='shirt'&&!this.J.knot)q.defines.MATCH_KIT=1;
        if(k==='cream')q.defines.PADS=1;
      }
      this.mats[k] = q; ms.push(q); ls.push(line ? this.ink : none); });
    const sk = new THREE.Skeleton(bl), a = new THREE.SkinnedMesh(g, ms), l = new THREE.SkinnedMesh(g, ls); for (const s of [a, l]) { s.bind(sk, new THREE.Matrix4()); s.frustumCulled = false; this.root.add(s); } a.castShadow = a.receiveShadow = true;
    if (this.J.knot) for (let i = 0; i < 2; i++) { const G = new THREE.PlaneGeometry(1, 1, 40, 6); G.setAttribute('aux', new THREE.BufferAttribute(new Uint8Array(G.attributes.position.count * 4).fill(255), 4, true)); const t = new THREE.Mesh(G, mat({ ...MATS.band, ...over.band } as any)); if(finish>=6)t.material.defines.RIBBON=1;
      t.frustumCulled = false; t.castShadow = t.receiveShadow = true; this.root.add(t); this.tails.push(t); }
  }
  private set(k: string, p: THREE.Vector3, q: THREE.Quaternion) { this.W[k] = { p: p.clone(), q: q.clone() }; this.bones[k].position.copy(p); this.bones[k].quaternion.copy(q); }
  private off(a: string, b: string, q: THREE.Quaternion) { return this.J[b].clone().sub(this.J[a]).applyQuaternion(q); }
  private child(k: string, par: string, q: THREE.Quaternion) { this.set(k, this.W[par].p.clone().add(this.off(par, k, this.W[par].q)), q); }
  private aim(from: string, to: string, par: THREE.Quaternion, dir: THREE.Vector3) { return Q().setFromUnitVectors(this.off(from, to, par).normalize(), dir.clone().normalize()).multiply(par); }
  private bend(a: THREE.Vector3, b: THREE.Vector3, l1: number, l2: number, pole: THREE.Vector3) { const d = Math.min(l1 + l2 - 1e-3, Math.max(0.05, a.distanceTo(b))), x = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)), t = b.clone().sub(a).normalize(), u = pole.clone().addScaledVector(t, -pole.dot(t)).normalize(); return { mid: a.clone().addScaledVector(t, x).addScaledVector(u, h), end: a.clone().addScaledVector(t, d) }; }
  pose(P: Pose2, time = 0) {
    const m0 = this.info.joints;
    const J = this.J, E = (r?: number[]) => Q().setFromEuler(new THREE.Euler(...((r ?? [0, 0, 0]) as [number, number, number]), 'YXZ')), qh = E(P.hipsR), qc = E(P.chestR), qd = E(P.headR); this.set('hips', A3(P.hips), qh); this.child('spine', 'hips', qh.clone().slerp(qc, 0.5)); this.child('chest', 'spine', qc); this.child('neck', 'chest', qc.clone().slerp(qd, 0.45)); this.child('head', 'neck', qd); this.child('jaw', 'head', qd); this.sculpt?.align(this.W.neck.p, this.W.head.p);
    if (m0.tieEnd) {
      // Tip trails the chest, with a little outward lift so the tie stays outside the shirt.
      for (let i=1; i<=3; i++) {
        const wave = time * 5 - i * .53, air=P.flap ?? 1;
        const tilt = E([-.035*i*air,0,Math.sin(wave)*.042*i*air]);
        this.child('tie'+i, i===1 ? 'chest' : 'tie'+(i-1),qc.clone().multiply(tilt));
      }
    }
    for (const q of ['L', 'R'] as const) {
      const s = q === 'L' ? 1 : -1, g = P[('grip' + q) as 'gripL'], c0 = this.W.chest.p.clone().add(this.off('chest', 'clav' + q, qc)), sh0 = c0.clone().add(this.off('clav' + q, 'arm' + q, qc)), target = g ? A3(g) : sh0.clone().add(V(s * 0.16, -0.5, 0.06)); // the collar bone follows the arm, so shoulders look alive
      const td = target.clone().sub(sh0), up = THREE.MathUtils.clamp(td.y / 0.55, -0.25, 1), cq = Q().setFromUnitVectors(this.off('clav' + q, 'arm' + q, qc).normalize(), this.off('clav' + q, 'arm' + q, qc).normalize().add(V(0, 0.42 * Math.max(0, up + 0.05), 0)).add(td.clone().normalize().multiplyScalar(0.12)).normalize()).multiply(qc); this.set('clav' + q, c0, cq);
      const sh = c0.clone().add(this.off('clav' + q, 'arm' + q, cq)), l1 = J['arm' + q].distanceTo(J['fore' + q]), l2 = J['fore' + q].distanceTo(J['hand' + q]), pole = A3(P[('elb' + q) as 'elbL'] ?? [s * 0.7, -0.8, -0.3]), ax = P[('ax' + q) as 'axL'], rd = J['f31' + q].clone().sub(J['hand' + q]).normalize(), ra = J['axis' + q].clone(); ra.addScaledVector(rd, -ra.dot(rd)).normalize(); const rg = J['grip' + q].clone().sub(J['hand' + q]); let w = target.clone(), qa = Q(), qf = Q(), qk = Q(), el = V();
      for (let i = 0; i < 6; i++) { const r = this.bend(sh, w, l1, l2, pole); el = r.mid; w = r.end; qa = this.aim('arm' + q, 'fore' + q, cq, el.clone().sub(sh)); qf = this.aim('fore' + q, 'hand' + q, qa, w.clone().sub(el)); const f = w.clone().sub(el).normalize(); qk = this.aim('hand' + q, 'f31' + q, qf, f); if (ax) { const a = A3(ax).normalize(), fo = f.clone().addScaledVector(a, -f.dot(a)).normalize(); const A = new THREE.Matrix4().makeBasis(ra, rd, V().crossVectors(ra, rd)), B = new THREE.Matrix4().makeBasis(a, fo, V().crossVectors(a, fo)); qk = Q().setFromRotationMatrix(B.multiply(A.transpose())); } if (g) w = target.clone().sub(rg.clone().applyQuaternion(qk)); }
      this.set('arm' + q, sh, qa); const f = w.clone().sub(el).normalize(), rel = qk.clone().multiply(qf.clone().invert()), v = V(rel.x, rel.y, rel.z), pr = v.dot(f), tw = Q().set(f.x * pr, f.y * pr, f.z * pr, rel.w).normalize(); if (tw.w < 0) tw.set(-tw.x, -tw.y, -tw.z, -tw.w); const half = Q().slerp(tw, 0.5).multiply(qf), qt = Q().slerp(tw, 0.12).multiply(qf); this.child('armTw' + q, 'arm' + q, qa); this.set('fore' + q, el, qt); this.set('foreTw' + q, el.clone().add(this.off('fore' + q, 'foreTw' + q, qf)), half); this.set('hand' + q, w, qk);
      const cu = P[('curl' + q) as 'curlL'] ?? (g ? 1 : 0.35), pn = J['palm' + q]; for (let k = 1; k <= 5; k++) for (let j = 1; j <= 3; j++) { const nm = `f${k}${j}${q}`, par = j === 1 ? 'hand' + q : `f${k}${j - 1}${q}`, d = J[`f${k}${j + 1}${q}`].clone().sub(J[nm]).normalize(), axr = k === 1 ? V().crossVectors(d, J['grip' + q].clone().addScaledVector(pn, 0.034).addScaledVector(ra, 0.012).sub(J['f11' + q]).normalize()).normalize() : V().crossVectors(d, pn).normalize(), am = k === 1 ? [0.42, 0.55, 0.70][j - 1] : [1.15, 1.35, 0.75][j - 1] * (1 + (k - 3) * 0.04); this.child(nm, par, this.W[par].q.clone().multiply(Q().setFromAxisAngle(axr, am * cu))); }
      const hj = this.W.hips.p.clone().add(this.off('hips', 'leg' + q, qh)), L = this.bend(hj, A3(P[('foot' + q) as 'footL']), J['leg' + q].distanceTo(J['shin' + q]), J['shin' + q].distanceTo(J['foot' + q]), A3(P[('knee' + q) as 'kneeL'] ?? [s * 0.15, 0, 1])), ql = this.aim('leg' + q, 'shin' + q, qh, L.mid.clone().sub(hj)), qi = this.aim('shin' + q, 'foot' + q, ql, L.end.clone().sub(L.mid)), ft = E([P[('fp' + q) as 'fpL'] ?? 0, P[('fy' + q) as 'fyL'] ?? 0, 0]); this.set('leg' + q, hj, ql); this.set('shin' + q, L.mid, qi); this.set('foot' + q, L.end, ft); this.child('toe' + q, 'foot' + q, E([(P[('fp' + q) as 'fpL'] ?? 0) * 0.35, P[('fy' + q) as 'fyL'] ?? 0, 0]));
    }
    if (J.knot) { const wd = A3(P.wind ?? [-1, 0.2, -0.35]).normalize(), k0 = this.W.head.p.clone().add(this.off('head', 'knot', qd)); this.tails.forEach((t, i) => { const p = t.geometry.attributes.position as THREE.BufferAttribute, L = 0.46 - i * 0.08, f = P.flap ?? 1; for (let u = 0; u <= 40; u++) { const k = u / 40, a = k * 6.6 + time * 7 + i * 1.9, c = k0.clone().addScaledVector(wd, k * L).add(V(0, -k * k * 0.11 * (0.6 + i * 1.7) + Math.sin(a) * 0.030 * k * f, Math.cos(a * 0.8 + i) * 0.034 * k * f)), wv = V(0, 1, 0).applyAxisAngle(wd, Math.sin(a * 0.75 + i) * 1.0 * f + 0.35), n = V().crossVectors(wd, wv), ww = 0.010 + 0.021 * Math.sin(Math.min(1, k * 1.2) * 1.5); for (let r = 0; r <= 6; r++) { const e = r / 3 - 1, cut = k > 0.9 ? (k - 0.9) * 10 * (0.5 + 0.5 * e) * 0.05 : 0, q = c.clone().addScaledVector(wv, e * ww).addScaledVector(wd, cut).addScaledVector(n, Math.sin(e * 3.4 + k * 9) * 0.0045); p.setXYZ(r * 41 + u, q.x, q.y, q.z); } } p.needsUpdate = true; t.geometry.computeVertexNormals(); }); }
  }
}
/** Fine drawn details on the face: lid shadow, lips, blush, a few pen strokes, the nose plaster. */
export function paintFace(o: { plaster?: boolean; lips?: string; beard?: number } = {}) {
  return (info: any) => { const S = 1024, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d')!, eY = info.eyeL[1], P = (x: number, y: number) => [S * (0.5 + x / 0.2), S * (1 - (y - (eY - 0.125)) / 0.22)] as const, k = S / 0.2; g.lineCap = 'round';
    for (const s of ['L', 'R']) { const e = info['eye' + s], r = info['rad' + s], [x, y] = P(e[0], e[1]), sg = s === 'L' ? 1 : -1, w = r[0] * k, h = r[1] * k * 0.91; g.strokeStyle = 'rgba(96,36,34,.55)'; g.lineWidth = 3; g.beginPath(); g.moveTo(x - sg * w * 0.55, y - h * 1.30); g.quadraticCurveTo(x + sg * w * 0.15, y - h * 1.52, x + sg * w * 1.0, y - h * 1.10); g.stroke(); g.strokeStyle = 'rgba(130,56,44,.30)'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(x - sg * w * 0.35, y + h * 1.32); g.quadraticCurveTo(x + sg * w * 0.2, y + h * 1.48, x + sg * w * 0.72, y + h * 1.2); g.stroke();
      g.strokeStyle = 'rgba(120,44,34,.50)'; g.lineWidth = 1.9; for (let i = 0; i < 9; i++) { const a = x + sg * w * (0.98 + i * 0.055), b = y + h * (1.35 + i * 0.03), L = 13 + 9 * Math.sin((i / 8) * 3.1); g.beginPath(); g.moveTo(a, b); g.lineTo(a - sg * L * 0.7, b + L); g.stroke(); } }
    if (o.beard) { const mY = info.mouthY || eY - 0.07, [mx, my] = P(0, mY), rnd = (a: number, b: number) => a + Math.random() * (b - a); for (let i = 0; i < 5200; i++) { const a = rnd(-1, 1), u = rnd(0, 1), x = mx + a * 395, jaw = my + 175 - Math.abs(a) ** 2.4 * 260, top = Math.abs(a) < 0.34 ? my + 46 : my - 20 - (Math.abs(a) - 0.34) * 260, y = top + (jaw - top) * u; if (y > jaw) continue; g.strokeStyle = `rgba(28,18,26,${rnd(0.25, 0.7)})`; g.lineWidth = rnd(1.2, 2.6); g.beginPath(); g.moveTo(x, y); g.lineTo(x + a * 7 + rnd(-2, 2), y + rnd(7, 16)); g.stroke(); } for (let i = 0; i < 900; i++) { const a = rnd(-1, 1), x = mx + a * 118, y = my - 40 + a * a * 34 + rnd(-9, 9); g.strokeStyle = `rgba(28,18,26,${rnd(0.4, 0.85)})`; g.lineWidth = rnd(1.4, 2.8); g.beginPath(); g.moveTo(x, y); g.lineTo(x + a * 14, y + rnd(6, 13)); g.stroke(); } }
    if (o.plaster) { const [x, y] = P(0, eY - 0.022); g.save(); g.translate(x, y); g.rotate(-0.08); g.fillStyle = '#ffe9d2'; g.strokeStyle = 'rgba(70,26,34,.9)'; g.lineWidth = 4; g.beginPath(); g.roundRect(-64, -17, 128, 34, 13); g.fill(); g.stroke(); g.fillStyle = '#ecc9a6'; g.fillRect(-20, -14, 40, 28); g.restore(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.premultiplyAlpha = true; return t; };
}

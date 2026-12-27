import {finish} from './finish';
import * as THREE from 'three';
import { mat } from './mat';
import { inkLine } from './cel';
/** Fills in the extra vertex data the materials expect. */
export function prep(g: THREE.BufferGeometry, ao = 1) { const n = g.attributes.position.count, a = new Uint8Array(n * 4); for (let i = 0; i < n; i++) a.set([0, ao * 255, 0, 0], i * 4); g.setAttribute('aux', new THREE.BufferAttribute(a, 4, true)); return g; }
const canvasTex = (w: number, h: number, f: (x: CanvasRenderingContext2D) => void) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')!); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
export const INK = inkLine('#2a1630', 0.0009, 0.02);
export function solid(geo: THREE.BufferGeometry, m: THREE.Material, line = true) { const G = new THREE.Group(), o = new THREE.Mesh(geo, m); o.castShadow = o.receiveShadow = true; G.add(o); if (line) { const l = new THREE.Mesh(geo, INK); G.add(l); } return G; }
let batGeo: THREE.BufferGeometry | null = null, wood: THREE.Texture | null = null;
/** Willow bat: flat face, thick edges, a real spine that swells low down, splice, bound handle and a rubber grip. */
export function makeBat() {
  if (!batGeo) {
    // half profile of the section, face side first: x = -1..1, z = depth
    const ys = [0.236, 0.243, 0.255, 0.272, 0.292, 0.315, 0.35, 0.42, 0.5, 0.57, 0.63, 0.69, 0.74, 0.775, 0.8, 0.814, 0.822, 0.826], hw = [0.0165, 0.019, 0.0265, 0.037, 0.046, 0.0518, 0.054, 0.0545, 0.0546, 0.0547, 0.0547, 0.0546, 0.0543, 0.0535, 0.051, 0.046, 0.037, 0.022], sp = [0.03, 0.031, 0.033, 0.0345, 0.036, 0.0375, 0.039, 0.043, 0.049, 0.0545, 0.057, 0.055, 0.047, 0.036, 0.028, 0.024, 0.019, 0.014], ed = [0.026, 0.026, 0.025, 0.0235, 0.022, 0.0215, 0.021, 0.022, 0.0245, 0.027, 0.0285, 0.028, 0.025, 0.021, 0.018, 0.016, 0.013, 0.010];
    const n = 28, pos: number[] = [], uv: number[] = [], ix: number[] = [];
    ys.forEach((y, i) => { const W = hw[i], S = sp[i], E = ed[i], P: [number, number][] = []; const c = 0.0035; for (let k = 0; k <= 8; k++) { const u = (k / 8) * 2 - 1; P.push([u * (W - c), 0.0125 + 0.0011 * (1 - u * u)]); } P.push([W - c * 0.3, 0.0125 - c * 0.35], [W, 0.0125 - c], [W, 0.0125 - E + c], [W - c * 0.3, 0.0125 - E + c * 0.35]); for (let k = 0; k <= 10; k++) { const u = 1 - (k / 10) * 2, a = Math.abs(u); P.push([u * (W - c), 0.0125 - (E + (S - E) * Math.pow(1 - a, 1.25))]); } P.push([-W + c * 0.3, 0.0125 - E + c * 0.35], [-W, 0.0125 - E + c], [-W, 0.0125 - c], [-W + c * 0.3, 0.0125 - c * 0.35]); P.length = n; P.forEach(([x, z], j) => { pos.push(x, -y, z); uv.push(0.5 + x * 8.6, 1 - (y - 0.23) / 0.6); if (i) { const p = (i - 1) * n + j, q = (i - 1) * n + ((j + 1) % n); ix.push(p, p + n, q, q, p + n, q + n); } }); });
    const c = pos.length / 3; pos.push(0, -0.827, 0.002); uv.push(0.5, 0); for (let j = 0; j < n; j++) ix.push((ys.length - 1) * n + j, c, (ys.length - 1) * n + ((j + 1) % n)); const c2 = pos.length / 3; pos.push(0, -0.236, 0); uv.push(0.5, 1); for (let j = 0; j < n; j++) ix.push(j, (j + 1) % n, c2);
    batGeo = new THREE.BufferGeometry(); batGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); batGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); batGeo.setIndex(ix); batGeo.computeVertexNormals(); prep(batGeo);
    wood = canvasTex(512, 2048, (x) => { const R = (a: number, b: number) => a + Math.random() * (b - a); const g = x.createLinearGradient(0, 0, 512, 0); g.addColorStop(0, '#f1dcc0'); g.addColorStop(0.3, '#fff6e6'); g.addColorStop(0.62, '#fff2dc'); g.addColorStop(1, '#ecd2ae'); x.fillStyle = g; x.fillRect(0, 0, 512, 2048);
      for (let i = 0; i < 11; i++) { const a = 14 + i * 46 + R(-7, 7); x.strokeStyle = `rgba(176,116,62,${R(0.22, 0.5)})`; x.lineWidth = R(2, 4.5); x.beginPath(); x.moveTo(a, 0); x.bezierCurveTo(a + R(-10, 10), 700, a + R(-14, 14), 1300, a + R(-8, 8), 2048); x.stroke(); }
      for (let i = 0; i < 900; i++) { const a = R(0, 512), b = R(0, 2048); x.strokeStyle = `rgba(150,92,44,${R(0.04, 0.15)})`; x.lineWidth = R(0.6, 1.4); x.beginPath(); x.moveTo(a, b); x.lineTo(a + R(-3, 3), b + R(40, 240)); x.stroke(); }
      // splice and a few honest ball marks near the middle
      x.strokeStyle = 'rgba(120,70,34,.55)'; x.lineWidth = 3; x.beginPath(); x.moveTo(205, 0); x.lineTo(256, 330); x.lineTo(307, 0); x.stroke(); for (let i = 0; i < 7; i++) { const a = R(150, 360), b = R(1150, 1650), r = R(16, 30), q = x.createRadialGradient(a, b, 1, a, b, r); q.addColorStop(0, 'rgba(190,60,50,.26)'); q.addColorStop(1, 'rgba(190,60,50,0)'); x.fillStyle = q; x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); }
      if(finish>=6) {
        // Hand-painted kite and lightning design across the spine and face.
        x.save();
        const poly=(ink:string,pts:number[][])=>{
          x.beginPath(); pts.forEach(([a,b],i)=>i?x.lineTo(a,b):x.moveTo(a,b));
          x.closePath(); x.fillStyle=ink; x.fill();
        };
        poly('#20223e', [[79,126],[440,126],[420,568],[252,904],[84,568]]);
        poly('#ed4b30', [[105,168],[404,168],[393,524],[249,818],[106,524]]);
        poly('#ffce32', [[105,168],[404,168],[105,386]]);
        poly('#23223f', [[275,219],[364,219],[265,417],[366,393],[180,670],[230,482],[148,502]]);
        poly('#fff6dd', [[271,224],[341,224],[233,427],[331,405],[202,606],[254,451],[170,471]]);
        poly('#24243b',[[0,1708],[512,1870],[512,1960],[0,1798]]);
        poly('#e54c29',[[0,1830],[512,1992],[512,2055],[0,1893]]);
        x.restore();
      } });
  }
  const G = new THREE.Group(); G.add(solid(batGeo, mat({ kind: 'wood', base: '#f3cf97', shade: '#a8734a', rough: 0.42, spec: 0.35, refl: 0.14, map: wood! })));
  if(finish>=6){
    const binding=mat({kind:'leather',base:'#ffc741',shade:'#a64624',rough:.42});
    for(const y of [.066,-.189,-.208,-.22]){
      const trim=prep(new THREE.TorusGeometry(.0188,.0025,8,36));
      trim.rotateX(Math.PI/2); trim.translate(0,y,0);
      G.add(solid(trim,binding,false));
    }
  }
  const pr: THREE.Vector2[] = [new THREE.Vector2(0.0001, 0.088), new THREE.Vector2(0.012, 0.0875), new THREE.Vector2(0.0185, 0.085), new THREE.Vector2(0.0198, 0.08)]; for (let i = 0; i < 24; i++) { const y = 0.074 - i * 0.0125; pr.push(new THREE.Vector2(0.0186, y), new THREE.Vector2(0.0189, y - 0.0085), new THREE.Vector2(0.0166, y - 0.0105)); } pr.push(new THREE.Vector2(0.0172, -0.232), new THREE.Vector2(0.0176, -0.246), new THREE.Vector2(0.0001, -0.247));
  G.add(solid(prep(new THREE.LatheGeometry(pr.reverse(), 20)), mat({ kind: 'leather', base: '#17a89c', shade: '#0a4f60', rough: 0.5, spec: 0.4, refl: 0.16, bump: 0.5 }))); return G;
}
let ballTex: THREE.Texture | null = null;
/** Leather ball with raised stitches, a shine and small scuffs. Seam lies in the local xy plane. */
export function makeBall(r = 0.036, col = '#c8202d', shade = '#5c0b1c') {
  const G = new THREE.Group(); ballTex ??= canvasTex(1024, 512, (x) => { x.fillStyle = '#fff'; x.fillRect(0, 0, 1024, 512); for (let i = 0; i < 70; i++) { const a = Math.random() * 1024, b = Math.random() * 512; x.strokeStyle = `rgba(90,20,30,${0.08 + Math.random() * 0.2})`; x.lineWidth = 0.8 + Math.random() * 2; x.beginPath(); x.moveTo(a, b); x.lineTo(a + Math.random() * 40 - 20, b + Math.random() * 20 - 10); x.stroke(); } });
  const s = prep(new THREE.SphereGeometry(r, 48, 32)); const cover=mat({ kind: 'leather', base: col, shade, rough: 0.24, spec: 0.74, refl: 0.29, bump: 0.6, map: ballTex });
  cover.defines.BALL_COVER=1;
  G.add(solid(s,cover));
  const w = mat({ kind: 'cloth', base: '#fff3dc', shade: '#b59a96', rough: 0.7 }), T: THREE.BufferGeometry[] = []; const bar = prep(new THREE.CylinderGeometry(1, 1, r * 0.075, 64, 1, true)); bar.rotateX(Math.PI / 2); bar.scale(r * 1.004, r * 1.004, 1); T.push(bar);
  const N = 40, im = new THREE.InstancedMesh(prep(new THREE.CapsuleGeometry(r * 0.021, r * 0.085, 3, 6)), inst(w), N * 6), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(); let k = 0;
  for (let i = 0; i < N; i++) for (const o of [-0.17, -0.105, -0.045, 0.045, 0.105, 0.17]) { const a = (i / N) * Math.PI * 2, c = Math.cos(o); e.set(Math.PI / 2, 0, 0); q.setFromEuler(e); const z = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), a), sl = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), (o > 0 ? 1 : -1) * 0.5); m.compose(new THREE.Vector3(Math.cos(a) * r * c * 1.005, Math.sin(a) * r * c * 1.005, r * Math.sin(o)), z.multiply(sl).multiply(q), new THREE.Vector3(1, 1, 1)); im.setMatrixAt(k++, m); }
  G.add(im);
  if(finish>=6) {
    const seam=prep(new THREE.TorusGeometry(r*.998,r*.023,8,80));
    G.add(solid(seam,mat({kind:'cloth',base:'#fff1cb',shade:'#ba8663',rough:.75}),false));
  }
  return G;
}
/** Same material, drawn many times. */
export function inst(m: THREE.ShaderMaterial) { m.vertexShader = m.vertexShader.replace('vec4 worldPosition = modelMatrix*vec4(transformed,1.);', 'vec4 worldPosition = modelMatrix*instanceMatrix*vec4(transformed,1.);').replace('mat3(modelMatrix)*objectNormal', 'mat3(modelMatrix)*mat3(instanceMatrix)*objectNormal'); return m; }
const V = (a: number[]) => new THREE.Vector3(a[0], a[1], a[2]);
export function twoHands(g: number[], d: number[]) { const D = V(d).normalize(), P = V(g), a = P.clone().addScaledVector(D, -0.058), b = P.clone().addScaledVector(D, 0.058); return { gripL: a.toArray(), gripR: b.toArray(), axL: D.toArray(), axR: D.toArray() }; }
export function placeBat(bat: THREE.Object3D, g: number[], d: number[], face: number[] = [0, 0, 1]) { const D = V(d).normalize(), y = D.clone().negate(), f = V(face), z = f.addScaledVector(D, -f.dot(D)).normalize(), x = new THREE.Vector3().crossVectors(y, z); bat.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); bat.position.copy(V(g)).addScaledVector(D, -0.06); }

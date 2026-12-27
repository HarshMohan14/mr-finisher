import * as THREE from 'three';

type Item = { m: THREE.Matrix4; c: THREE.Color };
const Y = new THREE.Vector3(0, 1, 0);

/** Collects thousands of small parts so each shape is drawn in one single GPU call. */
export class Batch {
  box: Item[] = []; cyl: Item[] = []; ball: Item[] = []; lit: Item[] = [];
  private base = new THREE.Matrix4();
  /** Everything added inside fn is placed relative to m. */
  at(m: THREE.Matrix4, fn: () => void) { const keep = this.base; this.base = keep.clone().multiply(m); fn(); this.base = keep; }
  private add(list: Item[], x: number, y: number, z: number, sx: number, sy: number, sz: number, c: THREE.ColorRepresentation, r: [number, number, number] = [0, 0, 0]) {
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(sx, sy, sz));
    list.push({ m: this.base.clone().multiply(m), c: new THREE.Color(c) });
  }
  /** Box centred on x,z with its bottom at y. */
  b(x: number, y: number, z: number, w: number, h: number, d: number, c: THREE.ColorRepresentation, r?: [number, number, number]) { this.add(this.box, x, y + h / 2, z, w, h, d, c, r); }
  /** Glowing box (window, lamp). */
  l(x: number, y: number, z: number, w: number, h: number, d: number, c: THREE.ColorRepresentation, r?: [number, number, number]) { this.add(this.lit, x, y + h / 2, z, w, h, d, c, r); }
  /** Upright cylinder with its bottom at y. */
  c(x: number, y: number, z: number, r: number, h: number, c: THREE.ColorRepresentation) { this.add(this.cyl, x, y + h / 2, z, r * 2, h, r * 2, c); }
  s(x: number, y: number, z: number, r: number, c: THREE.ColorRepresentation, sy = 1) { this.add(this.ball, x, y, z, r * 2, r * 2 * sy, r * 2, c, [r * 7, x, z]); }
  /** Beam between two points. */
  beam(a: THREE.Vector3Like, b: THREE.Vector3Like, r: number, c: THREE.ColorRepresentation, square = false) {
    const A = new THREE.Vector3().copy(a), d = new THREE.Vector3().copy(b).sub(A), len = d.length();
    const m = new THREE.Matrix4().compose(A.addScaledVector(d, 0.5), new THREE.Quaternion().setFromUnitVectors(Y, d.normalize()), new THREE.Vector3(r * 2, len, r * 2));
    (square ? this.box : this.cyl).push({ m: this.base.clone().multiply(m), c: new THREE.Color(c) });
  }
}

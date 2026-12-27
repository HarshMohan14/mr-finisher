import * as THREE from 'three';

/** Every number here is in metres. 1 three.js unit = 1 metre. */
export const FIELD = { a: 68, b: 74 }; // boundary half-width (square) and half-length (straight)
export const PITCH = { length: 20.12, width: 3.05, poppingCrease: 1.22, returnCrease: 1.32 };
export const STUMPS = { height: 0.711, width: 0.2286, radius: 0.019 };
export const INNER_CIRCLE = 27.43; // the 30-yard circle

export const RAD = Math.PI / 180;
/** The open corner of the ground where the neighbourhood lanes look in. */
export const GULLY = { from: -68 * RAD, to: -20 * RAD };
/** The stands cover everything else. */
export const BOWL = { from: GULLY.to, to: GULLY.from + Math.PI * 2 };

export const LOWER = { d0: 6.2, y0: 1.7, rows: 18, tread: 0.85, rise: 0.42 };
export const UPPER = { d0: 17.6, y0: 14.2, rows: 20, tread: 0.82, rise: 0.56 };
export const ROOF = { back: 36.5, backY: 30, front: 13, frontY: 34, bays: 46 };

export const PAL = {
  ink: '#2a1b3d', white: '#fff8ec', cream: '#f6e3c0', steel: '#e9edf2',
  teal: '#12909a', tealDark: '#0b5f73', marigold: '#ffb21a', coral: '#f4553f', pink: '#f0578f',
  concrete: '#cdbfb4', concreteDark: '#9d8d8c', timber: '#c98a4b',
};

/** Point on the boundary ellipse at angle t, pushed outward by d metres. */
export function ring(t: number, d = 0) {
  const c = Math.cos(t), s = Math.sin(t);
  let nx = c / FIELD.a, nz = s / FIELD.b;
  const l = Math.hypot(nx, nz); nx /= l; nz /= l;
  return { x: FIELD.a * c + nx * d, z: FIELD.b * s + nz * d, nx, nz };
}
/** Rotation (about Y) that turns an object's +Z face towards the middle of the ground. */
export function faceIn(t: number) { const p = ring(t); return Math.atan2(-p.nx, -p.nz); }
/** Matrix placed on the ring, facing the pitch. */
export function onRing(t: number, d: number, y = 0) {
  const p = ring(t, d);
  return new THREE.Matrix4().makeRotationY(faceIn(t)).setPosition(p.x, y, p.z);
}
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export const pick = <T,>(r: () => number, a: T[]) => a[Math.floor(r() * a.length)];

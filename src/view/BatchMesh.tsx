import { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import type { Batch } from '../lib/batch';
import { inkMaterial, toon } from '../lib/materials';
import { U } from '../lib/env';

const GEO = {
  box: new THREE.BoxGeometry(1, 1, 1), cyl: new THREE.CylinderGeometry(0.5, 0.5, 1, 14), lit: new THREE.BoxGeometry(1, 1, 1),
  ball: (() => { const g = new THREE.IcosahedronGeometry(0.5, 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(p, i), k = 1 + 0.07 * Math.sin(v.x * 17 + v.y * 11) * Math.sin(v.z * 15 + 1); p.setXYZ(i, v.x * k, v.y * k, v.z * k); } return g; })(),
};
const mat = toon(), inks = { box: inkMaterial(0), cyl: inkMaterial(1), ball: inkMaterial(2) };
export const litMat = new THREE.MeshBasicMaterial();

/** Draws one Batch: at most 4 draw calls (7 with ink outlines), however many parts it holds. */
export function BatchMesh({ batch, outline = true, shadow = true, name }: { batch: Batch; outline?: boolean; shadow?: boolean; name: string }) {
  return <group name={name}>{(['box', 'cyl', 'ball', 'lit'] as const).map((k) => batch[k].length > 0 && <Inst key={k} kind={k} items={batch[k]} outline={outline && k !== 'lit'} shadow={shadow} name={`${name}_${k}`} />)}</group>;
}
function Inst({ kind, items, outline, shadow, name }: { kind: keyof typeof GEO; items: Batch['box']; outline: boolean; shadow: boolean; name: string }) {
  const a = useRef<THREE.InstancedMesh>(null!), o = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    items.forEach((it, i) => { a.current.setMatrixAt(i, it.m); a.current.setColorAt(i, it.c); });
    a.current.instanceMatrix.needsUpdate = true; if (a.current.instanceColor) a.current.instanceColor.needsUpdate = true; a.current.computeBoundingSphere();
    if (o.current) { o.current.instanceMatrix = a.current.instanceMatrix; o.current.boundingSphere = a.current.boundingSphere; }
  }, [items, outline]);
  const m = kind === 'lit' ? litMat : mat;
  return <>
    <instancedMesh ref={a} name={name} args={[GEO[kind], m, items.length]} castShadow={shadow && kind !== 'lit'} receiveShadow={kind !== 'lit'} />
    {outline && <instancedMesh ref={o} args={[GEO[kind], inks[kind as 'box'], items.length]} userData={{ noExport: true }} />}
  </>;
}
/** Windows and lamps: dim by day, bright at night. */
export function LitDriver() { useFrame(() => { litMat.color.setScalar(THREE.MathUtils.lerp(0.42, 1.25, Math.min(1, U.uNight.value * 1.25))); }); return null; }
export function useBatch(make: () => Batch, deps: unknown[] = []) { return useMemo(make, deps); }

import {finish} from '../art/finish';
import * as THREE from 'three';

export type Time = 'day' | 'evening' | 'night';
const v = (az: number, el: number) => { const a = (az * Math.PI) / 180, e = (el * Math.PI) / 180; return new THREE.Vector3(Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)); };

/** Three looks. Add your own (rain, dawn) by copying one block. */
const RAW = {
  day: { top: '#1c6fd6', mid: '#4fb0f2', low: '#d6f1f5', lit: '#ffffff', shade: '#9cc4ea', fog: '#bfe2ee', sunC: '#fff2d2', sunI: 3.0, hemiS: '#d6eaff', hemiG: '#c3b0dc', hemiI: 1.75, crowd: '#ffffff', night: 0, beam: 0, sun: v(128, 44), hill: '#6fa6b8' },
  evening: { top: '#3a57b0', mid: '#f08a86', low: '#ffd58a', lit: '#ffe2b0', shade: '#b9679f', fog: '#f7b58d', sunC: '#ffce92', sunI: 3.2, hemiS: '#d9b6ee', hemiG: '#b07c74', hemiI: 1.6, crowd: '#ffdcc4', night: 0.3, beam: 0, sun: v(152, 24), hill: '#b06a92' },
  night: { top: '#0a1140', mid: '#253a8c', low: '#6f5fae', lit: '#8492d8', shade: '#2b3478', fog: '#3f4590', sunC: '#e6efff', sunI: 2.7, hemiS: '#8ea2f0', hemiG: '#4c4a80', hemiI: 1.15, crowd: '#c9d0f6', night: 1, beam: 1, sun: v(120, 52), hill: '#222a68' },
};
if(finish>=5){
  Object.assign(RAW.day,{sun:v(-115,14),top:'#245aa8',mid:'#60aada',low:'#ffe7ba',
    lit:'#fff0d6',fog:'#f1d9c7',sunC:'#ffdc9d',sunI:2.7,hemiS:'#dfe3ff'});
  Object.assign(RAW.evening,{sun:v(-64,14),top:'#413989',mid:'#e68781',low:'#ffcf74',
    lit:'#ffdaae',fog:'#f4b09e',sunC:'#ffaf5a',sunI:2.9});
  Object.assign(RAW.night,{top:'#0a1039',mid:'#2b3c87',low:'#866b9c',
    lit:'#9ca9e4',fog:'#586aa1',sunC:'#b4dfff',sunI:1.8});
}
type Raw = (typeof RAW)['day'];
type Env = { [K in keyof Raw]: Raw[K] extends string ? THREE.Color : Raw[K] };
const parse = (r: Raw) => Object.fromEntries(Object.entries(r).map(([k, x]) => [k, typeof x === 'string' ? new THREE.Color(x) : x instanceof THREE.Vector3 ? x.clone() : x])) as unknown as Env;
export const PRESETS = { day: parse(RAW.day), evening: parse(RAW.evening), night: parse(RAW.night) };

/** Live values, blended towards the chosen preset. */
export const env: Env = parse(RAW.evening);
/** Shader uniforms shared by every custom material. */
export const U = {
  uTime: { value: 0 }, uNight: { value: 0.35 }, uCrowd: { value: env.crowd }, uFog: { value: env.fog }, uFogD: { value: 0.0016 },
  uTop: { value: env.top }, uMid: { value: env.mid }, uLow: { value: env.low }, uLit: { value: env.lit }, uShade: { value: env.shade },
  uSun: { value: env.sun }, uSunC: { value: env.sunC }, uBeam: { value: 0.35 }, uHill: { value: env.hill },
};
/** Move live values towards a preset. Returns true while still changing. */
export function blend(time: Time, k: number) {
  const to = PRESETS[time] as any, e = env as any; let moving = false;
  for (const key in to) {
    const a = e[key], b = to[key];
    if (typeof b === 'number') { if (Math.abs(a - b) > 1e-3) moving = true; e[key] = moving ? a + (b - a) * k : b; }
    else { const d = b.isColor ? Math.abs(a.r - b.r) + Math.abs(a.g - b.g) + Math.abs(a.b - b.b) : a.distanceTo(b); if (d > 2e-3) { moving = true; a.lerp(b, k); } else a.copy(b); }
  }
  env.sun.normalize(); U.uNight.value = env.night; U.uBeam.value = env.beam;
  return moving;
}

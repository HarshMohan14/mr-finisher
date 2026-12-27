/**
 * The rules of Mr. Finisher. No graphics in here, so the difficulty can be tested without a screen.
 * Axes: the bowler is at z = -10, the batter at z = +7.5. Angle 0 = straight, minus = left (leg), plus = right (off).
 */
export type ShotId = 'run' | 'slam' | 'pull' | 'scoop' | 'whirl';
export type BallType = 'good' | 'short' | 'yorker' | 'slow' | 'fast';
export type Grade = 'perfect' | 'good' | 'contact' | 'miss';
type V3 = [number, number, number];

export type Fit = 'right' | 'okay' | 'wrong';
export const SHOTS: Record<ShotId, { name: string; tip: string; best: BallType[]; win: number; extra: number; el: number }> = {
  run: { name: 'Quick Run', tip: 'Along the ground. Safe, and great for hitting things', best: ['good', 'short', 'yorker', 'slow', 'fast'], win: 1.3, extra: 0, el: 3 },
  slam: { name: 'Straight Slam', tip: 'Straight bat, for good balls', best: ['good'], win: 1, extra: 0, el: 36 },
  pull: { name: 'Pull Thunder', tip: 'Cross bat, for short balls. Turn left on a slow one and it’s a sweep', best: ['short'], win: 1, extra: 4, el: 33 },
  scoop: { name: 'Sky Scoop', tip: 'Goes behind you, for fast balls', best: ['fast'], win: 1, extra: 0, el: 48 },
  whirl: { name: 'Whirlwind', tip: 'Hold, then let go. For yorkers', best: ['yorker', 'slow'], win: 0.97, extra: 14, el: 40 },
};
/** time = speed compared to the chase. Kept close to 1 so the rhythm stays steady from ball to ball. */
export const BALLS: Record<BallType, { label: string; time: number; bounce: number; hitY: number; col: string }> = {
  good: { label: 'GOOD', time: 1, bounce: 2.4, hitY: 0.68, col: '#7fe0dc' }, short: { label: 'SHORT', time: 1, bounce: -3.2, hitY: 1.12, col: '#ff9a3d' },
  yorker: { label: 'YORKER', time: 0.98, bounce: 6.4, hitY: 0.3, col: '#ff5a5a' }, slow: { label: 'SLOW', time: 1.13, bounce: 3.4, hitY: 0.62, col: '#b59cff' }, fast: { label: 'FAST', time: 0.92, bounce: 1.2, hitY: 0.8, col: '#ffe04a' },
};
export type BowlerId = 'fast' | 'swing' | 'seam' | 'spin';
export const BOWLERS: Record<BowlerId, {name:string; style:string; hint:string; colour:string; release:V3}> = {
  fast:  {name:'Toofan', style:'Fast', hint:'Get ready early', colour:'#ff8464', release:[-.69,2.075,-9.6]},
  swing: {name:'Hawa', style:'Swing', hint:'Watch the curve in the air', colour:'#55e4ec', release:[-.74,2.02,-9.6]},
  seam:  {name:'Cutter', style:'Seam', hint:'Watch the bounce for a cut', colour:'#7dea8b', release:[-.73,1.96,-9.6]},
  spin:  {name:'Jalebi', style:'Spin', hint:'Wait for the turn', colour:'#d5a3ff', release:[-.84,1.84,-9.6]},
};
const order: BowlerId[] = ['fast','swing','seam','spin'];
const netIntro: BallType[] = ['short','good','yorker','slow'];

export const FACE_MAX = 110;
/** Where the ball goes for a facing. Sky Scoop turns the same movement round to the area behind you. */
export function shotAz(shot: ShotId, face: number) { if (shot !== 'scoop') return face; const k = face / FACE_MAX; return Math.abs(k) < 0.02 ? 180 : Math.sign(k) * (180 - Math.abs(k) * 58); }
/** Card + direction + ball = a real cricket shot. This table is the heart of v2. */
/** The shot that suits each ball, used to explain a soft hit. */
const SUITS: Record<BallType, string> = { good: 'Straight Slam', short: 'Pull Thunder', fast: 'Sky Scoop', yorker: 'Whirlwind', slow: 'Whirlwind, or Pull Thunder swept to leg' };
export function realShot(shot: ShotId, face: number, type: BallType): { name: string; fit: Fit; pose: string; why: string } {
  const z = face, R = (name: string, fit: Fit, pose: string, why = '') => ({ name, fit, pose, why: why || (fit === 'okay' ? soft(shot, z, type) : '') });
  if (shot === 'run') return z < -70 ? R('Leg glance', 'right', 'run') : z < -25 ? R('Flick', 'right', 'run') : z < 25 ? R('Push', 'right', 'run') : z < 65 ? R('Cover push', 'right', 'run') : R('Dab', 'right', 'cut');
  if (shot === 'slam') {
    const name = z < -58 ? 'Leg-side whip' : z < -32 ? 'Lofted flick' : z < -11 ? 'On drive' : z < 11 ? 'Straight drive' : z < 32 ? 'Off drive' : z < 68 ? 'Cover drive' : 'Square drive';
    if (type === 'short') return R(name, 'wrong', 'slam', 'A straight bat can’t reach a SHORT ball. Play Pull Thunder.');
    return R(name, type === 'good' && z > -62 && z < 72 ? 'right' : 'okay', 'slam');
  }
  if (shot === 'pull') {
    if (type === 'yorker') return R(z > 40 ? 'Cut' : 'Pull', 'wrong', 'pull', 'Cross bat to a YORKER at your toes. Play Whirlwind.');
    if (type === 'short') return z < -88 ? R('Hook', 'right', 'pull') : z < -22 ? R('Pull shot', 'right', 'pull') : z < 42 ? R('Flat slap', 'okay', 'pull') : R('Square cut', 'right', 'cut');
    if (z < -88) return R('Paddle sweep', type === 'slow' ? 'right' : 'okay', 'sweep'); if (z < -28) return R(type === 'slow' ? 'Sweep' : 'Slog sweep', type === 'slow' ? 'right' : 'okay', 'sweep');
    return z < 42 ? R('Slog', 'okay', 'pull') : R('Cut', 'okay', 'cut');
  }
  if (shot === 'scoop') {
    if (type === 'short') return z > 22 ? R('Upper cut', 'right', 'scoop') : R('Scoop', 'wrong', 'scoop', 'You can’t get under a SHORT ball. Turn right for an upper cut, or pull it.');
    return R(z < -22 ? 'Leg scoop' : z > 22 ? 'Reverse scoop' : 'Ramp', type === 'fast' || type === 'yorker' ? 'right' : 'okay', 'scoop');
  }
  if (type === 'short') return R('Whirlwind', 'wrong', 'whirl', 'Whirlwind swings under a SHORT ball. Play Pull Thunder.');
  return R(z < -30 ? 'Whirlwind to leg' : z > 30 ? 'Inside-out whirl' : 'Whirlwind', (type === 'yorker' || type === 'slow') && z > -78 && z < 50 ? 'right' : 'okay', 'whirl');
}

/** Why an okay shot came off the bat with less power. */
function soft(shot: ShotId, z: number, type: BallType) {
  const L = BALLS[type].label;
  if (shot === 'slam' && type === 'good') return 'Too far round for a straight bat. Drive it between mid-wicket and cover.';
  if (shot === 'whirl' && (type === 'yorker' || type === 'slow')) return 'Whirlwind loses power swung that far round. Keep it between leg and cover.';
  if (shot === 'pull' && type === 'short') return z > 0 ? 'A flat slap. Pull it to leg, or cut it square.' : 'A flat slap. Pull it further round to leg.';
  if (shot === 'pull' && type === 'slow') return 'Sweep it round to leg for full power.';
  return `${SHOTS[shot].name} isn’t the shot for a ${L} ball, so it came off soft. Play ${SUITS[type]}.`;
}

/* ---------- things to hit ---------- */
export type Kind = 'drone' | 'kite' | 'office' | 'hen' | 'dog' | 'cart' | 'dabba' | 'pigeons';
export type Drone = { runs: number; az: number; dist: number; h: number; sweep: number; speed: number; kind?: Kind; w?: number; hh?: number };
/** Things on the ground. The ball only ever touches the prop: basket, sign, umbrella. */
export const GROUND: Record<Exclude<Kind, 'drone' | 'kite' | 'office'>, { runs: number; r: number; speed: number; sweep: number; rad: number; tall: number; shout: string; line: string }> = {
  hen: { runs: 6, r: 17, speed: 0.75, sweep: 30, rad: 1.0, tall: 1.5, shout: 'MURGI EXPRESS', line: 'Golden egg! Your next runs count double' },
  dog: { runs: 6, r: 27, speed: 0.6, sweep: 40, rad: 1.35, tall: 3, shout: 'SHERU SIX', line: 'You hit the sign, so it’s a six. Sheru keeps the ball' },
  cart: { runs: 4, r: 31, speed: 0.2, sweep: 34, rad: 1.9, tall: 3.4, shout: 'KULFI!', line: 'Free kulfi. Bigger sweet spot next ball' },
  dabba: { runs: 5, r: 23, speed: 0, sweep: 26, rad: 1.0, tall: 2.6, shout: 'TIFFIN CRASH', line: 'That was everybody’s lunch' },
  pigeons: { runs: 4, r: 26, speed: 0, sweep: 30, rad: 2.2, tall: 1.6, shout: 'PHURRR!', line: 'The pigeons weren’t even watching' },
};
export type Mover = { kind: keyof typeof GROUND; t0: number; az: number; ph: number };
export function moverPos(m: Mover, t: number): { x: number; z: number; az: number; vx: number; vz: number } {
  const G = GROUND[m.kind], at = (u: number) => { const k = u - m.t0, w = m.kind === 'hen' ? k * G.speed + 0.55 * Math.sin(k * 1.9) : k * G.speed, a = G.speed ? G.sweep * Math.sin(w + m.ph) : m.az, r = G.r + (m.kind === 'hen' ? 2.6 * Math.sin(k * 1.3 + 1) : m.kind === 'dog' ? 2.2 * Math.sin(k * 0.8) : 0); return [Math.sin((a * Math.PI) / 180) * r, HIT_Z - Math.cos((a * Math.PI) / 180) * r, a]; };
  const a = at(t), b = at(t + 0.05); return { x: a[0], z: a[1], az: a[2], vx: (b[0] - a[0]) / 0.05, vz: (b[1] - a[1]) / 0.05 };
}
export type Chase = { title: string; story: string; need: number; balls: number; travel: number; read: number; win: [number, number, number]; mix: Partial<Record<BallType, number>>; drones: Drone[]; pool: Mover['kind'][]; outs: boolean; lives: number; help: boolean; assist: number; time: 'day' | 'evening' | 'night'; unlock?: ShotId };
/** Banner drones fly in side lanes: az is the lane centre and sweep keeps them clear of the straight lane. */
const d = (runs: number, az: number, dist: number, h: number, sweep: number, speed: number, w?: number, hh?: number): Drone => ({ runs, az, dist, h, sweep, speed, w, hh });
/** Rendered and hit sizes. The learning banner is the biggest, the +30 the smallest. */
const LEARN = [5.4, 3.4] as const, B20 = [4.6, 2.9] as const, B30 = [3.8, 2.4] as const;
const kite: Drone = { runs: 10, az: -27, dist: 50, h: 21, sweep: 9, speed: 0.7, kind: 'kite', w: 3.4, hh: 4.4 }, office: Drone = { runs: 12, az: 14.6, dist: 65.2, h: 13.9, sweep: 0, speed: 0, kind: 'office', w: 4.4, hh: 3.2 };
export const CHASES: Chase[] = [
  { title: 'Lunch break bet', story: 'The big kids say you can’t finish. The bell rings in six balls.', need: 18, balls: 6, travel: 960, read: 1500, win: [88, 158, 225], mix: { good: 1 }, drones: [], pool: ['hen'], outs: false, lives: 9, help: true, assist: 7, time: 'day' },
  { title: 'The first banner', story: 'The science club has flown a drone over your ground. Point at it and hit it for 20.', need: 32, balls: 8, travel: 950, read: 1450, win: [87, 157, 225], mix: { good: 1 }, drones: [d(20, 17, 38, 9, 5, 0.6, ...LEARN)], pool: ['hen', 'pigeons', 'dabba'], outs: false, lives: 9, help: true, assist: 7, time: 'day', unlock: 'pull' },
  { title: 'Class 8 against Class 10', story: 'Short balls now. Read the mark on the pitch, then pick your shot. You get one dropped catch.', need: 30, balls: 9, travel: 940, read: 1400, win: [86, 156, 224], mix: { good: 2, short: 1.6 }, drones: [kite], pool: ['hen', 'dog', 'dabba'], outs: true, lives: 1, help: true, assist: 7, time: 'day' },
  { title: 'Sports teacher’s test', story: 'Sir has brought in a fast bowler. Pass this and you make the school team.', need: 44, balls: 12, travel: 925, read: 1300, win: [84, 154, 222], mix: { good: 2, short: 1, fast: 1.3 }, drones: [d(20, -22, 40, 9, 6, 0.8, ...B20), office], pool: ['dog', 'pigeons', 'hen', 'cart'], outs: true, lives: 1, help: true, assist: 6.5, time: 'day', unlock: 'scoop' },
  { title: 'Rival school semi-final', story: 'Your captain is out. Everyone looks at you. 50 needed.', need: 50, balls: 12, travel: 910, read: 1200, win: [82, 151, 220], mix: { good: 2, short: 1, fast: 1, slow: 0.8 }, drones: [d(20, 24, 41, 11, 6, 0.95, ...B20), kite], pool: ['dog', 'dabba', 'cart', 'hen'], outs: true, lives: 1, help: true, assist: 6, time: 'evening' },
  { title: 'The impossible over', story: 'Nobody at this school has ever done it. You’ve been practising one crazy shot.', need: 62, balls: 12, travel: 895, read: 1100, win: [80, 148, 218], mix: { good: 1.5, short: 1, yorker: 1.6, slow: 1 }, drones: [d(20, -24, 40, 8.8, 6, 0.95, ...B20), d(30, 30, 43, 12.5, 5, 1.25, ...B30)], pool: ['dog', 'hen', 'pigeons', 'cart'], outs: true, lives: 0, help: false, assist: 6, time: 'evening', unlock: 'whirl' },
  { title: 'School Cup final', story: '70 off 12. The whole school is watching. Finish it.', need: 70, balls: 12, travel: 880, read: 1000, win: [78, 144, 215], mix: { good: 1.4, short: 1, yorker: 1.2, slow: 0.8, fast: 1 }, drones: [d(20, 26, 41, 10.5, 6, 1.1, ...B20), d(30, -30, 43, 9.2, 5, 1.4, ...B30), office], pool: ['dog', 'hen', 'cart', 'dabba'], outs: true, lives: 0, help: false, assist: 5.5, time: 'night' },
];
export const NETS: Chase = { title: 'Free nets', story: 'No target. Every shot unlocked. Try things.', need: 0, balls: Infinity, travel: 930, read: 1400, win: [86, 155, 222], mix: { good: 2, short: 1.2, fast: 0.8, slow: 0.8, yorker: 0.8 }, drones: [d(20, -24, 40, 8.8, 6, 0.9, ...B20), d(30, 30, 43, 12.5, 5, 1.2, ...B30), kite, office], pool: ['hen', 'dog', 'cart', 'dabba', 'pigeons'], outs: false, lives: 9, help: true, assist: 6.5, time: 'evening' };

export const FIELD_R = 46, HIT_Z = 7.4, STUMP_Z = 10.06, REL: V3 = BOWLERS.fast.release, LEAD = 60;
export const SCHOOL = { z: -57, w: 34, h: 13.5 };
const G = 10.5, DRAG = 0.0052, DT = 1 / 120, RAD = Math.PI / 180;

/** Distance from the bat to the boundary in a direction. */
export function toRope(az: number) { const dx = Math.sin(az * RAD), dz = -Math.cos(az * RAD), b = HIT_Z * dz; return -b + Math.sqrt(b * b - (HIT_Z * HIT_Z - FIELD_R * FIELD_R)); }
export function dronePos(o: Drone, t: number, i: number): V3 {
  const a = (o.az + o.sweep * Math.sin(t * o.speed + i * 2.1)) * RAD; return [Math.sin(a) * o.dist, o.h + (o.kind === 'office' ? 0 : (o.kind === 'kite' ? 2 : 0.9) * Math.sin(t * 1.3 + i)), HIT_Z - Math.cos(a) * o.dist];
}
/** Base cloth size of the banner mesh. Each drone can set its own w and hh. */
export const BANNER = { w: 4.6, h: 2.9 };
export const bannerSize = (o: Drone): [number, number] => [o.w ?? BANNER.w, o.hh ?? BANNER.h];
/** Middle of the part you have to hit, below the drone's body. */
export const midY = (o: Drone, y: number) => (o.kind && o.kind !== 'drone' ? y : y - bannerSize(o)[1] / 2 - 0.8);
export const officeOpen = (t: number) => Math.sin(t * 0.9) > -0.35;
export type Fielder = { az: number; r: number };
export const FIELDERS: Fielder[] = [{ az: -24, r: 38 }, { az: 26, r: 38 }, { az: -72, r: 35 }, { az: 74, r: 33 }, { az: -42, r: 19 }, { az: 44, r: 20 }, { az: 158, r: 24 }];
export const homeOf = (f: Fielder): [number, number] => [Math.sin(f.az * RAD) * f.r, HIT_Z - Math.cos(f.az * RAD) * f.r];

export type Catch = 'catch' | 'dive' | 'jump' | 'gather';
/** fx/fy/fz: where the ball meets the hands. sx/sz: where the fielder's feet end up. */
export type Flight = { path: Float32Array; n: number; runs: number; kind: 'six' | 'four' | 'run' | 'caught' | 'drone' | 'target' | 'dot'; dropped?: boolean; at: number; end: number; carry: number; az: number; drone: number; fielder: number; fx: number; fz: number; fy: number; sx: number; sz: number; pose: Catch; window: number; near: number };
/** School fielders: reaction, sprint speed, reach of the hands, of a dive and of a jump (metres, seconds). */
export const FIELD = { react: 0.32, sprint: 6.8, hand: 0.5, dive: 1.7, low: 0.15, chest: 1.35, high: 1.85, jump: 2.35 };
/** Can fielder f have hands on a ball at (x, y, z) after t seconds? Cheapest catch first: standing, jumping, diving. */
export function reach(f: Fielder, x: number, y: number, z: number, t: number): { cost: number; sx: number; sz: number; pose: Catch } | null {
  if (y < FIELD.low || y > FIELD.jump || Math.hypot(x, z) > FIELD_R - 0.25) return null;
  const [hx, hz] = homeOf(f), dx = x - hx, dz = z - hz, d = Math.hypot(dx, dz), run = Math.max(0, FIELD.sprint * (t - FIELD.react));
  const pose: Catch = y > FIELD.high ? 'jump' : run + FIELD.hand >= d ? 'catch' : y < FIELD.chest ? 'dive' : 'catch';
  const arm = pose === 'dive' ? FIELD.dive : pose === 'jump' ? FIELD.hand * 0.8 : FIELD.hand; if (run + arm < d) return null;
  const ux = d > 1e-3 ? dx / d : 0, uz = d > 1e-3 ? dz / d : 1, go = pose === 'dive' ? Math.min(run, d) : Math.max(0, d - FIELD.hand * 0.9);
  return { cost: pose === 'catch' ? 0 : pose === 'jump' ? 1 : 2, sx: hx + ux * go, sz: hz + uz * go, pose };
}

function step(p: V3, v: V3) { const s = Math.hypot(...v), k = DRAG * s * DT; v[0] -= v[0] * k; v[1] -= v[1] * k + G * DT; v[2] -= v[2] * k; p[0] += v[0] * DT; p[1] += v[1] * DT; p[2] += v[2] * DT; }
const launch = (az: number, el: number, s: number): V3 => [Math.sin(az * RAD) * Math.cos(el * RAD) * s, Math.sin(el * RAD) * s, -Math.cos(az * RAD) * Math.cos(el * RAD) * s];
/** Finds the hit speed that carries the ball a given distance. */
function speedFor(p0: V3, el: number, test: (p: V3, dist: number) => boolean) { let lo = 6, hi = 75; for (let i = 0; i < 16; i++) { const m = (lo + hi) / 2, p: V3 = [...p0], v = launch(0, el, m); let ok = false; for (let k = 0; k < 1400; k++) { step(p, v); const dist = p0[2] - p[2]; if (test(p, dist)) { ok = true; break; } if (p[1] < 0) break; } if (ok) hi = m; else lo = m; } return hi; }

export function fly(p0: V3, az: number, el: number, speed: number, c: Chase, gt: number, catches: boolean, mover: Mover | null = null, clear = false, drop = false): Flight {
  const p: V3 = [...p0], v = launch(az, el, speed), out: number[] = []; let carry = 0, bounced = false, over = -1, end = 0, stop = -1;
  const F: Flight = { path: new Float32Array(0), n: 0, runs: 0, kind: 'run', at: 0, end: 0, carry: 0, az, drone: -1, fielder: -1, fx: 0, fz: 0, fy: 0, sx: 0, sz: 0, pose: 'gather', window: -1, near: 99 };
  let done = false;
  for (let k = 0; k < 1500 && !done; k++) {
    const t = k * DT; out.push(...p); const py: V3 = [...p]; step(p, v); const cut = () => { if (stop < 0) stop = k + 1; };
    if (p[1] < 0.036) { if (!bounced) { bounced = true; carry = Math.hypot(p[0] - p0[0], p[2] - p0[2]); cut(); } p[1] = 0.036; if (over >= 0) { end = end || t + 0.45; } if (v[1] < -1.6) { v[1] *= -0.46; v[0] *= 0.76; v[2] *= 0.76; } else { v[1] = 0; const s = Math.hypot(v[0], v[2]), n = Math.max(0, s - 4.2 * DT); if (s > 0) { v[0] *= n / s; v[2] *= n / s; } } }
    // drone banners: a real rectangle that keeps moving while the ball flies
    if (F.drone < 0) for (let i = 0; i < c.drones.length; i++) {
      const o = c.drones[i], [bw, bh] = bannerSize(o), q = dronePos(o, gt + t, i), dist = Math.hypot(q[0], q[2] - HIT_Z), ux = q[0] / dist, uz = (q[2] - HIT_Z) / dist, a = py[0] * ux + (py[2] - HIT_Z) * uz, b = p[0] * ux + (p[2] - HIT_Z) * uz;
      if (a < dist && b >= dist) { const f = (dist - a) / (b - a), X = py[0] + (p[0] - py[0]) * f, Y = py[1] + (p[1] - py[1]) * f, Z = py[2] + (p[2] - py[2]) * f; // exactly where it crosses the cloth
        const side = X * -uz + (Z - HIT_Z) * ux - (q[0] * -uz + (q[2] - HIT_Z) * ux), cy = midY(o, q[1]), mx = Math.max(0, Math.abs(side) - bw / 2), my = Math.max(0, Math.abs(Y - cy) - bh / 2); if (o.kind !== 'office' || officeOpen(gt + t)) F.near = Math.min(F.near, Math.hypot(mx, my)); if (mx === 0 && my === 0 && (o.kind !== 'office' || officeOpen(gt + t))) { cut(); F.drone = i; F.kind = 'drone'; F.runs = c.drones[i].runs; F.at = t; F.end = t + 1.1; v[0] *= -0.12; v[2] *= -0.12; v[1] = 1.5; end = F.end; } }
    }
    if (mover && F.drone < 0 && F.kind !== 'target' && over < 0) { const G = GROUND[mover.kind], q = moverPos(mover, gt + t); if (p[1] < G.tall && Math.hypot(p[0] - q.x, p[2] - q.z) < G.rad) { cut(); F.kind = 'target'; F.runs = G.runs; F.at = t; F.end = end = t + 1.5; F.fx = q.x; F.fz = q.z; if (!bounced) carry = Math.hypot(p[0] - p0[0], p[2] - p0[2]); v[0] *= -0.1; v[2] *= -0.1; v[1] = 3; } }
    const R = Math.hypot(p[0], p[2]);
    if (F.drone < 0 && F.kind !== 'target' && over < 0) {
      if (R > FIELD_R) { cut(); over = t; F.at = t; F.kind = bounced ? 'four' : 'six'; F.runs = bounced ? 4 : 6; if (bounced) end = t + 0.7; }
      else if (!clear && bounced && t > 0.34 && p[1] < 2.1) for (let i = 0; i < FIELDERS.length; i++) { // ground fielding, only after the bounce
        const [hx, hz] = homeOf(FIELDERS[i]), gap = Math.hypot(p[0] - hx, p[2] - hz), reachG = 5.6 * (t - 0.34) + 0.7; if (gap > reachG) continue;
        const ux = gap > 1e-3 ? (p[0] - hx) / gap : 0, uz = gap > 1e-3 ? (p[2] - hz) / gap : 1, go = Math.max(0, gap - 0.45);
        F.fielder = i; F.fx = p[0]; F.fz = p[2]; F.fy = p[1]; F.sx = hx + ux * go; F.sz = hz + uz * go; F.pose = 'gather'; F.at = t; end = t; done = true;
        F.kind = 'run'; F.runs = t < 0.55 ? 0 : t < 2.5 ? 1 : t < 4.2 ? 2 : 3; if (!F.runs) F.kind = 'dot'; break;
      }
    }
    if (F.window < 0 && p[2] < SCHOOL.z && py[2] >= SCHOOL.z && Math.abs(p[0]) < SCHOOL.w && p[1] < SCHOOL.h) { cut(); F.window = t; p[2] = SCHOOL.z + 0.05; carry = carry || Math.hypot(p[0] - p0[0], p[2] - p0[2]) + p[1] * 1.15; bounced = true; v[2] *= -0.14; v[0] *= 0.2; v[1] *= 0.2; end = t + 0.75; }
    if (end && t >= end) done = true;
    if (!end && Math.hypot(v[0], v[2]) < 0.4 && p[1] < 0.05) { F.at = t; F.runs = Math.min(3, Math.max(1, Math.floor(t / 1.6))); done = true; }
  }
  // Air catches: the best reachable interceptor, before the first bounce, the rope or anything else the ball meets.
  if (catches && !clear) {
    const last = stop < 0 ? out.length / 3 : stop; let pick: { k: number; i: number; cost: number; sx: number; sz: number; pose: Catch } | null = null;
    for (let i = 0; i < FIELDERS.length; i++) for (let k = 1; k < last; k++) {
      const r = reach(FIELDERS[i], out[k * 3], out[k * 3 + 1], out[k * 3 + 2], k * DT); if (!r) continue;
      if (!pick || r.cost < pick.cost || (r.cost === pick.cost && k < pick.k)) pick = { k, i, ...r }; if (r.cost === 0) break;
    }
    if (pick) {
      const k = pick.k, P: V3 = [out[k * 3], out[k * 3 + 1], out[k * 3 + 2]], path = out.slice(0, (k + 1) * 3);
      Object.assign(F, { fielder: pick.i, fx: P[0], fy: P[1], fz: P[2], sx: pick.sx, sz: pick.sz, pose: pick.pose, at: k * DT, drone: -1, window: -1, carry: Math.hypot(P[0] - p0[0], P[2] - p0[2]), near: 99 });
      if (drop) { // it pops out of the hands and drops at the fielder's feet
        const q: V3 = [...P], w: V3 = [(P[0] - out[k * 3 - 3]) / DT * 0.12, 2.2, (P[2] - out[k * 3 - 1]) / DT * 0.12];
        for (let n = 0; n < 140; n++) { step(q, w); if (q[1] < 0.04) { q[1] = 0.04; w[1] *= -0.35; w[0] *= 0.6; w[2] *= 0.6; } path.push(...q); }
        F.kind = 'run'; F.runs = 1; F.dropped = true;
      } else { F.kind = 'caught'; F.runs = 0; }
      out.length = 0; out.push(...path);
    }
  }
  F.path = new Float32Array(out); F.n = out.length / 3; F.end = (F.n - 1) * DT; F.carry = F.carry || carry; return F;
}

/**
 * Where the chasing fielder is at flight time ft: feet, facing, body lift and hands (relative to the feet, along the facing).
 * Shared by the renderer and the tests: never faster than FIELD.sprint, hands on the ball at F.at.
 */
export function fielderAt(F: Flight, ft: number) {
  const [hx, hz] = homeOf(FIELDERS[F.fielder]), dx = F.sx - hx, dz = F.sz - hz, d = Math.hypot(dx, dz), run = Math.max(0, Math.min(d, FIELD.sprint * (ft - FIELD.react)));
  let x = hx + (d > 1e-3 ? (dx / d) * run : 0), z = hz + (d > 1e-3 ? (dz / d) * run : 0);
  const u = Math.max(0, Math.min(1, (ft - (F.at - 0.28)) / 0.28)), k = u * u * (3 - 2 * u), moving = run < d - 0.02 && ft < F.at;
  const bx = F.fx - F.sx, bz = F.fz - F.sz, bd = Math.hypot(bx, bz), yaw = moving && k < 0.01 && d > 0.05 ? Math.atan2(dx, dz) : bd > 0.05 ? Math.atan2(bx, bz) : d > 0.05 ? Math.atan2(dx, dz) : Math.atan2(-x, HIT_Z - z);
  const air = F.pose === 'catch' || F.pose === 'dive' || F.pose === 'jump';
  const lunge = F.pose === 'dive' ? Math.max(0, bd - FIELD.hand * 0.9) * k : 0; x += Math.sin(yaw) * lunge; z += Math.cos(yaw) * lunge;
  const lift = F.pose === 'jump' ? Math.max(0, F.fy - FIELD.high + 0.05) * Math.sin(Math.min(1, ft >= F.at ? 1 : k) * Math.PI / 2) * (ft > F.at + 0.3 ? Math.max(0, 1 - (ft - F.at - 0.3) * 3) : 1) : 0;
  const reachY = air ? F.fy - lift : Math.max(0.15, F.fy), handY = 1.18 + (reachY - 1.18) * k, handF = 0.3 + (bd - lunge - 0.3) * k;
  return { x, z, yaw, lift, handY, handF, k, moving };
}

/** A top edge: straight up, and a fielder waits under it. */
export function skied(p0: V3, az: number, dropped: boolean): Flight {
  const p: V3 = [...p0], sp = speedFor(p0, 66, (_p, dist) => dist >= 13), v = launch(az, 66, sp), out: number[] = []; let k = 0; for (; k < 900; k++) { out.push(...p); step(p, v); if (v[1] < 0 && p[1] < 1.75) break; }
  const at = k * DT; let best = 0, bd = 99; FIELDERS.forEach((f, i) => { const [x, z] = homeOf(f), q = Math.hypot(x - p[0], z - p[2]); if (q < bd) { bd = q; best = i; } }); if (dropped) for (let n = 0; n < 70; n++) { if (n === 0) { v[0] *= 0.2; v[2] *= 0.2; v[1] = 1.6; } step(p, v); if (p[1] < 0.04) { p[1] = 0.04; v[1] *= -0.4; } out.push(...p); }
  const n = out.length / 3, fx = out[(k - 1) * 3], fy = out[(k - 1) * 3 + 1], fz = out[(k - 1) * 3 + 2], [hx, hz] = homeOf(FIELDERS[best]), gd = Math.hypot(fx - hx, fz - hz) || 1, go = Math.max(0, gd - FIELD.hand * 0.9);
  return { path: new Float32Array(out), n, runs: dropped ? 1 : 0, kind: dropped ? 'run' : 'caught', dropped, at, end: (n - 1) * DT, carry: 13, az, drone: -1, fielder: best, fx, fy, fz, sx: hx + ((fx - hx) / gd) * go, sz: hz + ((fz - hz) / gd) * go, pose: 'catch', window: -1, near: 99 };
}
export type Phase = 'menu' | 'ready' | 'bowl' | 'stop' | 'flight' | 'after' | 'won' | 'lost';
export type Ev = { type: string; [k: string]: any };
export type Save = { chase: number; stars: number[]; shots: ShotId[]; best: number; sixes: number; windows: number; losses: number[]; games: number; calib: number };
export const freshSave = (): Save => ({ chase: 0, stars: [], shots: ['run', 'slam'], best: 0, sixes: 0, windows: 0, losses: [], games: 0, calib: 0 });

export class Game {
  phase: Phase = 'menu'; c: Chase = CHASES[0]; index = 0; free = false; shot: ShotId = 'slam';
  need = 0; ballsLeft = 0; log: string[] = []; score = 0; streak = 0; zone = false; droneHits = 0; sixesNow = 0; gone: number[] = [];
  bowler: BowlerId = 'fast';
  get opponent() { return BOWLERS[this.bowler]; }
  /** Where this ball pitches. Varies a little around its type's length; the pitch mark shows it. */
  bounce = BALLS.good.bounce;
  /** Which way swing, seam or spin moves this ball: 1 = the original way, -1 = the other way. */
  dev = 1;
  get bounceU() { return (this.bounce - REL[2]) / (HIT_Z - REL[2]); }
  get bowlingHint() {
    if (this.type === 'short') return 'Chest high • play the pull';
    const D = this.dev > 0;
    return this.bowler === 'swing' ? (D ? 'Curving out to the off side' : 'Curving in to your legs') : this.bowler === 'seam' ? (D ? 'Cuts back in off the pitch' : 'Cuts away off the pitch') : this.bowler === 'spin' ? (D ? 'Wait for it to turn away' : 'Wait for it to turn in') : this.opponent.hint;
  }
  type: BallType = 'good'; line = 0; tPhase = 0; tRel = 0; travel = 960; now = 0; gt = 0; face = 0; mover: Mover | null = null; lives = 0; double = false; private since = 0; private lastKind = ''; played: ReturnType<typeof realShot> | null = null; auto = false;
  flight: Flight | null = null; ft = 0; grade: Grade = 'miss'; err: number | null = null; contact: V3 = [0, 0.7, HIT_Z]; swing = -1; holding = false; matched = false; bowledOut = false; scale = 1; stopMs = 0; slowMs = 0; slow = 1; private last = 0; private declared = false; private winner = false; private pend: { e: number } | null = null;
  /** What the bowlers have seen you commit to, and what they bowled. Only earlier balls, never the live swing. */
  private hist: { shot: ShotId; face: number; err: number }[] = []; private types: BallType[] = []; private bowlers: BowlerId[] = [];
  ls = new Set<(e: Ev) => void>();
  constructor(public save: Save = freshSave(), public rnd: () => number = Math.random) {}
  on(f: (e: Ev) => void) { this.ls.add(f); return () => { this.ls.delete(f); }; }
  private emit(type: string, x: object = {}) { for (const f of this.ls) f({ type, ...x }); }

  start(index: number) {
    this.free = index < 0; this.index = index; this.c = this.free ? NETS : CHASES[index]; this.need = this.c.need; this.ballsLeft = this.c.balls;
    this.log = []; this.score = 0; this.streak = 0; this.zone = false; this.droneHits = 0; this.sixesNow = 0; this.winner = false; this.gone = []; this.hist = []; this.types = []; this.bowlers = []; this.flight = null; this.lives = this.c.lives; this.double = false; this.mover = null; this.since = 0; this.face = 0;
    if (!this.shots.includes(this.shot)) this.shot = 'slam';
    this.next(700); this.emit('start');
  }
  get shots(): ShotId[] { return this.free ? ['run', 'slam', 'pull', 'scoop', 'whirl'] : this.save.shots; }
  get real() { return realShot(this.shot, this.face, this.type); }
  /** Shown from this moment: the mark on the pitch and the name of the ball. */
  get reading() { return this.phase === 'ready' && this.now >= this.tRel - this.c.read; }
  menu() { this.phase = 'menu'; this.mover = null; this.flight = null; this.swing = -1; this.scale = 1; this.emit('menu'); }
  /** Timing windows in ms for the coming ball. Help is only ever added in the player's favour. */
  windows(): [number, number, number] {
    let [p, g, k] = this.c.win; const s = this.save; if (s.games === 0) { p *= 1.35; g *= 1.25; k *= 1.1; }
    const L = this.free ? 0 : s.losses[this.index] || 0; if (L >= 3) p += Math.min(30, 10 * (L - 2));
    const fit = (this.played || this.real).fit; let m = SHOTS[this.shot].win; this.matched = fit === 'right'; if (this.shot !== 'run') m *= fit === 'right' ? 1.12 : fit === 'okay' ? 0.92 : 0.65; if (this.zone) m *= 1.25;
    return [p * m, g * Math.max(1, m), k];
  }
  get showRing() { return true; }
  get ideal() { return this.tRel + this.travel - LEAD + this.save.calib; }
  get tense() { return !this.free && this.phase !== 'menu' && (this.ballsLeft <= 2 || this.need <= 6); }
  /** How hard the bowlers read you: gentle early on, sharp in the final. */
  get tactics() { return this.free ? 0.6 : Math.min(1, 0.3 + this.index * 0.12); }
  /** Picks the next legal ball for this chase. Repeat one shot and they bowl what it is worst against. */
  private deal(): BallType {
    const all = Object.entries(this.c.mix) as [BallType, number][]; if (all.length === 1) return all[0][0];
    const H = this.hist.slice(-4), tact = this.tactics, n = new Map<ShotId, number>(); for (const h of H) n.set(h.shot, (n.get(h.shot) || 0) + 1);
    let rep: ShotId | null = null, same = 0; n.forEach((k, s) => { if (k > same) { same = k; rep = s; } });
    const r = H.length >= 3 && rep && rep !== 'run' ? ((same - 1) / 3) * tact : 0, mine = H.filter((h) => h.shot === rep), face = mine.length ? mine.reduce((a, h) => a + h.face, 0) / mine.length : 0;
    const last = H[H.length - 1], [t1, t2] = this.types.slice(-2).reverse();
    const W = all.map(([t, w]): [BallType, number] => {
      if (r > 0) { const f = realShot(rep!, face, t).fit; w *= f === 'wrong' ? 1 + 1.8 * r : f === 'okay' ? 1 + 0.7 * r : 1 - 0.6 * r; }
      if (last && last.err > 40 && (t === 'fast' || t === 'yorker')) w *= 1 + 0.5 * tact; // late on the last one: hurry him
      if (last && last.err < -40 && t === 'slow') w *= 1 + 0.6 * tact; // early: take pace off
      if (t === t1) w *= t1 === t2 ? 0.1 : 0.55; // no long clusters
      return [t, w];
    });
    let x = this.rnd() * W.reduce((a, q) => a + q[1], 0); for (const [t, w] of W) if ((x -= w) <= 0) return t; return W[W.length - 1][0];
  }
  /** Toofan bowls pace and bouncers, Cutter seam and yorkers, Jalebi spin. Anyone can bowl a good ball. */
  private pick(): BowlerId {
    const t = this.type, r = this.rnd();
    if (t === 'fast') return 'fast'; if (t === 'slow') return 'spin'; if (t === 'short') return r < 0.75 ? 'fast' : 'seam'; if (t === 'yorker') return r < 0.7 ? 'seam' : 'fast';
    const [a, b] = this.bowlers.slice(-2), opts = order.filter((o) => !(o === a && o === b)); return opts[Math.floor(r * opts.length) % opts.length];
  }
  private next(extra = 0) {
    this.phase = 'ready';
    const n = this.log.length, intro = this.free && n < netIntro.length, tact = this.tactics;
    this.type = intro ? netIntro[n] : this.deal();
    this.bowler = intro ? order[n] : this.pick(); this.types.push(this.type); this.bowlers.push(this.bowler);
    // Line: aim at what you have been playing. Hitting to the off side gets the ball at the pads, leg side gets it wide of off.
    const R = this.hist.slice(-3).filter((h) => h.shot !== 'scoop'), lean = R.length ? R.reduce((a, h) => a + h.face, 0) / R.length : 0, want = intro || Math.abs(lean) < 25 ? 0 : (lean > 0 ? -0.1 : 0.16) * tact;
    this.line = Math.max(-0.22, Math.min(0.22, want + (this.rnd() - 0.5) * 0.3));
    // Length and movement: legal variation around the type, shown honestly by the pitch mark and hint.
    const B = BALLS[this.type], J = { good: 0.45, short: 0.45, yorker: 0.22, slow: 0.4, fast: 0.4 }[this.type];
    this.bounce = intro ? B.bounce : B.bounce + (this.rnd() - 0.5) * 2 * J; this.dev = intro || this.rnd() < 0.5 ? 1 : -1;
    // Decide the speed before the run-up. Lateral movement never alters this clock.
    const late = this.hist.length ? this.hist[this.hist.length - 1].err : 0, pace = intro ? 1 : (1 + (this.rnd() - 0.5) * 0.05) * (late > 40 ? 1 - 0.02 * tact : late < -40 ? 1 + 0.02 * tact : 1);
    const speed = this.bowler==='fast' ? Math.min(.96,B.time)
      : this.bowler==='spin' ? BALLS.slow.time : B.time;
    this.travel = this.c.travel * speed * pace * (this.zone ? 1.12 : 1);
    this.tPhase = this.now; this.tRel = this.now + 350 + this.c.read + extra + (this.tense && this.ballsLeft === 1 ? 700 : 0); this.played = null; this.spawn(); if (this.auto) { const m = this.shots.find((x) => x !== 'run' && SHOTS[x].best.includes(this.type)); if (m) this.shot = m; } this.swing = -1; this.err = null; this.flight = null; this.pend = null; this.holding = false; this.bowledOut = false; this.scale = 1; this.declared = false;
    this.emit('ball', { ball: this.type, last: this.ballsLeft === 1 });
  }
  /** Brings out something funny on about two balls in three. Never twice the same in a row. */
  private spawn() {
    if (this.mover && (this.mover as any).hit) this.mover = null; const pool = this.c.pool, played = this.c.balls - this.ballsLeft; this.since++;
    if (this.mover && this.since < 3) return; const first = this.index === 0 && !this.free && played < 2; if (first || (!this.free && this.ballsLeft === 1) || (this.rnd() > 0.66 && this.since < 3)) { this.mover = null; return; }
    const opts = pool.filter((k) => k !== this.lastKind), kind = opts.length ? opts[Math.floor(this.rnd() * opts.length)] : pool[0]; this.lastKind = kind; this.since = 0; this.mover = { kind, t0: this.gt, az: (this.rnd() < 0.5 ? -1 : 1) * (9 + this.rnd() * (GROUND[kind].sweep - 9)), ph: this.rnd() < 0.5 ? 0.5 : 2.7 }; this.emit('visitor', { kind });
  }
  setShot(s: ShotId) { if (this.shots.includes(s) && this.phase !== 'stop' && this.swing < 0) { this.shot = s; this.emit('shot'); } }
  cycle(n: number) { const a = this.shots; this.setShot(a[(a.indexOf(this.shot) + n + a.length) % a.length]); }
  /** Finger, mouse button or space goes down. ts = when it really happened. */
  down(ts: number) { if (this.phase === 'after' || (this.phase === 'flight' && this.declared)) { this.skip = true; return; } if (this.shot === 'whirl') { if (this.phase === 'bowl' && this.swing < 0) this.holding = true; return; } this.hit(ts); }
  up(ts: number) { if (this.shot === 'whirl' && this.holding) { this.holding = false; this.hit(ts); } }
  private skip = false;
  private hit(ts: number) {
    if (this.phase !== 'bowl' || this.swing >= 0) return; const e = ts - this.ideal, w = this.windows();
    if (e < -(w[2] + 150)) { this.emit('waggle'); return; } // far too early: ignored, so nobody loses a ball to a nervous tap
    this.played = this.real; this.swing = ts; this.pend = { e }; this.err = e; this.hist.push({ shot: this.shot, face: this.face, err: e }); this.emit('swing');
  }
  /** After a pause the bowler delivers the ball again, so nobody comes back to a ball in mid-air. */
  redo() { if ((this.phase === 'bowl' && this.swing < 0) || this.phase === 'ready') { this.phase = 'ready'; this.holding = false; this.tRel = this.now + 1300; } }
  /** Turn the batter. The ball goes where he faces. */
  setFace(a: number) { if (this.swing < 0) this.face = Math.max(-FACE_MAX, Math.min(FACE_MAX, a)); }

  /** Ball position on its way to the bat; u = 1 at the bat. */
  ballAt(u: number): V3 {
    const B=BALLS[this.type], ub=this.bounceU, [x0,y0,z0]=this.opponent.release;
    const z=z0+(HIT_Z-z0)*u, spin=this.bowler==='spin', swing=this.bowler==='swing';
    // Before the seam or spin bites, aim along a straight line just wide of the bat.
    const kick=this.dev*(spin?-.39:this.bowler==='seam'?(this.type==='yorker'?.105:.235):0);
    const landing=x0+(this.line-x0)*ub+kick;
    if (u<ub) {
      const k=u/ub, arc=spin?3.52:swing?1.04:.56;
      const x=x0+(landing-x0)*k+(swing?this.dev*.42*6.75*k*(1-k)**2:0);
      return [x,y0*(1-k)+.036*k+arc*k*(1-k),z];
    }
    const k=(u-ub)/(1-ub), rise=B.hitY-.036, bow=this.bounce>6?.03:spin?.28:.2;
    const x=landing+(this.line-landing)*Math.min(1,k);
    return [x,Math.max(.036,.036+rise*k+bow*k*(1-k)*2),z];
  }
  private resolve() {
    const e = this.pend!.e, w = this.windows(), a = Math.abs(e), late = Math.min(w[2], 145), me = this.played!; this.pend = null;
    this.save.calib = Math.max(-40, Math.min(45, this.save.calib + (a < 130 ? e * 0.05 : 0)));
    let g: Grade = a <= w[0] ? 'perfect' : a <= w[1] && e < late ? 'good' : a <= w[2] && e < late ? 'contact' : 'miss';
    const wrong = me.fit === 'wrong'; if (wrong && this.type === 'yorker' && g !== 'perfect') { g = 'miss'; this.line = 0.02; } this.grade = g; // cross bat, ball at the toes: bowled
    if (g === 'miss') { this.streak = 0; this.zone = false; this.emit('miss'); return; }
    // The grade comes from the input timestamp. Anchor a successful hit to
    // the crease even when the next render falls just beyond the contact frame.
    const S = SHOTS[this.shot], p0 = this.ballAt(1); this.contact = p0; const big = this.shot !== 'run';
    // hit-stop: the world freezes for a blink
    this.phase = 'stop'; this.tPhase = this.now; const right = me.fit === 'right', joy = big && right; this.stopMs = !big ? 28 : !right ? 45 : g === 'perfect' ? 92 : g === 'good' ? 60 : 30; this.slowMs = !joy ? 0 : g === 'perfect' ? 620 : g === 'good' ? 330 : 0; this.slow = g === 'perfect' ? 0.28 : 0.5;
    this.launch = () => {
      const behind = this.shot === 'scoop', c = { ...this.c, drones: this.c.drones.map((o, i) => (this.gone.includes(i) ? { ...o, dist: 400 } : o)) }; let az = shotAz(this.shot, this.face) + (behind ? 0 : (e / w[2]) * 11), F: Flight | null = null; // timing only nudges the direction
      const M = this.mover && !(this.mover as any).hit ? this.mover : null, drop = this.c.outs && this.lives > 0;
      if (wrong) { // wrong shot for this ball: top edge, unless the timing saved you
        if (g === 'perfect') { F = fly(p0, az, 12, speedFor(p0, 12, (_p, dist) => dist >= 15), c, this.gt, this.c.outs, M, false, drop); if (F.dropped) this.lives--; } else { const drop = !this.c.outs || this.lives > 0; if (drop && this.c.outs) this.lives--; F = skied(p0, az * 0.5, drop); }
      } else if (!big) {
        const sp = g === 'perfect' ? 23 : g === 'good' ? 18 : 12; let lock = false; if (M) { // point near a target and the ball is led to where it will be
          const roll = fly(p0, 0, 3, sp, { ...c, drones: [] }, this.gt, false, null, true), when = (D: number) => { for (let i = 0; i < roll.n; i++) if (p0[2] - roll.path[i * 3 + 2] >= D) return i * DT; return 9; }; let T = 1; for (let n = 0; n < 5; n++) { const q = moverPos(M, this.gt + T); T = Math.min(3, when(Math.hypot(q.x - p0[0], q.z - p0[2]))); if (n === 4 && T < 3 && Math.abs(((q.az - az + 540) % 360) - 180) < this.c.assist + 2.5) { az = Math.atan2(q.x - p0[0], p0[2] - q.z) / RAD; lock = true; } } }
        F = fly(p0, az, 3, sp, c, this.gt, false, M, lock); if (F.kind !== 'target') { if (F.kind === 'four' && g !== 'perfect') { F.kind = 'run'; F.runs = 2; } if (F.runs > 2 && F.kind === 'run') F.runs = 2; if (F.kind === 'dot' || F.runs < 1) { F.kind = 'run'; F.runs = 1; } }
      } else {
        // Timing sets how cleanly it is hit; the fit sets how much that is worth. Only the right shot carries the rope and earns the bonus power.
        const prec = 1 - a / w[0]; let carry: number, el = S.el; const best = right ? S.extra + 9 + (this.zone ? 12 : 0) : 0;
        if (g === 'perfect') {
          if (right) carry = toRope(az) + 9 + prec * 26 + best; else { carry = toRope(az) * (0.74 + 0.16 * prec); el = S.el - 8; }
          // small honest help: point close to something in the air, hit it perfectly with the right shot, and the ball goes for it
          let pick = -1, gap = right ? this.c.assist * 0.55 : -1; c.drones.forEach((o, i) => { if (this.gone.includes(i)) return; const q = dronePos(o, this.gt + 1.7, i), z = Math.atan2(q[0], HIT_Z - q[2]) / RAD, dz = Math.abs(((z - az + 540) % 360) - 180); if (dz < (o.kind === 'office' ? gap * 0.6 : gap)) { gap = dz; pick = i; } });
          if (pick >= 0 && !behind) { let T = 1.6; for (let n = 0; n < 3; n++) { const o = c.drones[pick], q = dronePos(o, this.gt + T, pick), D = Math.hypot(q[0] - p0[0], q[2] - p0[2]), y = midY(o, q[1]); az = Math.atan2(q[0] - p0[0], p0[2] - q[2]) / RAD; el = o.dist > 45 ? 40 : 34; const sp = speedFor(p0, el, (p, dist) => dist >= D && p[1] >= y), pp: V3 = [...p0], v = launch(0, el, sp); let m = 0; while (p0[2] - pp[2] < D && m < 900) { step(pp, v); m++; } T = m * DT; F = fly(p0, az, el, sp, c, this.gt, this.c.outs, M, false, drop); } }
        } else if (g === 'good') { const q = (a - w[0]) / Math.max(1, w[1] - w[0]); if (right) { carry = toRope(az) + 7 - q * 30 + best * 0.4; el = S.el + 5; } else { carry = toRope(az) * (0.62 - 0.2 * q); el = S.el - 4; } }
        else { carry = 9 + 9 * this.rnd(); el = 9; }
        if (!F) F = fly(p0, az, el, speedFor(p0, el, (_p, dist) => dist >= carry), c, this.gt, this.c.outs, M, false, drop);
        if (F.dropped) this.lives--;
      }
      if (this.double && F!.runs > 0) { F!.runs *= 2; this.double = false; (F as any).doubled = true; }
      this.flight = F!; this.ft = 0; this.phase = 'flight'; this.tPhase = this.now;
      this.winner = !this.free && F!.runs >= this.need && F!.kind !== 'caught'; if (this.winner) this.slowMs = Math.max(this.slowMs, 950);
      this.emit('launch', { grade: g, kind: F!.kind, runs: F!.runs, winner: this.winner });
    };
    this.streak = g === 'perfect' && right ? this.streak + 1 : 0; const wasZone = this.zone; this.zone = big && !wasZone && this.streak >= 2; if (this.zone || wasZone) this.streak = 0;
    this.emit('contact', { grade: g, big: joy, e, at: p0, zone: this.zone, name: me.name, wrong, fit: me.fit });
  }
  private launch: () => void = () => {};
  private bank(runs: number, mark: string) { this.need = this.free ? 0 : Math.max(0, this.need - runs); this.score += runs; this.ballsLeft--; this.log.push(mark); }
  private declare() {
    if (this.declared) return; this.declared = true; const F = this.flight!, s = this.save; let mark = String(F.runs);
    if (F.kind === 'drone') { this.droneHits++; if (!this.free) this.gone.push(F.drone); } if (F.kind === 'target' && this.mover) { this.droneHits++; (this.mover as any).hit = this.gt; if (this.mover.kind === 'hen') this.double = true; if (this.mover.kind === 'cart') this.zone = true; } if (F.kind === 'six' || (F.kind === 'target' && this.mover?.kind === 'dog')) { this.sixesNow++; s.sixes++; if (F.carry > s.best) s.best = Math.round(F.carry); } if (F.window >= 0) s.windows++; if (F.kind === 'caught') mark = 'W';
    this.bank(F.runs, mark); this.emit('result', { kind: F.kind, runs: F.runs, carry: F.carry, near: F.near, grade: this.grade, e: this.err, window: F.window >= 0, drone: F.drone, what: F.drone >= 0 ? this.c.drones[F.drone].kind || 'drone' : F.kind === 'target' ? this.mover!.kind : '', dropped: !!F.dropped, doubled: !!(F as any).doubled, name: this.played?.name, fit: this.played?.fit, why: this.played?.why, winner: this.winner });
  }
  private settle(wait: number) { this.phase = 'after'; this.tPhase = this.now; this.wait = wait; }
  private wait = 0;
  private finish() {
    this.skip = false; const s = this.save, F = this.flight, out = this.bowledOut || F?.kind === 'caught';
    if (this.free) return this.next();
    if (this.need <= 0) { const stars = 1 + (this.ballsLeft >= 2 ? 1 : 0) + (this.droneHits > 0 ? 1 : 0), old = s.stars[this.index] || 0; s.stars[this.index] = Math.max(old, stars); s.losses[this.index] = 0; s.games++; const n = CHASES[this.index + 1]; let got: ShotId | null = null; if (n && s.chase <= this.index) { s.chase = this.index + 1; } if (n?.unlock && !s.shots.includes(n.unlock)) { got = n.unlock; s.shots.push(got); } this.phase = 'won'; this.tPhase = this.now; this.scale = 1; this.emit('won', { stars, unlock: got }); return; }
    if (out || this.ballsLeft <= 0) { s.losses[this.index] = (s.losses[this.index] || 0) + 1; s.games++; this.phase = 'lost'; this.tPhase = this.now; this.scale = 1; this.emit('lost', { out }); return; }
    this.next();
  }
  update(now: number) {
    const wasReading=this.reading;
    const dt = Math.min(100, Math.max(0, now - this.last)); this.last = now; this.now = now;
    if(!wasReading && this.reading) this.emit('reading');
    const p = this.phase; this.scale = 1;
    if (p === 'ready' && now >= this.tRel) { this.phase = 'bowl'; this.emit('release', { ball: this.type }); }
    else if (p === 'bowl') {
      if (this.pend && now >= this.swing + LEAD) this.resolve();
      if (this.phase === 'bowl') { const u = (now - this.tRel) / this.travel, uS = (STUMP_Z - REL[2]) / (HIT_Z - REL[2]); if (u >= uS && !this.pend) { const hit = Math.abs(this.line) < 0.125 && this.type !== 'short'; const saved = hit && this.c.outs && this.lives > 0 && this.played?.fit === 'wrong'; if (saved) this.lives--; if (hit) this.emit('stumps', { out: this.c.outs && !saved }); this.bowledOut = hit && this.c.outs && !saved; this.streak = 0; this.zone = false; this.bank(0, this.bowledOut ? 'W' : '•'); this.emit('result', { kind: this.bowledOut ? 'bowled' : 'dot', runs: 0, carry: 0, near: 99, grade: 'miss', e: this.err, tried: this.swing >= 0, name: this.played?.name, fit: this.played?.fit, why: this.played?.why, dropped: saved }); this.settle(this.bowledOut ? 1700 : 1000); } }
    } else if (p === 'stop') { this.scale = 0; if (now - this.tPhase >= this.stopMs) this.launch(); }
    else if (p === 'flight') {
      const el = now - this.tPhase, F = this.flight!; const fast = F.kind === 'six' || F.kind === 'drone' ? 1.3 : F.kind === 'target' ? 1.15 : 1.7; this.scale = el < this.slowMs ? this.slow : Math.min(fast, this.slow + ((el - this.slowMs) / 240) * (fast - this.slow)); if (!this.slowMs) this.scale = fast; if ((F.kind === 'drone' || F.kind === 'target') && Math.abs(this.ft - F.at) < 0.16) this.scale = 0.35;
      this.ft += (dt / 1000) * this.scale; if (this.ft >= F.at) this.declare(); if (this.ft >= F.end || (this.skip && this.declared)) { this.declare(); this.settle(this.skip ? 60 : F.kind === 'six' || F.kind === 'drone' || F.kind === 'target' ? 950 : F.dropped ? 1300 : F.kind === 'caught' ? 1500 : 800); }
    } else if (p === 'after' && (now - this.tPhase >= this.wait || (this.skip && !this.winner))) this.finish();
    this.gt += (dt / 1000) * this.scale;
  }
  /** Ball position to draw right now, or null when there is no ball. */
  ballNow(): V3 | null {
    if (this.phase === 'bowl') return this.ballAt((this.now - this.tRel) / this.travel); if (this.phase === 'stop') return this.contact;
    if (this.flight && (this.phase === 'flight' || this.phase === 'after')) { const F = this.flight, k = Math.min(F.n - 1, Math.max(0, this.ft / DT)), i = Math.floor(k), j = Math.min(F.n - 1, i + 1), f = k - i, P = F.path; return [0, 1, 2].map((a) => P[i * 3 + a] * (1 - f) + P[j * 3 + a] * f) as V3; }
    return null;
  }
}

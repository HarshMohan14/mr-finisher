// Mechanics checks: banner lanes and hit rectangles, aim help, catches, fielder motion, bowler tactics, wheel input.
// npm install, then node tests/mechanics_rules.mjs. No DOM, WebGL or test library needed.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import ts from 'typescript';
import * as THREE from 'three';
const load = async (f) => import('data:text/javascript;base64,' + Buffer.from(ts.transpileModule(fs.readFileSync(new URL(f, import.meta.url), 'utf8'), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText).toString('base64'));
const M = await load('../src/game/game.ts'), { wheelStepper } = await load('../src/game/wheel.ts');
const { Game, CHASES, NETS, BALLS, HIT_Z, FIELD, FIELD_R, FIELDERS, homeOf, fly, skied, fielderAt, reach, dronePos, bannerSize, midY, realShot, officeOpen } = M;
const R2D = 180 / Math.PI, azOf = (q) => Math.atan2(q[0], HIT_Z - q[2]) * R2D;
const lcg = (seed) => () => ((seed = Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
const ALL = ['run', 'slam', 'pull', 'scoop', 'whirl'];
const save = (shots = ALL) => ({ chase: 7, stars: [], shots: shots.slice(), best: 0, sixes: 0, windows: 0, losses: [], games: 5, calib: 0 });
let checks = 0; const ok = (c, m) => { checks++; assert.ok(c, m); };
const P0 = [0.05, 0.68, HIT_Z];

/* ---------- 1. banners: side lanes, sizes, no overlap, clear of the HUD ---------- */
const chases = [...CHASES.map((c, i) => [i, c]), [-1, NETS]];
for (const [ci, c] of chases) {
  const ds = c.drones.map((o, i) => [o, i]).filter(([o]) => !o.kind || o.kind === 'drone');
  for (const [o, i] of ds) {
    const [w, h] = bannerSize(o); if (o.runs >= 30) ok(w <= 4 && h <= 2.5, 'the +30 banner is the small one');
    for (let t = 0; t < 120; t += 0.05) {
      const q = dronePos(o, t, i), dist = Math.hypot(q[0], q[2] - HIT_Z), half = Math.atan(w / 2 / dist) * R2D, a = azOf(q);
      ok(Math.abs(a) - half >= 7, `chase ${ci} +${o.runs}: banner edge stays out of the straight lane (${(Math.abs(a) - half).toFixed(1)}°)`);
      for (const [o2, j] of ds) if (j > i) { const q2 = dronePos(o2, t, j), d2 = Math.hypot(q2[0], q2[2] - HIT_Z); ok(Math.abs(a - azOf(q2)) > half + Math.atan(bannerSize(o2)[0] / 2 / d2) * R2D + 4, 'banners never overlap'); }
    }
  }
}
// Screen check: the ready camera from Cam in Action.tsx, at three window sizes, aiming straight and at each banner.
const hud = (W, H) => [[0, 0, 300, 112], [16, 98, 420, 142], [16, 134, 280, 178], [W / 2 - 165, 8, W / 2 + 165, 92], [W - 380, 6, W - 70, 92], [W - 68, 6, W - 12, 64], [W - 16 - 548, H - 100, W - 16, H - 14]];
for (const [W, H] of [[1200, 700], [1366, 768], [1920, 1080]]) for (const [ci, c] of chases) c.drones.forEach((o, i) => {
  if (o.kind && o.kind !== 'drone') return; const [w, h] = bannerSize(o);
  for (const face of [0, null]) for (let t = 0; t < 30; t += 0.25) {
    const q = dronePos(o, t, i), f = face ?? azOf(q), ya = (Math.max(-90, Math.min(90, f)) * 0.24 * Math.PI) / 180, cs = Math.cos(ya), sn = Math.sin(ya), ox = 0.72, oz = 13.37 - HIT_Z, lz = -6 - HIT_Z;
    const cam = new THREE.PerspectiveCamera(45, W / H, 0.1, 3200); cam.position.set(ox * cs - oz * sn, 2.25, HIT_Z + ox * sn + oz * cs); cam.lookAt(0.12 * cs - lz * sn, 1.75, HIT_Z + 0.12 * sn + lz * cs); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
    const yaw = Math.atan2(-q[0], HIT_Z - q[2]), cy = midY(o, q[1]), pts = [];
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) { const v = new THREE.Vector3(Math.cos(yaw) * sx * w / 2, cy + sy * h / 2, -Math.sin(yaw) * sx * w / 2).add(new THREE.Vector3(q[0], 0, q[2])).project(cam); pts.push([(v.x + 1) / 2 * W, (1 - v.y) / 2 * H]); }
    const x0 = Math.min(...pts.map((p) => p[0])), x1 = Math.max(...pts.map((p) => p[0])), y0 = Math.min(...pts.map((p) => p[1])), y1 = Math.max(...pts.map((p) => p[1]));
    if (face === null) ok(x0 > 0 && x1 < W && y0 > 0 && y1 < H, `chase ${ci} +${o.runs} on screen when aimed at (${W}x${H})`);
    for (const [a, b, c2, d] of hud(W, H)) ok(x1 < a || x0 > c2 || y1 < b || y0 > d, `chase ${ci} +${o.runs} not behind HUD box ${[a, b, c2, d].map(Math.round)} at ${W}x${H}: banner ${[x0, y0, x1, y1].map(Math.round)}`);
  }
});

/* ---------- 2. the hit rectangle is the rendered rectangle ---------- */
{
  // a moving, bobbing banner; near-straight fast rays at points of the rectangle where it is when the ball arrives
  for (const gt of [0, 0.7, 1.9, 3.3]) {
    const o = { runs: 20, az: 28, dist: 41, h: 11, sweep: 6, speed: 1.1, w: 4.6, hh: 2.9 }, c = { ...NETS, drones: [o] };
    ok(Math.abs(midY(o, 11) - (11 - 2.9 / 2 - 0.8)) < 1e-9, 'midY uses this banner’s own height');
    for (const [fx, fy, want] of [[0, 0, 1], [0.9, 0, 1], [-0.9, 0, 1], [0, 0.9, 1], [0, -0.9, 1], [0.85, 0.85, 1], [1.1, 0, 0], [-1.1, 0, 0], [0, 1.12, 0], [0, -1.12, 0], [1.2, 1.2, 0]]) {
      let T = 0.1, F = null;
      for (let it = 0; it < 4; it++) {
        const q = dronePos(o, gt + T, 0), yaw = Math.atan2(-q[0], HIT_Z - q[2]), cy = midY(o, q[1]);
        const P = [q[0] + Math.cos(yaw) * fx * o.w / 2, cy + fy * o.hh / 2, q[2] - Math.sin(yaw) * fx * o.w / 2], dx = P[0] - P0[0], dy = P[1] - P0[1], dz = P[2] - P0[2], hd = Math.hypot(dx, dz);
        const aim = [Math.atan2(dx, -dz) * R2D, Math.atan2(dy + 0.5 * 10.5 * (T * 1.05) ** 2, hd) * R2D];
        F = fly(P0, aim[0], aim[1], 400, c, gt, false); const D = Math.hypot(q[0], q[2] - HIT_Z);
        for (let k = 0; k < F.n; k++) if (Math.hypot(F.path[k * 3], F.path[k * 3 + 2] - HIT_Z) >= D) { T = k / 120; break; }
      }
      ok((F.kind === 'drone') === !!want, `ray at (${fx}, ${fy}) of the banner, phase ${gt}: ${F.kind}`);
    }
  }
}

/* ---------- 3. straight misses, deliberate hits, edge misses, gone after scoring, doubling ---------- */
function oneBall(index, shot, face, type, gt, opts = {}) {
  const g = new Game(save(), lcg(opts.seed ?? 11)); g.start(index); g.gt = gt; g.type = type; g.bounce = BALLS[type].bounce; if (opts.gone) g.gone = opts.gone.slice(); if (opts.double) g.double = true;
  let res = null; g.on((e) => { if (e.type === 'result' && !res) res = e; });
  g.setShot(shot); g.update(g.tRel); const ideal = g.ideal; g.update(ideal - 20); g.setFace(face ?? 0);
  if (typeof face === 'function') g.setFace(face(g));
  if (shot === 'whirl') { g.down(g.now); g.update(ideal); g.up(ideal + (opts.err ?? 0)); } else { g.update(ideal); g.down(ideal + (opts.err ?? 0)); }
  for (let j = 0; j < 400 && ['bowl', 'stop', 'flight', 'after'].includes(g.phase) && !res; j++) g.update(g.now + 20);
  return { res, g };
}
const aimAt = (i, lead = 1.7) => (g) => azOf(dronePos(g.c.drones[i], g.gt + lead, i));
for (const index of [4, 5, 6]) {
  let straight = 0, n = 0; for (let gt = 0; gt < 40; gt += 0.37) { n++; const { res } = oneBall(index, 'slam', 0, 'good', gt); if (res.kind === 'drone') straight++; }
  ok(straight === 0, `chase ${index}: centred perfect Straight Slam never takes a banner (${straight}/${n})`);
  CHASES[index].drones.forEach((o, i) => {
    if (o.kind === 'office') return; const shot = 'slam'; let hit = 0, edge = 0, m = 0;
    for (let gt = 0; gt < 30; gt += 0.61) {
      m++; const r1 = oneBall(index, shot, aimAt(i), 'good', gt).res; if (r1.kind === 'drone' && r1.drone === i) hit++;
      const side = (g) => { const q = dronePos(o, g.gt + 1.7, i), a = azOf(q), half = Math.atan(bannerSize(o)[0] / 2 / Math.hypot(q[0], q[2] - HIT_Z)) * R2D; return a + Math.sign(a) * (half + CHASES[index].assist * 0.55 + 4); };
      const r2 = oneBall(index, shot, side, 'good', gt).res; if (r2.kind === 'drone' && r2.drone === i) edge++;
    }
    ok(hit / m >= 0.9, `chase ${index} ${o.kind || '+' + o.runs}: deliberate perfect aim with the right shot hits (${hit}/${m})`);
    ok(edge / m <= 0.1, `chase ${index} ${o.kind || '+' + o.runs}: aiming past the edge misses (${edge}/${m})`);
    // the wrong shot for the ball gets no aim help even when pointed straight at it
    let soft = 0; for (let gt = 0; gt < 30; gt += 1.3) { const r = oneBall(index, 'slam', aimAt(i), 'fast', gt).res; if (r.kind === 'drone') soft++; }
    ok(soft <= 2, `chase ${index}: an okay-fit Slam on a FAST ball is not steered into a banner (${soft})`);
    const gone = oneBall(index, shot, aimAt(i), 'good', 3, { gone: [i] }).res; ok(!(gone.kind === 'drone' && gone.drone === i), 'a banner that has scored is gone');
  });
}
{ const { res } = oneBall(6, 'slam', 0, 'good', 0, { double: true }); ok(res.doubled && res.runs === 12 && res.kind === 'six', 'golden egg doubles the next runs'); }
{ const { res } = oneBall(6, 'slam', aimAt(0), 'good', 2.2, { double: true }); ok(res.kind === 'drone' && res.doubled && res.runs === 40, 'doubling applies to a banner'); }

/* ---------- 4. fit and timing are independent ---------- */
for (const [shot, type, face] of [['whirl', 'good', 0], ['whirl', 'fast', 0], ['slam', 'fast', 0], ['scoop', 'good', 0], ['pull', 'short', 0]]) {
  ok(realShot(shot, face, type).fit === 'okay' && realShot(shot, face, type).why.length > 10, `${shot} on ${type} is okay and explains why`);
  let six = 0; for (let s = 0; s < 20; s++) { const { res, g } = oneBall(6, shot, face, type, s * 1.1, { seed: s + 1 }); if (res.kind === 'six') six++; ok(g.save.calib !== undefined); }
  ok(six === 0, `a perfectly timed ${shot} on a ${type} ball does not clear the rope (${six}/20)`);
}
for (const [shot, type, face] of [['slam', 'good', 0], ['pull', 'short', -45], ['scoop', 'fast', 0], ['whirl', 'yorker', 0], ['whirl', 'slow', 10]]) {
  ok(realShot(shot, face, type).fit === 'right', `${shot} suits ${type}`);
  let six = 0; for (let s = 0; s < 12; s++) { const { res } = oneBall(6, shot, face, type, 0.3 + s * 0.05); if (res.kind === 'six' || res.kind === 'drone') six++; }
  ok(six >= 11, `a perfectly timed ${shot} on a ${type} ball clears the rope (${six}/12)`);
}
{ // PERFECT power and slow motion only for the right shot
  for (const [shot, type, joy] of [['whirl', 'good', false], ['whirl', 'yorker', true]]) {
    const g = new Game(save(), lcg(3)); g.start(6); g.type = type; let big = null; g.on((e) => { if (e.type === 'contact') big = e.big; });
    g.setShot(shot); g.update(g.tRel); g.down(g.now); g.update(g.ideal); g.up(g.ideal); g.update(g.ideal + 60);
    ok(big === joy && (g.slowMs > 0) === joy, `${shot} on ${type}: big=${big}, slow ${g.slowMs}`);
  }
}

/* ---------- 5. bowler tactics ---------- */
{
  // the free-net showcase is unchanged: short Toofan, good Hawa, yorker Cutter, slow Jalebi, at the textbook lengths
  const g = new Game(save(), lcg(5)); g.start(-1);
  for (const [type, who] of [['short', 'fast'], ['good', 'swing'], ['yorker', 'seam'], ['slow', 'spin']]) {
    ok(g.type === type && g.bowler === who && g.bounce === BALLS[type].bounce && g.dev === 1, `nets showcase ${type} by ${who}`);
    g.setShot('run'); g.update(g.tRel); g.update(g.ideal); g.down(g.ideal); for (let j = 0; j < 400 && g.phase !== 'ready'; j++) g.update(g.now + 20);
  }
}
function bowled(index, shotOf, n, seed) {
  const g = new Game(save(), lcg(seed)); g.start(index); const out = [];
  for (let b = 0; b < n; b++) {
    if (g.phase !== 'ready') { g.start(index); }
    out.push({ type: g.type, bowler: g.bowler, line: g.line, bounce: g.bounce, dev: g.dev, travel: g.travel, hint: g.bowlingHint });
    const [shot, face] = shotOf(g.type); g.setShot(shot); g.update(g.tRel); g.update(g.ideal - 10); g.setFace(face);
    if (shot === 'whirl') { g.down(g.now); g.update(g.ideal); g.up(g.ideal); } else { g.update(g.ideal); g.down(g.ideal); }
    for (let j = 0; j < 400 && ['bowl', 'stop', 'flight', 'after'].includes(g.phase); j++) g.update(g.now + 20);
    g.save.losses = [];
  }
  return out;
}
{
  const RIGHT = { good: ['slam', 0], short: ['pull', -45], fast: ['scoop', 0], yorker: ['whirl', 0], slow: ['whirl', 0] };
  const share = (L, f) => L.filter(f).length / L.length;
  let mixed = [], whirl = [];
  for (let s = 1; s <= 40; s++) { mixed.push(...bowled(6, (t) => RIGHT[t], 12, s)); whirl.push(...bowled(6, () => ['whirl', 0], 12, s)); }
  const shortM = share(mixed, (b) => b.type === 'short'), shortW = share(whirl, (b) => b.type === 'short'), rightW = share(whirl, (b) => b.type === 'yorker' || b.type === 'slow');
  console.log(`final: SHORT ${(shortM * 100).toFixed(0)}% against mixed play, ${(shortW * 100).toFixed(0)}% against Whirlwind only; yorker+slow ${(rightW * 100).toFixed(0)}% against Whirlwind only`);
  ok(shortW > shortM * 1.35, 'repeat Whirlwind and they bowl short'); ok(rightW < 0.25, 'and fewer of the balls it suits (natural share 37%)');
  let run3 = 0; for (let i = 2; i < mixed.length; i++) if (mixed[i].type === mixed[i - 1].type && mixed[i].type === mixed[i - 2].type) run3++;
  ok(run3 / mixed.length < 0.03, `few clusters of three (${run3})`);
  const all = [...mixed, ...whirl];
  for (const b of all) { ok(Math.abs(b.bounce - BALLS[b.type].bounce) <= 0.45 + 1e-9 && Math.abs(b.line) <= 0.22 + 1e-9, 'legal length and line'); ok({ fast: ['fast', 'short', 'yorker', 'good'], seam: ['yorker', 'short', 'good'], spin: ['slow', 'good'], swing: ['good'] }[b.bowler].includes(b.type), `${b.bowler} bowls ${b.type}`); }
  ok(new Set(all.filter((b) => b.bowler === 'seam').map((b) => b.dev)).size === 2 && new Set(all.filter((b) => b.bowler === 'spin').map((b) => b.dev)).size === 2 && new Set(all.filter((b) => b.bowler === 'swing').map((b) => b.dev)).size === 2, 'swing, seam and spin move both ways');
  ok(new Set(all.map((b) => b.hint)).size >= 6, 'hints describe the movement');
  ok(Math.max(...all.map((b) => b.line)) - Math.min(...all.map((b) => b.line)) > 0.35, 'line varies');
  // aim read: keep hitting through the off side and the line comes in at the pads
  let off = [], leg = []; for (let s = 1; s <= 30; s++) { off.push(...bowled(6, (t) => t === 'short' ? ['pull', 50] : ['slam', 50], 10, s)); leg.push(...bowled(6, (t) => t === 'short' ? ['pull', -50] : ['slam', -50], 10, s)); }
  const mean = (L) => L.reduce((a, b) => a + b.line, 0) / L.length; ok(mean(off) < mean(leg) - 0.1, `line follows your aim (${mean(off).toFixed(2)} vs ${mean(leg).toFixed(2)})`);
  // the hint and the ball agree
  for (const b of all.slice(0, 200)) if (b.type !== 'short' && b.bowler !== 'fast') ok(/off side|legs|in |away|turn/.test(b.hint), b.hint);
}
{ // replay after a pause: the same ball comes again
  const g = new Game(save(), lcg(9)); g.start(6); g.update(g.tRel); const a = [g.type, g.bowler, g.line, g.bounce, g.dev, g.travel, g.ballAt(0.5).join()]; g.redo(); g.update(g.tRel);
  ok(JSON.stringify(a) === JSON.stringify([g.type, g.bowler, g.line, g.bounce, g.dev, g.travel, g.ballAt(0.5).join()]) && g.phase === 'bowl', 'redo replays the same delivery');
}

/* ---------- 6. catches ---------- */
const throwTo = (x, z, apex) => { // a ball from the bat that comes down through (x, apex-ish, z): returns az, el and speed of a flat lob
  const dx = x - P0[0], dz = z - P0[2], az = Math.atan2(dx, -dz) * R2D; return az;
};
const chaseOuts = { ...CHASES[6], drones: [] };
// a lofted drive straight down a deep fielder's throat is caught, hands on the ball before the bounce
{
  const f = FIELDERS[0], [hx, hz] = homeOf(f), az = throwTo(hx, hz); let caught = 0;
  for (const el of [22, 28, 34]) for (let sp = 18; sp < 34; sp += 1) {
    const F = fly(P0, az, el, sp, chaseOuts, 0, true); if (F.kind !== 'caught') continue; caught++;
    ok(F.fy >= FIELD.low && F.fy <= FIELD.jump, 'catch height in reach');
    const k = Math.round(F.at * 120); ok(F.n === k + 1, 'path ends in the hands');
    const C = fielderAt(F, F.at), hand = [C.x + Math.sin(C.yaw) * C.handF, C.lift + C.handY, C.z + Math.cos(C.yaw) * C.handF];
    ok(Math.hypot(hand[0] - F.fx, hand[1] - F.fy, hand[2] - F.fz) < 0.05, `hands meet the ball (${Math.hypot(hand[0] - F.fx, hand[1] - F.fy, hand[2] - F.fz).toFixed(3)})`);
    let last = homeOf(FIELDERS[F.fielder]); for (let t = 0; t <= F.at; t += 1 / 60) { const c = fielderAt(F, t), v = Math.hypot(c.x - last[0], c.z - last[1]) * 60; ok(v <= FIELD.sprint * 1.02 + (F.pose === 'dive' ? 12 : 0), `no teleport (${v.toFixed(1)} m/s ${F.pose})`); last = [c.x, c.z]; }
  }
  ok(caught > 10, `deep catches happen (${caught})`);
}
// a low, flat drive at a ring fielder is caught (it used to be fielded as a ground ball)
{
  let low = 0, lowTried = 0; const f = FIELDERS[4], [hx, hz] = homeOf(f), az = throwTo(hx, hz);
  for (const el of [6, 8, 10, 12, 14]) for (let sp = 16; sp <= 30; sp += 2) { const U = fly(P0, az, el, sp, chaseOuts, 0, false), F = fly(P0, az, el, sp, chaseOuts, 0, true); let y = 0; for (let k = 0; k < U.n; k++) { const x = U.path[k * 3], z = U.path[k * 3 + 2]; if (Math.hypot(x - hx, z - hz) < 0.6) { y = U.path[k * 3 + 1]; if (U.carry < Math.hypot(hx - P0[0], hz - P0[2])) y = 0; break; } } if (y > 0.4 && y < 1.8) { lowTried++; if (F.kind === 'caught' && F.fielder === 4) low++; } }
  ok(lowTried > 3 && low === lowTried, `low drives into a ring fielder's hands are caught (${low}/${lowTried})`);
}
// out of reach: over the head, or far from everyone
{
  for (let k = 0; k < 200; k++) { const az = -110 + k * 1.1, F = fly(P0, az, 40, 40, chaseOuts, 0, true); if (F.kind === 'caught') { ok(F.fy <= FIELD.jump, 'never above jumping reach'); const [hx, hz] = homeOf(FIELDERS[F.fielder]); ok(Math.hypot(F.sx - hx, F.sz - hz) <= FIELD.sprint * (F.at - FIELD.react) + 0.01, 'the run fits the time'); ok(Math.hypot(F.fx - F.sx, F.fz - F.sz) <= FIELD.dive + 0.01, 'within a dive'); } }
  for (const f of FIELDERS) { const [hx, hz] = homeOf(f); ok(!reach(f, hx, 3.2, hz, 5), 'cannot catch a ball 3.2 m up'); ok(!reach(f, hx + 9, 1.2, hz, 0.9), 'cannot cover 9 m in 0.9 s'); ok(!!reach(f, hx + 0.4, 1.2, hz, 0.2), 'can catch a ball at the chest'); }
  // a six over a deep fielder is not caught
  const [hx, hz] = homeOf(FIELDERS[0]), F = fly(P0, throwTo(hx, hz), 38, 48, chaseOuts, 0, true); ok(F.kind === 'six', `a big six over long-on stays a six (${F.kind})`);
}
// post-bounce pickups are never catches; a grounded push is fielded
{
  for (let a = -100; a <= 100; a += 5) for (const sp of [12, 18, 23]) { const F = fly(P0, a, 3, sp, chaseOuts, 0, true); ok(F.kind !== 'caught', 'a ball along the ground is not caught'); if (F.fielder >= 0) ok(F.pose === 'gather', 'grounded ball gathered'); }
}
// no catches when catching is off (first games, nets), dropped catches use a life and go on to the ground
{
  const [hx, hz] = homeOf(FIELDERS[0]), az = throwTo(hx, hz); let F0 = null; for (let sp = 18; sp < 34 && !F0; sp++) { const F = fly(P0, az, 28, sp, chaseOuts, 0, true); if (F.kind === 'caught') F0 = [sp, F]; }
  ok(!!F0, 'found a catch'); const [sp, F] = F0;
  ok(fly(P0, az, 28, sp, chaseOuts, 0, false).kind !== 'caught', 'kids games: no catch');
  const D = fly(P0, az, 28, sp, chaseOuts, 0, true, null, false, true); ok(D.dropped && D.kind === 'run' && D.runs === 1 && D.n > F.n && Array.from({ length: D.n - F.n }, (_, i) => D.path[(F.n + i) * 3 + 1]).some((y) => y <= 0.05), 'a drop falls to the ground');
  ok(Math.abs(D.at - F.at) < 1e-9 && D.fielder === F.fielder, 'the drop happens at the catch');
  const again = fly(P0, az, 28, sp, chaseOuts, 0, true); ok(again.n === F.n && again.path.every((v, i) => v === F.path[i]), 'flights replay exactly');
  // skied top edges carry the catch geometry too
  const S = skied(P0, 20, false); ok(S.kind === 'caught' && S.fielder >= 0 && S.pose === 'catch' && Math.abs(fielderAt(S, S.at).handF - Math.hypot(S.fx - S.sx, S.fz - S.sz)) < 1e-6, 'skied catch geometry');
  ok(Math.hypot(S.sx - homeOf(FIELDERS[S.fielder])[0], S.sz - homeOf(FIELDERS[S.fielder])[1]) <= FIELD.sprint * (S.at - FIELD.react), 'skied catch is reachable');
}
{ // in a chase with a dropped-catch life, the first catch is dropped and costs the life
  let seen = false;
  for (let s = 1; s <= 200 && !seen; s++) {
    const g = new Game(save(['run', 'slam', 'pull']), lcg(s)); g.start(2); const lives = g.lives; let drop = null; g.on((e) => { if (e.type === 'result' && e.dropped) drop = e; });
    for (let b = 0; b < 9 && g.phase === 'ready' && !drop; b++) { g.setShot('slam'); g.update(g.tRel); g.update(g.ideal - 10); g.setFace(-26); g.update(g.ideal + 130); g.down(g.ideal + 130); for (let j = 0; j < 400 && ['bowl', 'stop', 'flight', 'after'].includes(g.phase) && !drop; j++) g.update(g.now + 20); }
    if (drop && g.flight && g.flight.fielder >= 0 && g.played?.fit !== 'wrong') { seen = true; ok(lives === 1 && g.lives === 0, 'the drop used the life'); }
  }
  ok(seen, 'a regular catch with a life left is dropped');
}

/* ---------- 7. wheel ---------- */
{
  const feed = (ev) => { const s = wheelStepper(); return ev.map(([dy, t, mode = 0]) => s(0, dy, mode, t)).filter(Boolean); };
  ok(JSON.stringify(feed([[100, 0], [100, 150], [100, 300]])) === '[1,1,1]', 'three wheel notches, three steps');
  ok(JSON.stringify(feed([[-100, 0], [-100, 200]])) === '[-1,-1]', 'wheel up steps back');
  ok(JSON.stringify(feed([[3, 0, 1], [3, 200, 1]])) === '[1,1]', 'line-mode wheels (Firefox) step');
  const pad = []; let t = 0; for (const d of [2, 6, 12, 20, 26]) pad.push([d, (t += 16)]); for (let d = 26; d > 0.5; d *= 0.9) pad.push([d, (t += 16)]);
  ok(JSON.stringify(feed(pad)) === '[1]', 'one trackpad flick with its momentum tail is one step');
  ok(JSON.stringify(feed([[30, 0], [-30, 16], [-30, 32]])) === '[-1]', 'turning round works at once');
  ok(feed([[10, 0], [10, 400], [10, 800]]).length === 0, 'slow drifts never add up');
  // with the game: wraps both ways over unlocked shots only
  const g = new Game(save(['run', 'slam', 'pull']), lcg(1)); g.start(2); g.setShot('slam'); const seq = []; for (let i = 0; i < 4; i++) { g.cycle(1); seq.push(g.shot); } g.cycle(-1); seq.push(g.shot); g.cycle(-1); g.cycle(-1); seq.push(g.shot);
  ok(seq.join() === 'pull,run,slam,pull,slam,pull', `cycle wraps over unlocked shots (${seq})`);
  g.update(g.tRel); g.setShot('slam'); g.down(g.ideal); g.cycle(1); ok(g.shot === 'slam', 'no change after the swing is committed');
}

const app = fs.readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
ok(/addEventListener\('wheel', wh, \{ passive: false \}\)/.test(app) && /removeEventListener\('wheel', wh\)/.test(app) && /e\.ctrlKey/.test(app) && /!g\.holding/.test(app) && /mouse wheel/.test(app), 'App wires the wheel with cleanup, Ctrl-zoom, hold guard and help text');
for (const f of ['../src/game/sound.ts', '../src/lib/textures.ts']) ok(fs.existsSync(new URL(f, import.meta.url)), f);
console.log(`PASS • mechanics • ${checks} checks • lanes, HUD, hit rectangles, aim help, fit power, tactics, catches, fielders, wheel`);

// Seeded balance simulation. node tests/mechanics_sim.mjs [seeds]
// Plays the late chases with each fixed shot and with a mixed, ball-reading strategy
// under identical seeds, and prints win rates. Pure rules: no DOM or WebGL.
import fs from 'node:fs';
import ts from 'typescript';
import { pathToFileURL } from 'node:url';
const code = ts.transpileModule(fs.readFileSync(new URL('../src/game/game.ts', import.meta.url), 'utf8'), {
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext },
}).outputText;
export const M = await import('data:text/javascript;base64,' + Buffer.from(code).toString('base64'));
const { Game, CHASES, dronePos, HIT_Z, realShot } = M;

export const lcg = (seed) => () => ((seed = Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
const gauss = (r) => { const u = Math.max(1e-9, r()), v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
const ALL = ['run', 'slam', 'pull', 'scoop', 'whirl'];
const RIGHT = { good: 'slam', short: 'pull', fast: 'scoop', yorker: 'whirl', slow: 'whirl' };
/** Shots a player has when reaching each chase (unlocks come from winning the chase before). */
export const shotsFor = (index) => { const s = ['run', 'slam']; for (let i = 1; i <= index; i++) { const u = CHASES[i].unlock; if (u && !s.includes(u)) s.push(u); } return s; };
/** The best shot you own for this ball, and where to point it. */
function choose(type, own) { let s = RIGHT[type]; if (own.includes(s)) return [s, HOME[s]]; if (type === 'slow' && own.includes('pull')) return ['pull', -45]; return ['slam', 0]; }
/** Leg-side default for Pull Thunder so it is the 'right' pull shot; others centred. */
const HOME = { slam: 0, pull: -45, scoop: 0, whirl: 0, run: 0 };
const azOf = (q) => Math.atan2(q[0], HIT_Z - q[2]) * 57.2958;

/** Best drone azimuth a player could see now, for this shot, keeping the shot fit. */
function bonusFace(g, shot, skilled) {
  if (shot === 'scoop') return null; let best = null, bd = 99;
  g.c.drones.forEach((o, i) => {
    if (g.gone.includes(i)) return; const a = azOf(dronePos(o, g.gt + 1.7, i));
    const fit = realShot(shot, a, g.type).fit; if (fit === 'wrong' || (skilled && fit !== 'right')) return;
    const d = Math.abs(a - HOME[shot]); if (d < bd) { bd = d; best = a; }
  });
  return best;
}

/**
 * strategy: a shot id (always that shot), or 'mixed' (read the ball).
 * aim: 'centre' | 'bonus'. jitter: timing standard deviation in ms (0 = perfect).
 */
export function play(index, strategy, aim, jitter, seed) {
  const rnd = lcg(seed), hand = lcg(seed ^ 0x5bd1e995);
  const own = shotsFor(index), save = { chase: 7, stars: [], shots: own.slice(), best: 0, sixes: 0, windows: 0, losses: [], games: 5, calib: 0 };
  const g = new Game(save, rnd); g.start(index);
  const st = { won: false, runs: 0, drones: 0, caught: 0, wrongs: 0, balls: 0 };
  g.on((e) => { if (e.type === 'result') { if (e.kind === 'drone') st.drones++; if (e.kind === 'caught' || e.kind === 'bowled') st.caught++; if (e.fit === 'wrong') st.wrongs++; } });
  for (let b = 0; b < 40 && g.phase === 'ready'; b++) {
    st.balls++;
    const [shot, home] = strategy === 'mixed' ? choose(g.type, own) : [strategy, 0]; if (!own.includes(shot)) return null; g.setShot(shot);
    g.update(g.tRel);
    const ideal = g.ideal, err = jitter ? gauss(hand) * jitter : 0, ts = ideal + err;
    g.update(Math.min(ts, ideal) - 30);
    let face = aim === 'centre' ? home : bonusFace(g, shot, strategy === 'mixed') ?? home;
    if (strategy === 'mixed' && aim === 'centre') face += (hand() - 0.5) * 30;
    g.setFace(face);
    if (shot === 'whirl') { g.down(g.now); g.update(ts); g.up(ts); } else { g.update(ts); g.down(ts); }
    for (let j = 0; j < 400 && ['bowl', 'stop', 'flight', 'after'].includes(g.phase); j++) g.update(g.now + 20);
  }
  st.won = g.phase === 'won'; st.runs = g.score; return st;
}

export function table(seeds, chases = [4, 5, 6], jitters = [0, 30, 55]) {
  const rows = [];
  for (const index of chases) for (const jitter of jitters) for (const strategy of [...ALL, 'mixed']) for (const aim of ['centre', 'bonus']) {
    if (strategy !== 'mixed' && !shotsFor(index).includes(strategy)) continue;
    let w = 0, runs = 0, dr = 0, out = 0; for (let s = 1; s <= seeds; s++) { const r = play(index, strategy, aim, jitter, 7919 * s + index); w += r.won ? 1 : 0; runs += r.runs; dr += r.drones; out += r.caught; }
    rows.push({ chase: index, need: CHASES[index].need, jitter, strategy, aim, win: w / seeds, runs: runs / seeds, drones: dr / seeds, outs: out / seeds });
  }
  return rows;
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const n = Number(process.argv[2] || 200), rows = table(n, (process.argv[3] || '4,5,6').split(',').map(Number));
  console.log(`seeds 1..${n} (seed = 7919*s + chase)`);
  console.log('chase need ms  strategy aim     win%  runs  banners outs');
  for (const r of rows) console.log(`${r.chase}     ${r.need}   ${String(r.jitter).padEnd(3)} ${r.strategy.padEnd(8)} ${r.aim.padEnd(7)} ${(r.win * 100).toFixed(0).padStart(4)}  ${r.runs.toFixed(1).padStart(5)} ${r.drones.toFixed(2).padStart(5)}  ${r.outs.toFixed(2)}`);
}

import { Finish } from './view/Finish';
import { modelURL } from './art/assets';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { PerformanceMonitor } from '@react-three/drei';
import * as THREE from 'three';
import { BALLS, CHASES, FACE_MAX, GROUND, Game, HIT_Z, SHOTS, freshSave, realShot, shotAz, type Save, type ShotId } from './game/game';
import { mood, sfx, sound } from './game/sound';
import { wheelStepper } from './game/wheel';
import { Bowler, type Attack } from './view/Bowler';
import { Kids, Stumps } from './view/School';
import type { Char2 } from './art/char2';
import { Hero } from './view/Hero';
import { Aim, PitchMark, Targets } from './view/Targets';
import { Ball, Bits, Cam, Drones, Light } from './view/Action';
import { LitDriver } from './view/BatchMesh';

const Q = new URLSearchParams(location.search), STILL = Q.has('still'), KEY = 'mr-finisher-v2';
const load = (): Save => { try { return { ...freshSave(), ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { return freshSave(); } };
const store = (s: Save) => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* storage can be blocked */ } };
const pref = (k: string, d: boolean) => { try { const v = localStorage.getItem('mf2-' + k); return v === null ? d : v === '1'; } catch { return d; } };
const setPref = (k: string, v: boolean) => { try { localStorage.setItem('mf2-' + k, v ? '1' : '0'); } catch { /* fine */ } };
const ICON: Record<ShotId, string> = { run: 'M4 18h16M7 14l4-9 3 4 4 1M11 5l-3 1', slam: 'M12 21V4M6 10l6-6 6 6', pull: 'M20 19C20 10 13 7 5 8M10 3L4 8l5 6', scoop: 'M6 20V11a6 6 0 0112 0v7M13 14l5 5 4-6', whirl: 'M12 12m-3 0a3 3 0 106 0 7 7 0 10-7 7 10 10 0 0010-10M19 5l3 4-5 1' };
const STAGES = [['School', 'Patang Public School'], ['Gully', 'Your street, a tape ball, one broken window'], ['Tennis ball nights', 'Floodlights and a loud DJ'], ['State team', 'Red ball, real bowlers'], ['International', 'The big stadium'], ['World final', 'One last over']];
const AREA = (z: number) => { const a = Math.abs(z), l = z < 0; return a < 12 ? 'straight' : a > 165 ? 'over the keeper' : a < 40 ? (l ? 'long-on' : 'long-off') : a < 76 ? (l ? 'mid-wicket' : 'cover') : a < 106 ? (l ? 'square leg' : 'point') : l ? 'fine leg' : 'third man'; };
/** One small lesson per ball, only in your very first game. */
const LESSON = (touch: boolean, n: number) => [touch ? 'Tap when the ring closes' : 'Press Space when the ring closes', touch ? 'Slide your thumb to turn. The ball goes where the arrow points' : 'Move the mouse to turn. The ball goes where the arrow points', 'A hen! Pick Quick Run, point at her basket and hit'][n];
type Pop = { id: number; big: string; small?: string; cls: string };

export default function App({ ground, hero, attack, fielders }: { fielders: Char2[]; ground: THREE.Group; attack: Attack; hero: Char2 }) {
  const g = useMemo(() => new Game(load()), []), [, tick] = useState(0), draw = () => tick((n) => n + 1);
  const [screen, setScreen] = useState<'title' | 'map' | 'story' | 'play' | 'won' | 'lost'>('title'), [pop, setPop] = useState<Pop | null>(null), [end, setEnd] = useState<any>({}), [mark, setMark] = useState<{ e: number; w: number[]; n: number } | null>(null), [quiet, setQuiet] = useState(() => pref('mute', false)), [calm, setCalm] = useState(() => pref('calm', matchMedia('(prefers-reduced-motion: reduce)').matches)), [paused, setPaused] = useState(false), [pick, setPick] = useState(0), [lines, setLines] = useState(false), [auto, setAuto] = useState(() => pref('auto', false));
  const why = useRef(''), id = useRef(0), touch = useMemo(() => matchMedia('(pointer: coarse)').matches, []);
  useEffect(() => { sound.mute(quiet); }, [quiet]); useEffect(() => { g.auto = auto; }, [auto, g]);
  useEffect(() => g.on((e) => {
    const P = (big: string, cls: string, small?: string) => setPop({ id: ++id.current, big, small, cls });
    if (e.type === 'reading') sfx.mark();
    if (e.type === 'ball') { setMark(null); setPop(null); setLines(false); mood.heat = g.free ? 0.2 : g.tense ? 1 : 1 - g.ballsLeft / g.c.balls; { const w = g.tRel - g.now; setTimeout(() => sfx.warm(), w - 700); } if (e.last && !g.free) P('LAST BALL', 'last', `${g.need} to win`); }
    if (e.type === 'visitor') setTimeout(() => sfx.visitor(), 250); if (e.type === 'release') { sfx.release(); setPop(null); setTimeout(() => { if (g.phase === 'bowl') sfx.tak(); }, g.bounceU * g.travel); if (drag.current && g.shot === 'whirl') g.holding = true; } if (e.type === 'swing') sfx.swing(); if (e.type === 'miss') { /* judged when the ball passes */ }
    if (e.type === 'contact') { sfx.hit(e.grade); setMark({ e: e.e, w: g.windows(), n: ++id.current }); if (e.big && e.grade === 'perfect') { setLines(true); P('PERFECT', 'perfect'); try { navigator.vibrate?.(35); } catch { /* not supported */ } } else if (e.fit === 'okay' && e.grade !== 'contact' && g.shot !== 'run') P('TIMED, BUT SOFT', 'small', g.played?.why);  if (e.zone) setTimeout(() => sfx.zone(), 700); }
    if (e.type === 'launch') setTimeout(() => setLines(false), 620); if (e.type === 'glass') { sfx.glass(); }
    if (e.type === 'result') {
      why.current = e.fit && e.fit !== 'right' ? e.why : ''; const soft = e.fit === 'okay' ? e.why : ''; const m = Math.round(e.carry), when = e.e === null ? '' : e.e < 0 ? 'A little early.' : 'A little late.', x2 = e.doubled ? 'Golden egg doubled it. ' : '';
      if (e.kind === 'target') { const G = GROUND[e.what as 'hen']; (sfx as any)[e.what](); P(G.shout, 'fun', `+${e.runs}. ${x2}${G.line}`); } else if (e.what === 'kite') { sfx.kite(); P('KAI PO CHE!', 'fun', `+${e.runs}. ${x2}Kite cut`); } else if (e.what === 'office') { sfx.office(); P('DETENTION!', 'fun', `+${e.runs}. ${x2}Straight into the principal’s office`); }
      else if (e.kind === 'drone') { sfx.drone(); P('+' + e.runs, 'drone', x2 + 'Banner smashed'); try { navigator.vibrate?.([40, 40, 90]); } catch { /* fine */ } }
      else if (e.kind === 'six') { sfx.six(); P(e.window ? 'WINDOW!' : e.doubled ? 'TWELVE!' : ['SIXER!', 'CHHAKKA!', 'OUT OF HERE!'][g.sixesNow % 3], 'six', x2 + (e.window ? 'Six runs. Run away from the principal' : `${e.name}, ${m} metres`)); }
      else if (e.dropped) { sfx.dot(); P('DROPPED!', 'small', e.why || 'Let off. That was nearly out.'); } else if (e.kind === 'four') { sfx.four(); P(e.doubled ? 'EIGHT' : 'FOUR', 'four', x2 + (soft || e.name)); }
      else if (e.kind === 'caught') { sfx.wicket(); P(e.fit === 'wrong' ? 'TOP EDGE' : 'CAUGHT', 'out', e.fit !== 'right' ? e.why : `${when} Closer to the ring and it’s a six`); } else if (e.kind === 'bowled') { sfx.wicket(); P('BOWLED', 'out', e.fit === 'wrong' ? e.why : e.tried ? when : 'You didn’t swing'); }
      else if (e.kind === 'dot') { sfx.dot(); P('Missed', 'small', e.fit === 'wrong' ? e.why : e.tried ? when : 'Swing when the ring closes'); } else P(e.runs === 1 ? '1 run' : e.runs + ' runs', 'small', e.fit === 'wrong' ? 'You got away with that one' : soft || (e.grade === 'contact' ? when : x2 || undefined));
      if (e.near < 3 && e.kind === 'six') setPop({ id: ++id.current, big: 'SO CLOSE', small: `Six runs. Missed the target by ${Math.max(0.1, e.near).toFixed(1)} m`, cls: 'six' }); store(g.save);
    }
    if (e.type === 'won') { setEnd(e); setScreen('won'); setPop(null); sfx.win(); mood.playing = false; store(g.save); } if (e.type === 'lost') { setEnd({ ...e, need: g.need, why: why.current }); setScreen('lost'); setPop(null); sfx.lose(); mood.playing = false; store(g.save); } draw();
  }), [g]);
  const go = (i: number) => { sound.wake(); sfx.tap(); setEnd({}); setMark(null); setScreen('play'); mood.playing = true; g.setFace(0); g.start(i); };
  const openMap = () => { sound.wake(); sfx.tap(); mood.playing = false; g.menu(); setPop(null); setPick(Math.min(g.save.chase, CHASES.length - 1)); setScreen('map'); };
  const story = (i: number) => { sfx.tap(); setPick(i); setScreen('story'); };

  /* input: one finger, one key or one mouse button is enough */
  const drag = useRef<{ x: number; f: number } | null>(null), keys = useRef(new Set<string>()), mouse = useRef<{ x: number; y: number } | null>(null), dial = useRef<number | null>(null);
  useEffect(() => {
    const kd = (e: KeyboardEvent) => { if (screen !== 'play') return; if (e.code === 'Escape' || e.code === 'KeyP') { setPaused((p) => !p); return; } if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault(); if (e.repeat) return; const n = Number(e.key); if (n >= 1 && n <= g.shots.length) { g.setShot(g.shots[n - 1]); return; } if (e.code === 'KeyQ') g.cycle(-1); if (e.code === 'KeyE') g.cycle(1); if (e.code === 'KeyW' || e.code === 'ArrowUp') { mouse.current = null; g.setFace(0); } if (e.code === 'Space' || e.code === 'Enter') g.down(e.timeStamp); keys.current.add(e.code); };
    const ku = (e: KeyboardEvent) => { if (e.code === 'Space' || e.code === 'Enter') g.up(e.timeStamp); keys.current.delete(e.code); };
    const hide = () => { if (document.hidden && screen === 'play') setPaused(true); }; addEventListener('keydown', kd); addEventListener('keyup', ku); document.addEventListener('visibilitychange', hide); return () => { removeEventListener('keydown', kd); removeEventListener('keyup', ku); document.removeEventListener('visibilitychange', hide); };
  }, [screen, g]);
  useEffect(() => { sound.pause(paused); }, [paused]);
  // Mouse wheel or trackpad: one notch or one deliberate swipe = one shot, wrapping both ways.
  // Momentum tails after a swipe are ignored. Ctrl+wheel stays browser zoom, and menus scroll normally.
  useEffect(() => {
    const stepper = wheelStepper();
    const wh = (e: WheelEvent) => {
      if (screen !== 'play' || paused || e.ctrlKey) return;
      e.preventDefault(); const step = stepper(e.deltaX, e.deltaY, e.deltaMode, e.timeStamp, innerHeight); if (!step) return;
      // only while choosing: before the swing is committed, and never while Whirlwind is held
      if ((g.phase === 'ready' || g.phase === 'bowl') && g.swing < 0 && !g.holding) { g.cycle(step); draw(); }
    };
    addEventListener('wheel', wh, { passive: false }); return () => removeEventListener('wheel', wh);
  }, [screen, paused, g]);
  // Phone: before the ball is bowled a finger turns the batter. Once it is bowled, a touch is the swing.
  const pd = (e: React.PointerEvent) => { if (screen !== 'play' || paused || (e.pointerType === 'mouse' && e.button > 0)) return; sound.wake(); if (e.pointerType === 'mouse') mouse.current = { x: e.clientX, y: e.clientY }; else if (g.phase === 'ready') { drag.current = { x: e.clientX, f: g.face }; return; } g.down(e.nativeEvent.timeStamp); };
  const pm = (e: React.PointerEvent) => { if (screen !== 'play') return; if (e.pointerType === 'mouse') mouse.current = { x: e.clientX, y: e.clientY }; else if (drag.current && g.swing < 0) { g.setFace(drag.current.f + ((e.clientX - drag.current.x) / innerWidth) * 190); draw(); } };
  const pu = (e: React.PointerEvent) => { drag.current = null; g.up(e.nativeEvent.timeStamp); };
  const turn = (e: React.PointerEvent) => { e.stopPropagation(); if (e.type === 'pointerdown') { dial.current = e.pointerId; try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* fine */ } } if (e.type === 'pointerup' || e.type === 'pointercancel') { dial.current = null; return; } if (dial.current !== e.pointerId) return; const b = e.currentTarget.getBoundingClientRect(), v = ((e.clientX - b.left) / b.width) * 2 - 1; g.setFace(Math.abs(v) < 0.05 ? 0 : v * 1.06 * FACE_MAX); draw(); };

  const play = screen === 'play', C = g.c, s = g.save, know = g.reading || g.phase === 'bowl', R = realShot(g.shot, g.face, g.type), next = g.index + 1, small = innerWidth < 760;
  return <div className="game" onPointerDown={pd} onPointerMove={pm} onPointerUp={pu} onPointerCancel={pu} onContextMenu={(e) => e.preventDefault()}>
    <Canvas flat shadows={{ type: THREE.PCFSoftShadowMap }} dpr={STILL ? 1 : [1, touch ? 1.6 : 2]} frameloop={STILL ? 'never' : 'always'} camera={{ fov: 45, near: 0.1, far: 3200, position: [0.5, 2.4, 13] }} gl={{ antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: STILL }}>
      <Scaler /><Brain g={g} paused={paused} /><Turn g={g} mouse={mouse} keys={keys} draw={draw} /><Light g={g} shadow={touch || small ? 2048 : 4096} still={STILL} /><Cam g={g} calm={calm} /><primitive object={ground} /><Bowler g={g} attack={attack} /><Stumps g={g} /><Kids g={g} fielders={fielders} /><Hero g={g} hero={hero} /><Ball g={g} /><Drones g={g} /><Targets g={g} /><PitchMark g={g} /><Aim g={g} /><Bits g={g} /><LitDriver /><Finish g={g} calm={calm} />
    </Canvas>
    {lines && !calm && <div className="speed" />}{play && g.tense && <div className="edge" />}
    {play && <>
      <div className="top"><div className="need">{g.free ? <><b>{g.score}</b><span>runs in the nets, best six {s.best} m</span></> : <><b key={g.need}>{g.need}</b><span>off</span><b>{g.ballsLeft}</b></>}</div>
        <button className="ico" id="pause" aria-label="Pause" onPointerDown={(e) => e.stopPropagation()} onClick={() => setPaused(true)}><i /><i /></button></div>
      {!g.free && <ol className="balls" aria-label="Balls">{Array.from({ length: C.balls }, (_, i) => { const x = g.log[i]; return <li key={i} className={x === undefined ? '' : x === 'W' ? 'w' : +x >= 20 ? 'd' : +x >= 6 ? 's' : +x >= 4 ? 'f' : 'r'}>{x}</li>; })}</ol>}
      <div className="chips">{g.double && <span className="egg">Golden egg: next runs ×2</span>}{!g.free && C.outs && <span>{g.lives ? '1 dropped catch left' : 'No second chance'}</span>}</div>
      {(g.phase === 'ready' || g.phase === 'bowl') && <div className="opponent" style={{borderColor:g.opponent.colour}}>
        <img src={modelURL('academy-'+g.bowler+'.png')} alt="" width={64} height={64}/>
        <strong style={{color:g.opponent.colour}}>{g.opponent.name} <small>{g.opponent.style}</small></strong>
        <span>{g.bowlingHint}</span>
      </div>}
      {(g.phase === 'ready' || g.phase === 'bowl') && <div className={'call ' + (know && C.help ? R.fit : 'plain')}><b style={{ color: know ? BALLS[g.type].col : '#fff8ec' }}>{know ? BALLS[g.type].label : 'Ready'}</b><span>{know || g.shot !== 'pull' ? R.name : 'Pull Thunder'}, {AREA(shotAz(g.shot, g.face))}</span></div>}
      {s.games === 0 && !g.free && (g.phase === 'ready' || g.phase === 'bowl') && LESSON(touch, C.balls - g.ballsLeft) && <p className="hint">{LESSON(touch, C.balls - g.ballsLeft)}</p>}
      {touch && <div className="dial" id="dial" onPointerDown={turn} onPointerMove={turn} onPointerUp={turn} onPointerCancel={turn} role="slider" aria-label="Direction" aria-valuemin={-FACE_MAX} aria-valuemax={FACE_MAX} aria-valuenow={Math.round(g.face)}><span>Left</span><span>Straight</span><span>Right</span><i style={{ left: 50 + (g.face / FACE_MAX) * 47 + '%' }} /></div>}
      {mark && <div className="mark" key={mark.n}><div><i style={{ width: Math.min(100, mark.w[1] / 2.2) + '%' }} /><i className="p" style={{ width: Math.min(100, mark.w[0] / 2.2) + '%' }} /><em style={{ left: 50 + Math.max(-48, Math.min(48, mark.e / 4.4)) + '%' }} /></div><span>{Math.abs(mark.e) < 12 ? 'Dead on' : `${Math.abs(Math.round(mark.e))} ms ${mark.e < 0 ? 'early' : 'late'}`}</span></div>}
      {g.zone && (g.phase === 'ready' || g.phase === 'bowl') && <p className="zone">Finisher zone, bigger sweet spot</p>}
      <div className="shots" role="group" aria-label="Shots" onPointerDown={(e) => e.stopPropagation()}>{g.shots.map((x, i) => <button key={x} id={'shot-' + x} aria-pressed={g.shot === x} className={know && x !== 'run' && SHOTS[x].best.includes(g.type) ? 'fit' : ''} onPointerDown={() => { g.setShot(x); draw(); }}><svg viewBox="0 0 24 24"><path d={ICON[x]} /></svg><b>{SHOTS[x].name}</b><span>{touch || small ? '' : i + 1}</span></button>)}</div>
    </>}
    {pop && (play || screen === 'won') && <div className={'pop ' + pop.cls} key={pop.id}><b style={['six', 'last', 'out', 'fun'].includes(pop.cls) ? { fontSize: `min(${pop.cls === 'six' || pop.cls === 'fun' ? 130 : 110}px, ${138 / pop.big.length}vw, 34vh)` } : undefined}>{pop.big}</b>{pop.small && <span>{pop.small}</span>}</div>}

    {screen === 'title' && <section className="title">
      <h1 aria-label="Mr. Finisher">
        <span className="issue">Mr.<svg className="logoBall" aria-hidden="true" viewBox="0 0 250 90">
          <path fill="#ffbc18" d="M0 52L175 19L177 71L24 79L111 61Z"/>
          <path fill="#fff8df" d="M8 39L151 8L136 21ZM79 50L170 28L163 44Z"/>
          <g transform="translate(183,44) rotate(29)" stroke="#17152f">
            <circle r="38" fill="#fa5036" strokeWidth="9"/>
            <path d="M-30 16Q-4 28 21 10Q31 2 33-7A34 34 0 0 1-30 16" fill="#ad1d44" stroke="none"/>
            <path d="M-4-34Q-26 2-3 34M3-34Q-19 2 4 34" fill="none" stroke="#fff7db" strokeDasharray="5 2" strokeWidth="4"/>
            <path d="M10-24Q23-20 24-9L17-15Z" fill="white" stroke="none"/>
          </g>
        </svg></span>
        <span className="finalist">Finisher</span>
        <span className="cup">School Cup</span>
      </h1>
      <p className="ver">Four bowlers. Seven chases.</p>
      <div className="row"><button className="go" id="start" onClick={() => (s.games ? openMap() : story(0))}>{s.games ? 'Continue' : 'Play'}</button><button id="nets" onClick={() => go(-1)}>Free nets</button></div>{s.sixes > 0 && <p className="stat">{s.sixes} sixes so far, longest {s.best} m{s.windows ? `, ${s.windows} windows broken` : ''}</p>}</section>}
    {screen === 'map' && <section className="sheet"><header><h2>The journey</h2><button id="back" onClick={() => { sfx.tap(); setScreen('title'); }}>Close</button></header><div className="scroll">
      <h3>School <small>{s.stars.reduce((a, b) => a + (b || 0), 0)} of {CHASES.length * 3} stars</small></h3>
      <ol className="list">{CHASES.map((c, i) => <li key={i}><button id={'chase-' + i} disabled={i > s.chase} onClick={() => story(i)}><b>{c.title}</b><span>{i > s.chase ? 'Win the one before this' : `${c.need} off ${c.balls}`}</span><Stars n={s.stars[i] || 0} /></button></li>)}</ol>
      <h3>After school</h3><ol className="list soon">{STAGES.slice(1).map(([a, b]) => <li key={a}><div><b>{a}</b><span>{b}</span><em>Not built yet</em></div></li>)}</ol></div></section>}
    {screen === 'story' && <section className="card"><p>{CHASES[pick].story}</p><h2>{CHASES[pick].need} off {CHASES[pick].balls}</h2>{CHASES[pick].unlock && pick >= 1 && s.shots.includes(CHASES[pick].unlock!) && <p className="new"><svg viewBox="0 0 24 24"><path d={ICON[CHASES[pick].unlock!]} /></svg><span><b>{SHOTS[CHASES[pick].unlock!].name}</b>{SHOTS[CHASES[pick].unlock!].tip}</span></p>}<p className="fine">{CHASES[pick].outs ? 'Get out and it’s over.' : 'You can’t get out in this one.'}{CHASES[pick].drones.length ? ' Banners, kites and visitors on the ground all give runs.' : ''}</p>{pick === 0 && <p className="fine">{touch ? 'Slide your thumb to choose the direction. Tap to swing.' : 'Mouse turns the batter. 1 and 2, or the mouse wheel, choose the shot. Space swings.'}</p>}<div className="row"><button className="go" id="bat" onClick={() => go(pick)}>Walk in to bat</button><button onClick={openMap}>Journey</button></div></section>}
    {screen === 'won' && <section className="card end"><h2>You finished it</h2><Stars n={end.stars || 1} big /><p>{g.ballsLeft ? `${g.ballsLeft} ball${g.ballsLeft > 1 ? 's' : ''} to spare` : 'Off the very last ball'}. {g.sixesNow} six{g.sixesNow === 1 ? '' : 'es'}{g.droneHits ? `, ${g.droneHits} target${g.droneHits > 1 ? 's' : ''}` : ''}.</p>{end.unlock && <p className="new"><svg viewBox="0 0 24 24"><path d={ICON[end.unlock as ShotId]} /></svg><span><b>New shot: {SHOTS[end.unlock as ShotId].name}</b>{SHOTS[end.unlock as ShotId].tip}</span></p>}{g.index === CHASES.length - 1 && <p>School Cup champion. The street outside has heard about you.</p>}<div className="row">{CHASES[next] && <button className="go" id="next" onClick={() => story(next)}>Next chase</button>}<button id="again" onClick={() => go(g.index)}>Again</button><button onClick={openMap}>Journey</button></div></section>}
    {screen === 'lost' && <section className="card end"><h2>{end.need} short</h2><p>{end.out ? end.why || 'Out. It happens to every finisher.' : 'So close. The bowlers got away with it.'}</p><div className="row"><button className="go" id="retry" onClick={() => go(g.index)}>Try again</button><button onClick={openMap}>Journey</button></div></section>}
    {paused && <section className="card pause" onPointerDown={(e) => e.stopPropagation()}><h2>Paused</h2><div className="row"><button className="go" id="resume" onClick={() => { sound.wake(); setPaused(false); }}>Resume</button><button id="quit" onClick={() => { setPaused(false); openMap(); }}>Leave</button></div><label><input type="checkbox" id="opt-auto" checked={auto} onChange={(e) => { setAuto(e.target.checked); setPref('auto', e.target.checked); }} />Easy mode: pick the right shot for me</label><label><input type="checkbox" id="opt-mute" checked={quiet} onChange={(e) => { setQuiet(e.target.checked); setPref('mute', e.target.checked); }} />Mute sound</label><label><input type="checkbox" id="opt-calm" checked={calm} onChange={(e) => { setCalm(e.target.checked); setPref('calm', e.target.checked); }} />Less shaking and slow motion camera</label>{!touch && <p className="fine">Mouse, or A and D: turn. W: face straight. 1 to 5, Q and E, or the mouse wheel: choose shot. Space or click: swing. Whirlwind: hold, then let go.</p>}</section>}
  </div>;
}
const Stars = ({ n, big }: { n: number; big?: boolean }) => <span className={'stars' + (big ? ' big' : '')} aria-label={`${n} of 3 stars`}>{[0, 1, 2].map((i) => <svg key={i} viewBox="0 0 24 24" className={i < n ? 'on' : ''}><path d="M12 2l3 6.6 7.2.8-5.3 4.9 1.4 7.1L12 17.9 5.700 21.400l1.400-7.100L1.800 9.400 9 8.600z" /></svg>)}</span>;
/** Desktop: the batter faces the spot under your mouse. A and D turn him too. */
function Turn({ g, mouse, keys, draw }: { g: Game; mouse: React.RefObject<{ x: number; y: number } | null>; keys: React.RefObject<Set<string>>; draw: () => void }) {
  const v = useMemo(() => ({ r: new THREE.Raycaster(), n: new THREE.Vector2(), p: new THREE.Vector3(), last: 0 }), []);
  useFrame(({ camera, size }, dt) => {
    if (g.swing >= 0 || (g.phase !== 'ready' && g.phase !== 'bowl')) return; const k = keys.current, l = k.has('KeyA') || k.has('ArrowLeft'), r = k.has('KeyD') || k.has('ArrowRight');
    if (l !== r) { mouse.current = null; g.setFace(g.face + (r ? 1 : -1) * 125 * Math.min(0.05, dt)); }
    else if (mouse.current) { const x = (mouse.current.x / size.width) * 2 - 1, y = 1 - (mouse.current.y / size.height) * 2, a = Math.abs(x); let want: number;
      if (g.shot === 'scoop') want = x * FACE_MAX * 1.1; else { v.r.setFromCamera(v.n.set(Math.max(-0.8, Math.min(0.8, x)), y), camera); const o = v.r.ray.origin, d = v.r.ray.direction; let t = d.y < -0.01 ? -o.y / d.y : 60; t = Math.min(t, 60); v.p.copy(o).addScaledVector(d, t); if (HIT_Z - v.p.z < 5) { const q = 5 / Math.max(0.2, -d.z); v.p.copy(o).addScaledVector(d, (o.z - HIT_Z) / Math.max(0.2, -d.z) + q); } want = Math.atan2(v.p.x, HIT_Z - v.p.z) * 57.3; if (a > 0.8) want += Math.sign(x) * ((a - 0.8) / 0.2) ** 1.2 * 75; }
      g.setFace(g.face + (want - g.face) * Math.min(1, dt * 16)); }
    if (Math.abs(g.face - v.last) > 1.5) { v.last = g.face; draw(); }
  }, -8);
  return null;
}
function Scaler() { const { setDpr, gl } = useThree(), v = useRef(1); return STILL ? null : <PerformanceMonitor onDecline={() => { v.current = Math.max(0.55, v.current - 0.13); setDpr(Math.min(devicePixelRatio, 2) * v.current); void gl; }} flipflops={5} />; }
/** Runs the rules on the real clock. While paused, the clock stands still. */
function Brain({ g, paused }: { g: Game; paused: boolean }) {
  const st = useThree(), off = useRef(0), at = useRef(0);
  useEffect(() => { document.getElementById('boot')?.remove(); (window as any).__mf = { g, advance: st.advance, gl: st.gl, get scene() { return st.get().scene; }, get camera() { return st.get().camera; } }; }, []);
  useEffect(() => { if (paused) at.current = performance.now(); else if (at.current) { off.current += performance.now() - at.current; at.current = 0; g.redo(); } }, [paused]);
  useMemo(() => { const d = g.down.bind(g), u = g.up.bind(g); g.down = (t) => d(STILL ? t : t - off.current); g.up = (t) => u(STILL ? t : t - off.current); }, [g]);
  useFrame(() => { if (paused) return; const now = STILL ? (window as any).__now || 0 : performance.now() - off.current; g.update(now); }, -10);
  return null;
}

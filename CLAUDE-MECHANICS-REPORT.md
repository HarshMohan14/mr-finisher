# Mr. Finisher | Claude Code mechanics handback

These are mechanics and input changes only. Codex's `src/game/sound.ts` and `src/lib/textures.ts` are byte-identical to the handoff (SHA-256 verified). `bannerTexture(big, bg, fg)` and the sound, sfx and mood exports are untouched. Scoring values, the 60 ms LEAD, the five shots, seven chases, saves, camera rig and humour are kept.

## Changed files (complete files, original paths)

| File | Change |
| --- | --- |
| src/game/game.ts | Shot fit and timing are independent. Bowlers adapt to what you play. Lengths, line, pace and movement vary within legal limits. Banners move to side lanes with per-banner sizes. Banner collision uses the exact plane crossing. Catches are worked out before the first bounce, with dives and jumps. Regular catches now use the dropped-catch life. `fielderAt` handles fielder movement. |
| src/view/School.tsx | The chasing fielder reacts, sprints, then reaches, dives or jumps, so the hands meet the ball at the catch. |
| src/view/Action.tsx | Banner cloth, bar and rotors follow each banner's size. The hero camera framing is only used for a right-fit hit. |
| src/view/Targets.tsx | The pitch mark uses the chosen bounce (`g.bounce`). |
| src/App.tsx | Mouse wheel and trackpad cycle shots. Help text mentions the wheel. After a soft hit the HUD explains the bad match ("TIMED, BUT SOFT", plus why on fours, runs, catches and the lost screen). |
| src/game/wheel.ts (new) | Pure wheel-gesture stepper: one notch or one swipe is one step, and momentum tails are ignored. |
| tests/academy_rules.mjs | Checks the chosen bounce instead of the fixed one, as the handoff asks. No assertion was removed. Added: legal length range, yorker still full, and the turn direction matches the hint. Swing is checked in its chosen direction. |
| tests/mechanics_rules.mjs (new) | 83,959 checks. See below. |
| tests/mechanics_sim.mjs (new) | Seeded balance simulation. |

## Findings verified against the source

- The drones were worth **+20 and +30**, not +30 and +50. Values are unchanged.
- Old banners measured 6.2 × 3.9 and swept through the straight lane (az 3 ± 9, −7 ± 10, 7 ± 9.5). Perfect hits within 5.5–7° locked onto them. As a result, a centred Straight Slam took about 2 banners per final.
- `midY` ignored per-banner height. It now uses `bannerSize(o)`.
- Whirlwind in the final: an okay fit still cleared the rope with +14 power and could lock onto banners.
- Low aerial drives (elevation under 15°) were fielded in the air as ground balls and could never be caught.
- Regular catches ignored the "one dropped catch" life, which only applied to top edges and stumps.

## What changed in play

1. **Banners.** Learning banner 5.4 × 3.4 (chase 1). +20 banners 4.6 × 2.9. +30 banners 3.8 × 2.4. They fly in side lanes whose inner edge always stays at least 7° from straight. Sides and heights vary by chase, and the test keeps them clear of the HUD at 1200×700, 1366×768 and 1920×1080. Aim help now needs a perfect, right-fit shot within 0.55 × the old angle (about 3–3.9°). The collision rectangle is the rendered rectangle.
2. **Fit.** A right shot keeps its old power, plus the bonus and banner help. An okay shot carries 74–90% of the distance to the rope (perfect timing) at a flatter angle. It gets no bonus, no PERFECT pop, no slow motion and no hero camera, and it can be caught. A wrong shot gets a top edge, or a low 15 m drive on perfect timing, which can now be caught.
3. **Bowlers.** If one shot fills 3 of your last 4, they bowl more of what it is worst against. This is stronger in later chases (tactics 0.3 → 1.0). Late swings bring more fast balls and yorkers, early swings more slow balls, and runs of three of a kind are rare. The line follows your aim. Length varies within ±0.22–0.45 m and pace within ±2.5%. Swing, seam and spin move both ways, and the hint says which way. Toofan bowls pace, bouncers and some yorkers. Cutter bowls seam, yorkers and some bouncers. Jalebi bowls spin, and Hawa only swing. The free-nets showcase (short Toofan, good Hawa, yorker Cutter, slow Jalebi) is unchanged. Only earlier committed shots are read, never the live swing.
4. **Wheel.** Scrolling cycles unlocked shots and wraps both ways (it reuses `Game.cycle`). It only acts in unpaused ready/bowl before the swing, and never while Whirlwind is held. Ctrl+wheel is left for zoom, the page doesn't scroll during play, menus scroll normally, and the listener is cleaned up.
5. **Catches.** Fielders react in 0.32 s, sprint at 6.8 m/s and reach 0.5 m standing, 1.7 m diving (under 1.35 m) or jumping to 2.35 m. The cheapest reachable catch before the first bounce, the rope or any target is chosen. A drop with a life left costs the life and the ball falls to the ground. There are no catches in no-out chases or nets, after the bounce, or above jumping reach.

## Test results (Windows, Node 24.15.0)

- `npm run typecheck`: pass. `npm run build`: pass. `node tests/academy_rules.mjs`: PASS (7 chases + nets, trajectory, pause, bounce, 60 ms contact).
- `node tests/mechanics_rules.mjs`: PASS, 83,959 checks. Coverage:
  - Lane sweeps over 120 s, banners never overlapping, HUD clearance at 3 sizes, on screen when aimed at.
  - Hit rectangle vs rendered rectangle on a moving, bobbing banner.
  - A centred perfect Slam never hits a banner (chases 4–6). Deliberate aim hits ≥ 90%, aiming past the edge hits ≤ 10%, an okay-fit shot gets no steering, and a banner is gone after it scores.
  - Doubling on sixes and banners.
  - Okay perfects never clear the rope, and right perfects do (≥ 11/12).
  - Tactics, legal ranges, both-way movement and hints. Nets showcase. Redo replays the same ball.
  - Deep catches with hands within 0.05 m of the ball and no speed above sprint. Low drives caught. Out-of-reach, sixes and grounded balls not caught. Drops, skied catches, a life consumed. Wheel sequences.
- Old vs new: 12 chest-high drives straight at the mid-wicket fielder were all fielded as runs before. All 12 are caught now.
- `node tools/academy_offline.mjs`: the offline HTML builds (43 assets).

### Seeded win rates (200 seeds per row, seed = 7919·s + chase, `node tests/mechanics_sim.mjs 200 0,1,2,3,4,5,6`)

Timing spread is the standard deviation from perfect: 0 (perfect), 30 ms and 55 ms (roughly human). "Mixed" plays the right owned shot for each ball. "Aim" points at the nearest banner where the shot fits, otherwise centre.

| Strategy | Final 70/12 before (0 / 22 ms) | Final after (0 / 30 / 55 ms) | Chase 6 62/12 after (0 / 30 / 55 ms) |
| --- | --- | --- | --- |
| Whirlwind only, centred | 100 / 98% | 0 / 0 / 0% | 0 / 1 / 0% |
| Whirlwind only, banner aim | 100 / 98% | 5 / 4 / 1% | 32 / 27 / 13% |
| Straight Slam only, centred | 100 / 98% | 0 / 0 / 0% | 0 / 0 / 0% |
| Mixed, centred | 100 / 100% | 100 / 100 / 72% | 100 / 100 / 80% |
| Mixed, banner aim | 100 / 100% | 99 / 99 / 83% | 100 / 100 / 94% |

"Chase 6" in the table is "The impossible over", internal index 5. It's Whirlwind's showcase chase, which is why Whirlwind with banner aim still wins some of them. Early chases stay fair: mixed play wins 98–100% in chases 1–4 (internal 0–3) at every timing spread. Full tables are in the simulation output.

## Not verified here

- The Playwright browser test (`tests/academy_play.py`) and screenshots: Python Playwright and Chromium aren't installed, and I was asked not to install them. The 60 ms contact, the four handoffs and the five controls are covered by the rules tests. Bat-to-ball contact in the renderer is not: the line range is kept within ±0.22, where Hero's reach clamp applies.
- A physical wheel or trackpad on Windows, listening for audio overlap, and how the new dive and jump poses look on the rig. These need a manual play session (`npm run dev`).
- The offline HTML was built but not opened in a browser.

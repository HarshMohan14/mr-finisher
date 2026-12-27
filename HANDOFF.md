# Mr. Finisher: handoff

Read this whole file before changing anything. Then look at `previews/` and `references/`.

## 1. What the game is
A casual anime-style 3D cricket game for the browser, desktop first. The player **only bats**. A school kid grows from gully player to the ultimate finisher. You come in at the end with a chase such as 32 off 12 and finish it. Hitting sixes must feel fantastic. It is casual, not technical.

Tech: Vite 7, React 19, TypeScript, three.js 0.180, @react-three/fiber 9.

## 2. Where it stands
| Part | State |
|---|---|
| Playable game (7 chases, free nets, sound, menus) | **Works.** Old simple graphics, old bowling machine, 5 shots |
| New school ground (`src/art/env.ts`) | Built, the owner approved its look. **Not in the game yet** |
| New hero and 4 bowlers (models, shaders, rig) | Built and rendering. **Not in the game yet**, the owner has not reviewed them |
| Bowler logic, run-ups, swing animations for the new rig | **Not started** |
| 12 new shots | Named and mapped (section 6). **Not coded** |
| Next stage (gully in the evening) | Idea only |

The main job now: put the new art and the four bowlers into the playable game.

## 3. Run it
```
npm install
npm run dev
```
- `http://localhost:5173/` = the playable game
- `http://localhost:5173/design.html` = new characters in the new ground
- `design.html?shot=` one of `stage`, `face`, `heads`, `body`, `pose`, `four`, `env`
- `npm run typecheck`, `npm run build`

Game controls: mouse turns the batter (or A/D, arrows), number keys, Q/E or W pick a shot, Space or click swings, P or Esc pauses.

## 4. File map
| File | What it holds |
|---|---|
| `src/game/game.ts` | **All rules, no graphics.** `CHASES`, `SHOTS`, `BALLS`, `realShot()` (card + direction + ball = real shot, right / okay / wrong), `GROUND` (funny targets), `fly()` ball physics, `Game` class |
| `src/game/sound.ts` | All sounds, made in code |
| `src/App.tsx` | Screens, controls, HUD |
| `src/view/Hero.tsx` | OLD hero and his swing poses (`SETS`). To be replaced |
| `src/view/School.tsx`, `Sky.tsx` | OLD ground, machine, fielders. To be replaced |
| `src/view/Action.tsx` | Ball, drone banners, confetti, light, cameras. Keep |
| `src/view/Targets.tsx` | Hen, dog, kulfi cart, tiffin tower, pigeons, pitch mark, aim arrow. Keep |
| `src/art/mat.ts` | NEW materials: skin, cloth, hair, leather, metal, eye, wood. Two-tone anime light plus sky reflections, rim light, fabric weave. `ENV` = reflection colours |
| `src/art/cel.ts` | NEW toon material for the ground, `inkLine()` outlines, `LIGHT` = shared sun, rim and haze |
| `src/art/char2.ts` | NEW rig. `Char2.load(name, colours, facePaint)` then `pose(Pose2, time)` |
| `src/art/gear.ts` | NEW bat, ball, `twoHands()`, `placeBat()` |
| `src/art/env.ts` | NEW ground: `buildEnv(grassPatches, bladeCount)` |
| `src/art/design.ts` | Preview scenes. Also `KIT` (each bowler's colours) and `POSES` (one delivery pose per bowler) |
| `public/models/` | Built models (`.json` + `.bin`) and baked cloth textures (`_n` = normals, `_d` = creases, ink lines, second colour) |
| `tools/` | Python that builds the characters. Only needed to change a body, face, hair or outfit |

## 5. Rules of the code
- Metres. The bowler is at z = -10, the batter at z = +7.5, and y is up. The ball meets the bat at `HIT_Z = 7.4`. Direction 0 = straight, minus = leg side, plus = off side. The rope is at 46 m.
- The swing must meet the ball 60 ms after the key press (`LEAD`). Any new animation must keep this, or the timing feels wrong.
- `Pose2`: hips position and rotation, chest and head rotation, hand targets `gripL/gripR`, foot targets `footL/footR`, elbow and knee directions, foot angles, `curlL/curlR`, `wind`. The rig solves arms and legs from these. Animate by blending poses over time.
- Hero and bowlers share one skeleton, so any pose works on all five.
- Names: `fast` = Toofan, `swing` = Hawa, `seam` = Cutter, `spin` = Jalebi.
- Materials need the `aux` vertex attribute. Use `prep(geometry)` from `gear.ts` on hand-made shapes.
- `window.__mf` exposes the running game for tests. `?still` stops its clock.

## 6. What to build next, in order
1. **New ground in the game.** Replace `School` and `Sky` with `buildEnv()`. Keep the score, targets and cameras working.
2. **New hero.** Replace `Hero` with `Char2`. Rebuild the swings as `Pose2` keyframes: stance, backlift, contact, follow-through. Check feet do not slide.
3. **Four bowlers instead of the machine.** Each needs a run-up, a delivery stride and a follow-through, with the ball leaving the hand at release. Keep them easy to read:
   - Toofan, fast: quickest ball. Short ones rise to the chest
   - Hawa, swing: the ball bends in the air
   - Cutter, seam: goes straight, then changes direction off the pitch
   - Jalebi, spin: slow and loopy, then turns
   Tell the player who is bowling and give a clear hint. The movement in the air must never cheat the timing.
4. **12 shots, 5 carried per match.** Angle in brackets:
   Tuk Tuk (22, soft push for 1 or 2), Rocket Road (0, straight), Makhan Drive (44, cover), Kulhadi Cut (88, square), Ulta Jhadoo (108, reverse sweep), Patang Cut (128, over third man), Chammach (180, over the keeper), Peeche Patakha (-140, fine leg), Jhadoo Sweep (-100, on one knee), Garden Gate (-68, short balls), Kalai Flick (-40, wrists), Pankha (-18, full spin, yorkers).
   The owner has not confirmed these names. Old names like "Pull Thunder" confused him.
5. **Fielders.** `python3 tools/build_characters.py fastL` and so on makes a lighter version (about 55,000 triangles, not checked by eye).
6. **Next stage:** a gully in the evening.

## 7. Known problems
- Hero is about 260,000 triangles, bowlers about 115,000 to 135,000 each. Fine for close-ups, heavy for a weak laptop. No level-of-detail switching yet.
- From behind in the game view the hero looks dark and his outlines look heavy. The light needs tuning for that camera.
- Hero: the shirt wrinkles look messy under the arm when it is raised high. Mouth has one expression only.
- Bowlers: the jersey below the chest is too smooth, with a visible change where it hangs over the trousers. Toofan's front hair has some boxy strands. Fringes look a bit even.
- The hero's tie has bones `tie1` to `tie3`, but nothing moves them yet.
- New shaders were tested only with a software renderer. **Real graphics card speed, phones and sound were never tested.**

## 8. The owner's wishes
- Polished anime look like `references/`. Not childish, flat or "AI looking".
- Good shaders, reflections and detailed characters. Small details matter to him.
- Clear, relevant shot names, and more directions to hit.
- Wrong shot for the ball = you can get out. Funny Indian targets. A small timer and a pitch marker.
- Desktop browser first, no mobile app for now.
- Show him a picture of a new look before building on it. Explain in simple English.

## 9. Do not
- Use MS Dhoni or any real player, team, brand, IPL or ICC name.
- Show an animal being hurt. The ball only hits the prop (basket, sign, umbrella).
- Change `win`, `travel` or `read` in `CHASES` without testing. In simulations a new player won the final about 25% of the time and a casual one about 60%.

## 10. Rebuilding characters (optional)
Needs Python 3.13 and `pip install bpy==5.3.1 scipy scikit-image opencv-python-headless`. From the project folder: `python3 tools/build_characters.py hero` (or `fast swing seam spin`). Looks are in `LOOK`, clothes in `cloth.py` and `wear.py`, hair in `parts.py`. Cloth results are kept in `tools/cache/`. A new body size takes about 2 minutes.

`tests/render_scene.py` and `tests/auto_play.py` use Playwright to take screenshots and play balls. They need the dev server (5173) or `vite preview --port 4175`.

## 11. Licences
- Body shape data in `tools/assets/` comes from MakeHuman and is CC0 (free for commercial use). Do not add MakeHuman's own program code: it is AGPL.
- `cloudA/B/C.png` were cut from the owner's reference pictures. The font is Baloo 2 (Open Font License).

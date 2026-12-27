# Mr. Finisher | Claude Code mechanics handoff

## First instruction for Claude Code

Continue the existing game in this folder. Own gameplay mechanics, catch animations, target geometry and wheel input. Codex owns audio and the printed banner artwork. Keep the five shots, seven chases, school characters, saves, camera, 60 ms contact and original humour intact. Read ACADEMY.md and HANDOFF.md, then inspect the live code. HANDOFF.md predates integration of the school and characters. Do not repeat its old migration. Work locally and return full changed files and a test report for integration.

## Windows starting point

Use **Mr-Finisher-Windows-Source.zip**. Ignore the old mr-finisher-export.zip in Downloads. The new archive contains a top-level mr-finisher folder and this brief. In PowerShell, from any directory, use the following once. It creates a fresh timestamped working folder, leaving existing work untouched.

~~~powershell
$zip = Join-Path $HOME 'Downloads\Mr-Finisher-Windows-Source.zip'
$dest = Join-Path $HOME ("MrFinisher-Claude-" + (Get-Date -Format 'yyyyMMdd-HHmmss'))
Expand-Archive -LiteralPath $zip -DestinationPath $dest
Set-Location (Join-Path $dest 'mr-finisher')
(Get-Location).Path
node --version
npm.cmd ci
npm.cmd run typecheck
npm.cmd run build
node tests/academy_rules.mjs
claude "Read CLAUDE-HANDOFF.md and implement the mechanics and input tasks only. Keep the design files untouched. Verify and return full changed files."
~~~

The printed path is the exact Windows project root. For a fixed path instead, use an empty folder such as $HOME\MrFinisher-Claude for $dest. If Downloads is redirected, set $zip to the actual downloaded file. Use Node 22.12+ or a current Node 24 release, npm, and installed Claude Code CLI. No Blender or cloud credentials are needed to play or edit mechanics. Run npm.cmd run dev in another PowerShell window from the project root. Open the printed URL, usually http://localhost:5173. The local origin has its own save. Free nets exposes all five shots.

Original Codex source root on Linux is /workspace/scratch/4e1ac1c0569c/handoff/mr-finisher. This path is not mounted in Windows. The private reference build is https://mr-finisher-school-cup.akhilp.chatgpt.site/ . The hosted repo contains compiled web output. Edit the source ZIP on Windows. No live sync exists between the copies.

## Baseline and division of work

This snapshot includes the new Codex audio mix and printed banner art on top of the refined School Cup release. Mechanics are unchanged. It includes source, lockfile, public models, textures, original Blender reference, design preview, source tools, tests, previews and references. Dependencies and generated builds are intentionally omitted. The previous release passed typecheck, build, rules simulations for all chases and nets, and the browser smoke test for all five shots and four deliveries. The clean overlay produced the same offline HTML. Codex changed only src/game/sound.ts and src/lib/textures.ts. Both design steps passed typecheck, build, the seven chase rules test and the separate Chromium offline test for 60 ms contact across five shots and four bowlers. A Web Audio render measured silence at idle and mute, with the win effect decaying below the test threshold in 0.70 seconds. No new gameplay or input fix has been implemented or tested yet.

- Claude owns src/game/game.ts, src/App.tsx, src/view/Action.tsx, School.tsx, Targets.tsx, Bowler.tsx, Hero.tsx as needed, and mechanics tests. Change only what the tasks require. Keep scoring, timings, matching and catch decisions in game.ts.
- Codex owns src/game/sound.ts and src/lib/textures.ts. Leave these two files untouched. Preserve the sound, sfx and mood exports and the bannerTexture(big, bg, fg) signature. Codex removed continuous background loops, shortened celebrations and simplified target art for readability at smaller sizes. Claude owns physical size, hit area, movement, aim assistance and positions.
- Do not deploy from the parallel copy or overwrite the other branch. Return a ZIP rooted at the project folder with complete changed files at their original relative paths, any new tests, and a list of changes. Exclude node_modules, dist, local saves, tokens and unchanged art. Both design files are included here. The separate design patch is only for people who already began working from Mr-Finisher-Claude-Source.zip. Build and test the merged game.

## Game and architecture

Desktop casual batting-only anime cricket. Win seven short school chases by clearing the rope and hitting fictional targets. Final is 70 from 12. No brands, real teams or players. Animals remain unharmed, only their props are struck. Maintain offline play and quick retries. Controls include mouse aim, A/D, W to reset, 1–5, Q/E, click or Space to hit, hold then release Whirlwind, P/Escape to pause. Preserve touch and easy mode.

- Vite, React, TypeScript, Three.js and React Three Fiber. index.html and src/main.tsx load the game. design.html and src/art/design.ts are the art studio only. src/App.tsx manages input, menus, HUD, sound events and the Brain game clock. localStorage uses mr-finisher-v2 and mf2- preferences.
- src/game/game.ts has Game, CHASES, NETS, SHOTS, BALLS, BOWLERS, realShot, shotAz, dronePos, fly and skied. Phases run ready, bowl, stop, flight, after, then another delivery or won/lost. Inputs are timestamped in milliseconds. LEAD is 60 ms after press or Whirlwind release. Flight integrates at 1/120 s. The striker is at z 7.4, negative angles to leg, straight 0, boundary radius 46.
- src/view/Bowler.tsx handles the overarm release, Hero.tsx aligns the bat and hands. Action.tsx draws the live ball, timing rings, drones, particles and camera. Targets.tsx paints pitch marks and props. School.tsx drives the seven fielders and stumps. Finish.tsx and src/art are rendering code. Reuse the existing rigs and shader pipeline. public/models has all runtime assets.

## Requested changes and specific findings

1. Make high-value targets smaller and move them out of the straight lane. The user described +30 and +50. This snapshot actually spawns +20 and +30 drones. The 50 in the semi-final is the chase total. Verify before changing any reward. Preserve values unless explicitly requested. In CHASES and NETS the sine sweeps intersect straight and can overlap. BANNER measures 6.2 by 3.9 world units. Use separated side lanes, reachable through deliberate aiming. Vary side, height or movement without putting them behind HUD elements. Update cloth, support bar, drone offsets, midY and fly collision dimensions together. The generic o.w/o.hh overrides currently affect collision but midY still uses BANNER.h. In Game.resolve perfect shots can lock onto future positions within 5.5–7 degrees, then automatically solve azimuth, elevation and speed. Narrow that help, require appropriate shot fit and verify near misses. Never make a centred Straight Slam a reliable bonus. Keep early learning fair.
2. Stop one-shot wins. The user beat the 70-off-12 final with Whirlwind alone. realShot currently gives it okay on good and fast, right on yorker and slow, wrong on short. Even okay perfects land beyond the rope, get the +14 power bonus and can lock targets. Wrong perfects use a low, catch-disabled flight. Make timing and shot suitability independent. Reward a well-read ball, keep off-length shots playable but less powerful and risky. Avoid invisible score caps or arbitrary forced losses. Keep Quick Run useful. Preserve the intended good/Slam, short/Pull, fast/Scoop, yorker/Whirlwind, slow/sweep or Whirlwind relationships and legitimate directional alternatives. Allow for locked shots in earlier levels. Ensure the HUD explains a bad match. Do not show PERFECT power on a mishit.
3. Improve bowler tactics. deal currently samples six independent weighted choices and next maps types to bowlers. Repeats can cluster. Line varies by only ±0.15 and seam/spin kick and swing have fixed signs. Vary legal length, pace, line and turn based on previous committed shots or aim. No reading the current input after release. Keep Toofan fast, Hawa swing, Cutter seam and Jalebi spin distinct. Preserve the first four free-net showcase deliveries. Keep bounceU, ballAt, the visible marker, release coordinates, bat contact, hints and pause/replay in agreement. If length varies, update tests to check the actual chosen bounce. Do not remove assertions.
4. Add wheel cycling over unlocked shots, wrapping both directions. Reuse Game.cycle and setShot. Support conventional wheels and trackpads, suppress accidental momentum repeats and leave Ctrl-wheel zoom alone. Only act in active unpaused ready/bowl phases before committing a swing. Avoid changing or releasing a held Whirlwind. No page scroll during gameplay, no capture in menus. Clean up listeners. Add wheel instructions in help. Keep Q/E, numeric keys, clicks and touch.
5. Fix reachable catches. In fly the old check waits 0.34 s, uses height below 2.1 and elevation above 15 degrees, then tests a distance budget. Low aerial drives may be counted as grounded and a fielder can look stationary until too late. Review first bounce, direction, realistic reaction, sprint, dive and jump reach. Choose a reachable interceptor before the first bounce and boundary. Align hands, ball and catch pose before interception, then secure the ball. School.tsx currently chooses running until F.at and uses a fixed hand height. Check skied, life-consuming drops, tutorial and net exemptions, and impossible catches. No teleporting, catching after the bounce or catching balls overhead beyond reach.

## Acceptance tests and handback

- Run typecheck and build after each step. Play several balls and capture screenshots. Preserve the original tests. Add seeded tests covering each late chase with each fixed shot and a mixed strategy under identical conditions. Include perfect timing, centred aim and deliberate bonus aim. Report seeds, scores and win rates. Check that a skilled mixed strategy can win, and repeated Whirlwind cannot routinely clear the final.
- Sweep target movement phases and verify actual intersections against rendered rectangles. Test straight misses, intentional hits, edge misses, targets gone after scoring and bonus doubling. Test reachable catches, low drives, out-of-reach balls, post-bounce pickups and replay.
- Run node tests/academy_rules.mjs. For the deterministic browser test, install Python Playwright and Chromium, run npm.cmd run preview -- --port 4175 after building, then in another terminal set $env:SHOW_NETS='1' and run python tests/academy_play.py match. The ?still harness exposes window.__mf and an explicit game clock. Check 59 ms before and 60 ms at impact, all five controls, four handoffs, and screenshot the changed game.
- Run node tools/academy_offline.mjs Mr-Finisher-Merged.html after the merged build. Set $env:OFFLINE to that absolute HTML path and rerun the browser test. Manually test the physical wheel on Windows and listen for audio overlap. Document anything unverified.

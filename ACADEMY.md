# Mr. Finisher · School Cup

The school ground, batter, four bowlers and seven fielders now appear in the playable game. The original design preview is still available. The earlier handoff describes the starting point. The five existing shot controls, seven chases, scoring, wickets, targets and unlocks remain in place.

## Play

Download Mr-Finisher-Refined.html and open it in a current desktop browser with WebGL 2 enabled. It includes the art and runs offline. The browser keeps local progress. A saved game on a development server may have separate progress from the downloaded copy.

Choose **Free nets** to try each opponent. The first four deliveries always come in the order below. After those, the original mixed practice deliveries resume.

| Bowler | Delivery | What to watch |
| --- | --- | --- |
| Toofan | Fast | The first short ball rises to chest height. Select Pull Thunder. |
| Hawa | Swing | Follow the curve before it bounces. |
| Cutter | Seam | Watch for a sideways change off the pitch. |
| Jalebi | Spin | Wait through the high arc and late turn. |

Move the mouse or use A and D to aim. W points straight. Number keys select a shot. Q and E cycle shots. Press Space or click as the rings meet. For Whirlwind, hold and release. Press P or Esc to pause.

## Edit the game

Choose one installation path.

- Extract Mr-Finisher-Refined-Project.zip and open the mr-finisher folder. The original Blender reference and screenshots are included.
- To update the original export, unpack Mr-Finisher-Refined-Changes.zip directly into the folder containing package.json. Merge the folders and replace files of the same names. Each file is complete. This ZIP includes all stages, so you can skip the earlier checkpoints.

Use a recent Node.js release compatible with Vite 7. Run the following in the project folder.

```sh
npm install
npm run dev
```

Open the URL Vite prints. Use /design.html?shot=heads for the bowler portraits and /design.html?shot=four for full bodies. Other preview options include face, pose and stage.

## Build and verify

```sh
npm run typecheck
npm run build
node tests/academy_rules.mjs
node tools/academy_offline.mjs
npm run preview -- --port 4175
```

The offline export uses the last build and creates Mr-Finisher-Refined.html. The production web directory is dist. Keep its models and assets subfolders together.

For the browser test, install Python Playwright and its Chromium browser. With Vite preview running on port 4175, run `python3 tests/academy_play.py match` in another terminal. Set SHOW_NETS=1 for all four release screenshots. Set OFFLINE to the absolute path to the exported HTML to run the same test with networking disabled.

The test uses the existing deterministic clock. It checks the phase at 59 and 60 milliseconds, measures blade distance at impact, compares each hand position with the first live ball position, and checks for browser errors. Whirlwind starts its 60 ms clock on release. Timestamps are game time. A slow display may present the resulting frame later.

## Artwork and implementation

- src/game/game.ts holds ball selection, the delivery clock, release positions and paths. The original chase timing tables remain in place. The bowler and delivery determine speed before the run-up.
- src/art/academy.ts and src/art/char2.ts fit the Blender sculpt to the original skeleton. src/art/kits.ts shares the outfits and poses between the match and preview.
- src/view/Hero.tsx places the bat and both hands. src/view/Bowler.tsx handles the run-up, overarm delivery and follow-through. src/view/School.tsx keeps the animated wicket and fielder movement.
- src/art/env.ts builds the school ground. src/art/fielders.ts uses simplified copies of the rig and face. The seven fielders have independent poses and reuse their standing pose when idle.
- The original Mr-Finisher.blend is a source reference. The four opponents and fielders are assembled and animated inside the game. There are no separate Blender character files for them.

## Optional asset rebuild

The exported models, textures and HUD portraits are included. No Blender installation is required to play or edit the TypeScript. To regenerate artwork after editing the source sculpt, run these commands from the project folder. The last command uses Python Playwright and the dev server on port 5173.

```sh
blender -b Mr-Finisher.blend -P tools/academy_head.py
node tools/academy_fielders.mjs
python3 tools/academy_cards.py
```

Keep the source collection names, materials and head hierarchy when editing the Blender file. The Blender exporter reads those names. Run the build again after changing assets. See HANDOFF.md for the original art tools and credits.

## Refined edition

This edition keeps the School Cup rules and animations. The rendering changes live in the materials, environment, cameras and final image processing. The red ball, bat, batter and timing controls remain clear during the chase camera movement. The title and scoreboard use a bundled copy of Bangers. Its open font licence is in src/art/Bangers-OFL.txt.

| Step | What to look for | Implementation |
| --- | --- | --- |
| 01 | Uneven mowing bands, patches of earth and fine grit | World-space noise and rotated grass texture samples |
| 02 | Lit edges on dry cracks and scuffs | A linear normal map baked from the painted pitch, plus procedural turf normals |
| 03 | Damp earth on the sides of the pitch | About 0.85 roughness on dry ground, 0.20 on wet patches and 0.018 on pooled water |
| 04 | Depth under shoes and in recesses | Screen-space ambient occlusion using ten depth samples |
| 05 | Long shadows across the ground | A warm directional sun 14 degrees above the horizon by day and at dusk, with filtered shadow maps |
| 06 | Face and uniform details, embroidered trim and school colours | Layered hair highlights, cheek shadows, 3D grip rings, raised seam and 240 stitches, four house banners |
| 07 | Gloss over wood grain and red leather | A second dielectric GGX reflection layer on the willow and ball cover |
| 08 | Reflections in the standing water | A mirrored camera renders static scenery into a cached 384-pixel-wide texture. Rougher areas use blurrier mip levels. The extra camera switches off in flight. |
| 09 | Haze and low sunlight between buildings | Nine height-weighted samples per ray with visibility from the directional shadow map |
| 10 | Motion during the cut to the ball in flight | Camera reprojection and player motion from individual trackers. The moving players use approximate volumes, with no skeletal velocity buffer. Reduced motion disables the blur. |
| 11 | Light glow during a clean strike | Highlights above the brightness threshold bloom in a quarter-resolution blur. Only bright sources such as sparks, sun and floodlights reach it. |
| 12 | Softer highlights on the uniform and clouds | Three.js ACES filmic transform after the HDR composite, then sRGB output. The scoreboard stays outside that pass. |

The renderer uses WebGL 2. If floating-point render targets are unavailable it uses an 8-bit scene target and skips HDR bloom. The browser may lower render resolution to keep up. Performance depends on the graphics hardware.

After the offline build, run `python3 tests/art_passes.py Mr-Finisher-Refined.html` to capture cumulative review frames. Each scene uses its own browser context and tests three deliveries at 59 and 60 ms. The lighting check at step 11 deliberately shows the opening delivery under the final chase's floodlights for comparison. In normal play the opening chase remains in daylight. The studio shots in the download use the neutral preview camera and lights. The original references are in references/.

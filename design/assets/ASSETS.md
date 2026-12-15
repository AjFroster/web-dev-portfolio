# 3D and art assets for "The Send"

Greybox versions of the Blender assets exist now: `build_assets.py` generates them headless
(Blender 5.0.1 `bpy`) into `build/*.glb`, with renders in `previews/`. The final art pass happens
in the Blender UI on top of these files; the names, scales and clip names below are the contract the
site code will rely on.

Regenerate:

```bash
cd design/assets
LD_LIBRARY_PATH=~/.local/share/bpy-libs/root/usr/lib/x86_64-linux-gnu ~/.local/share/bpy-env/bin/python build_assets.py
```

## Budgets

- Whole 3D payload (three.js + GLBs + textures): **≤ 600 KB gzipped**, loaded after first paint.
- Each GLB compressed with meshopt or Draco in the build (`gltf-transform optimize`).
- Units: metres, +Z up in Blender (exported Y-up). Wall faces the camera along −Y.

## Blender assets

| # | Asset | File | Status | Budget | Notes |
| --- | --- | --- | --- | --- | --- |
| A1 | Wall panel kit: vertical, 15° and 30° overhang, 2.4 × 2.4 m | `wall_panels.glb` | Greybox (24 KB) | ≤ 2k tris/panel, one 1024² plywood trim texture + baked AO | Final: plywood grain, T-nut hole normal map, edge wear, chalk smudges |
| A2 | Hold set: jug, crimp, sloper, pinch, pocket, volume, macro | `holds.glb` | Greybox (51 KB) | ≤ 300 tris each (volume ≤ 50) | Neutral grey; the site tints each hold by repo category at runtime. Instanced: ~40 holds, 7 meshes |
| A3 | Summit flag (newest repo marker) | in `holds.glb` | Greybox | ≤ 200 tris | Final: cloth sim baked to 2 shape keys for a flutter |
| A4 | Stickman climber, rigged (10 bones) | `stickman.glb` | Greybox (178 KB, mostly anim keys) | ≤ 1.5k tris, rigid limbs | Chalk-white tube limbs, round head. Keep the bone names: site code drives `forearm.L` etc. for procedural reach |
| A5 | Stickman clips | in `stickman.glb` | Greybox | 24 fps | `idle_hang` (48 f, loop), `reach` (10 f), `dyno` (19 f), `top_out` (29 f), `fall_catch` (36 f), `goal_celly` (48 f) |
| A6 | Rope + belay line for `fall_catch` | `rope.glb` | To make | ≤ 500 tris | Curve with 8 bones or a shader line; only loaded when the egg fires |
| A7 | Hockey stick + puck props for `goal_celly` | `props.glb` | To make | ≤ 400 tris | Stick parents to `forearm.R` |
| A8 | Crash pad + "warm-up boulders" at the base | `base.glb` | To make | ≤ 3k tris | Where course demos and school labs sit (your P1 note) |
| A9 | Hero / share render, 1200 × 630 | `og.avif` | Greybox render in `previews/hero_scene.png` | ≤ 80 KB | Also the reduced-motion and no-JS still for the wall |
| A10 | Off-the-wall spot illustrations (coach, teach, climb) | SVG | To make | ≤ 6 KB each | Rendered from the same rig, traced to line art (Freestyle SVG export) |

## Not 3D (built in code)

| Asset | How |
| --- | --- |
| Chalk puff on landing | three.js points sprite, one 128² soft-circle texture |
| Scoreboard strip, cards, drawer, ⌘K | HTML/CSS |
| Favicon | SVG stickman hanging from an orange hold, 32 px |
| Sound (opt-in) | 3 short clips, ≤ 20 KB each (Opus): chalk clap, rope zip, goal horn. Need free-licence sources |

## Open art questions

- Stickman style: tube-3D (current greybox) or flat 2D line art inside the 3D scene? The greybox
  reads clearly; flat lines would look more "stickman game".
- Plywood colour: dark stained (current, matches dark theme) or natural birch with dark UI around it.

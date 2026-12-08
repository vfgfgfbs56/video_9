# Handoff for a Claude session running on the Mac

Project: "¿Quién robó Disneyland?" Panda Explainer video (Spanish, ~30.5 min, 54,987 frames @ 30 fps).
Layout on the Mac: `~/panda-videos/{engine,audio,disneyland}`; this repo is `~/panda-videos/disneyland`.

## Render
- `bash mac/render_4k_mac.sh` → 4K (3 workers, ~1 h per 900-frame piece → ~20 h total: too slow).
- `RES=1080 bash mac/render_4k_mac.sh` → 1080p (5 workers), pieces in `out/chunks1080/`, result `out/disneyland_1080p.mp4`.
- Resumable (`.ok` markers); memory guard (pauses <1.2 GB free), disk guard (<10 GB), `nice`, `caffeinate`.
- Engine patch needed on macOS: ffmpeg input must be `'-i', 'pipe:0'` (ffmpeg 7 maps `-` to `fd:`, which truncates the
  first frame on macOS sockets). The script copies `mac/engine/*` into `../engine` automatically.
- Mac has 16 GB RAM; one 4K worker ≈ 2.3 GB, one 1080p worker ≈ 1 GB. Don't exceed it — the Mac rebooted before from memory.

## Why it is slow
The realistic 3D (software rasteriser `m3d.mjs`) is re-rendered every frame:
- `heist.mjs` + `dlsets.mjs` (heist/return modes, `shipShot`), `ship3d.mjs`, `dl3d.mjs` — opening heist (~0:00–0:20) is ~5× slower per frame.
- `photos.mjs` / `picsreal.mjs` `photo3d()` pictures are cached once (cheap after first frame).
- `cat.mjs` is 2D (cheap).

## Next task the user wants
The user has an example video (stored in their cloud, ~3 GB) whose 3D moments render fast. Look at it (cut short clips
with ffmpeg from `../engine/node_modules/ffmpeg-static`), then redo the slow 3D moments in that lighter style
(e.g. pre-render static 3D backgrounds once and composite, render 3D at lower internal resolution and upscale,
or reduce geometry), keeping the look the user approved. Re-run a 480p sample of changed scenes for approval
(`node ../engine/render.mjs disneyland.mjs --sample --from A --to B`), then the final render.
Commits end with the attribution lines; push to origin main.

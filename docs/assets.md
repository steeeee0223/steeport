# Rebuilding scenes and media

## Rebuild scene assets

Blender and the browser share the room dimensions, furniture footprints, and interaction positions in [scene/layout.json](../scene/layout.json).

Use Blender 5.2 LTS and put `blender` on your PATH. The checked-in models came from Blender 5.2.3. Run the café generator from the repository root.

```sh
blender -b --factory-startup --python-exit-code 1 --python scripts/build_cafe.py
```

The command overwrites the following files.

- `scene/cafe.blend` is the editable scene.
- `public/cafe.glbz` and `public/street.glbz` contain the base interior and street. The editable scene and the browser also use the individual replacement models under `public/models/`. To regenerate them from the Sketchfab source files, run `blender -b -P scripts/build_cafe_plants.py`, `blender -b -P scripts/build_macbook.py`, and `blender -b --disable-autoexec -P scripts/build_charger.py` with Node.js on your PATH before running the café generator. See [café model credits](../public/models/cafe-credits.txt).
- `public/room-irradiance.png` stores the diffuse light bake.
- `public/studies/street-depth.glbz` contains the alternate street exterior.
- `public/studies/window-seat.jpg` and `public/studies/standing-turn.jpg` are the reference stills.

Serve `.glbz` and `.glbbr` as binary assets. The scene loader expects a gzip stream for `.glbz` and a Brotli stream for `.glbbr` after any HTTP content decoding.

To keep the existing JPEGs when you rebuild, pass `--skip-stills`.

```sh
blender -b --factory-startup --python-exit-code 1 --python scripts/build_cafe.py -- --skip-stills
```

The room generator uses `cafe_geometry.py` for meshes, `cafe_surfaces.py` for materials, and `cafe_lighting.py` for light bakes. The editable room includes Leo from `public/models/leo.blend`. The browser loads Leo's three poses from `public/models/leo.glbz`. [Leo model development log](../content/blog/cat-archives/index.md) · [Rebuild Leo](../scene/leo/reference_notes.md)

[Editable Blender scene](../scene/cafe.blend) · [Seated still](../public/studies/window-seat.jpg) · [Standing interior still](../public/studies/standing-turn.jpg)

Run the studio prop generator separately when you change the repair bench, desk props, or safe. [Workshop model credits and rebuild](workshop-props.md)

## Rebuild the music

On macOS, render the score to a WAV with Python, then encode it with `afconvert`.

```sh
python3 scripts/compose_cafe_music.py /tmp/steeport-afternoon.wav
afconvert -f m4af -d aac -b 96000 /tmp/steeport-afternoon.wav public/afternoon-loop.m4a
```

## Rebuild Making Notion Kit

Open TV in the laptop Dock to play [episode 01](../public/films/making-notion-kit.mp4). The film loads when you press Play. After the credits, choose **Try table view** to open the interactive Playground.

To edit the film, change the Canvas shots in `scripts/film/notion-kit.js` or the score in `scripts/score_notion_kit.py`. The renderer starts Vite and captures the Playground in a fresh Chrome profile. If you change the table layout, check the cursor positions in `demo()`.

Install the project dependencies, Chrome, Python 3 and FFmpeg with libx264 and AAC. Run the first command to preview selected seconds in a temporary directory. The second replaces the poster and 720p MP4 in `public/films`.

```sh
node scripts/film/render.mjs 3 15 23 31 37.5 44 50
node scripts/film/render.mjs
```

# Steeport

Steeport opens at a café window seat. Explore in first person or in Pixel view, build a reading room next door, or walk to the hacker studio. The café's books are also available at `/blog/`.

## Run locally

Use Node 26.13.0 and pnpm 12.16.1. The repository includes the exported models and media.

```sh
pnpm install
pnpm dev
```

Open the local URL Vite prints.

For deployment, serve `dist/` as the site root so the blog and model URLs resolve.

| Command          | Result                                                      |
| ---------------- | ----------------------------------------------------------- |
| `pnpm dev`       | Start Vite and reload the site as you edit.                 |
| `pnpm build`     | Type-check the code and write the static site to `dist/`.   |
| `pnpm preview`   | Serve the production build locally. Run `pnpm build` first. |
| `pnpm typecheck` | Check TypeScript types.                                     |
| `pnpm lint`      | Check the code with ESLint.                                 |
| `pnpm format`    | Check formatting for files covered by Prettier.             |
| `pnpm test`      | Run the browser tests in Google Chrome.                     |

## Visit the café and studio

Open **Settings** at the top right to see the controls or switch camera views. Choose **Language** to switch between English, Traditional Chinese, Korean, and German. The café and laptop share this preference across visits.

Choose **Build mode** to work on the plot beside the café. Attach a room or lay floor tiles, then add walls, doors, and furniture. The browser saves each accepted edit. Choose **Done** to leave Build mode and walk into the room.

Leave through the front door and follow the pavement past the café window to studio **08**. Select **Enter door code** and follow the staff note on the keypad. Inside, select **Use workstation** to open the practice terminal. Use the movement keys to roll either studio chair while seated. To open the safe, approach the repair bench from the aisle. [Traditional Chinese controls guide](docs/scene-interaction.md)

If the scene fails to load, the homepage shows a still of the café. From there you can open a book, watch a film, or launch the studio demo.

## Keyboard controls

| Key                                      | Action                                                                                                             |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| **W**, **A**, **S**, **D** or arrow keys | Walk. In a studio chair, roll the chair.                                                                           |
| **Shift** or **Space**                   | Hold **Shift** to run. Press **Space** to jump while upright.                                                      |
| **Q** or **E**                           | Turn the camera left or right. You can also drag the scene.                                                        |
| **C**                                    | Stand up or sit down near a seat.                                                                                  |
| **X**                                    | Crouch or stand upright. Crouch near Leo to reveal **Pet Leo**.                                                    |
| **V**                                    | Switch between first-person and pixel views.                                                                       |
| **Z**                                    | Zoom in or out in pixel view.                                                                                      |
| **F**                                    | Run the primary action shown in the toolbar. When placing an item, try to set it down near the center of the view. |
| Number shown on screen                   | Run the action next to that number.                                                                                |
| **T**                                    | Move closer to the laptop screen after opening the laptop.                                                         |
| **R**                                    | Read the book you're holding.                                                                                      |
| **←** or **→**                           | Turn pages while reading.                                                                                          |
| **H**                                    | Sip coffee from the window desk or water from the bar.                                                             |
| **G**                                    | Choose where to set down the cup.                                                                                  |
| **B**                                    | Choose where to set down the book.                                                                                 |
| **Esc**                                  | Close the current dialog, leave a screen close-up, cancel placement, or exit Build mode.                           |
| **M**                                    | Play or mute the lo-fi loop. In the TV close-up, toggle the film sound.                                            |

Face nearby props to select them directly or use the toolbar. Select an open laptop screen to move closer. To return to the room, click outside the screen or book. When placing an item, click a clear surface within reach.

In pixel view, the visitor turns as they change direction and plants their last step when you release the movement key. Crouch within arm's reach of Leo to enter a deep squat, then select **Pet Leo**. The visitor uses a free hand to stroke Leo's back.

Open **Steeport 開發日誌** at the window desk to read the illustrated development journal. The bookcase holds **雷歐**, with modeling notes and reference photos, and **Trail journal**. With reduced motion enabled, books change poses without animation.

Open **Projects → Travel** and select a destination to read its itinerary. In Maps, expand the trip under Saved places to see the overall route or a single day.

Walk into a freestanding chair to slide it if there's room. You can open and close the front door from inside and watch the trees move from the window seat.

## Project structure

Use `@/` for modules under `src/` and `@scene/` for scene data. Keep feature-specific code in `src/features/<feature>/` and reusable Three.js helpers in `src/shared/three/`. The café settings in `src/features/settings/` render scene state and send actions back to `src/app/main.ts`.

| Path                                                                                                                       | Responsibility                                                                                                           |
| -------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `src/app/main.ts`, `src/features/cafe/cafe.ts`, `src/features/cafe/view.ts`                                                | Connect the HTML controls, visitor and room state, and Three.js renderer. Both camera modes read the same visitor state. |
| `src/features/desktop/`                                                                                                    | Run the laptop desktop in `desktop.html`. React renders apps into WinBox frames. The Playground opens in `table.html`.   |
| `src/features/desktop/apps/`, `src/features/desktop/cupertino/`                                                            | Keep app screens separate from shared macOS components and Tailwind theme tokens.                                        |
| `src/features/build/annex.ts`, `src/features/build/annex-visuals.ts`                                                       | Validate, save, and render the Build mode plot.                                                                          |
| `src/features/workshop/workshop.ts`, `src/features/workshop/workshop-demo.ts`, `src/features/workshop/workshop-visuals.ts` | Present the terminal, simulate its responses in the browser, and render the studio.                                      |
| `scene/`, `scripts/`, `public/`                                                                                            | Store the Blender sources, build scripts, and assets served to the browser.                                              |
| `content/blog/`, `scripts/blog/`                                                                                           | Compile Markdown for the in-scene reader and standalone HTML.                                                            |
| `tests/`                                                                                                                   | Test scene controls, guides, article pages, and fallbacks with Playwright.                                               |

## Publish a Blog article

Read the production notes for [Making Notion Kit](content/blog/making-notion-kit/index.md) and [Working at Tron Future](content/blog/tron-future/index.md) for storyboards, prompts, and code examples.

Use `category` in the index front matter to group articles on `/blog/`. Choose the same `view` for each article in a category (`list` by default, or `gallery`). Gallery covers use a site-relative `cover` URL. Set `video: tokyo-2026` to embed the corresponding MP4 and use its JPEG poster from `public/films/`. A web article can use just the index body.

Set `city` to a key in the city table in `scripts/blog/metadata.ts` (default `hsinchu`). Coordinates are longitude then latitude. The desktop globe texture uses [Natural Earth](https://www.naturalearthdata.com/) 1:50m land polygons. Use `link` for a direct project destination without an article page, and `tags: [develop]` to label a video.

### Automatic table of contents

Use the same Markdown structure in every post. The front matter title is the page heading. Start sections with `##` and subsections with `###`.

```md
---
title: Field notes
category: Journal
---

## Equipment

### Camera

## Route
```

In a multi-file post, each chapter becomes a top-level entry. Its filename supplies the stable anchor (for example `#03-window-study`) and its front matter title supplies the label. Headings inside the chapter nest beneath it. A heading such as `## Camera` links to `#article--camera` in the index or `#03-window-study--camera` in that chapter. Repeated headings receive numeric suffixes. Headings in quotes, lists and code blocks are excluded. Pages without entries omit the sidebar.

### Model articles

Use `category: Models` in the front matter. Add `noindex: true` to keep the original model pages’ crawler settings. To embed the interactive viewer, use a fenced `model` block containing the model key. The supported key is `leo`.

```model
leo
```

Two captioned Markdown images in the same paragraph form a comparison pair. See the [interactive viewer](content/blog/leo-model/index.md) and [model development log](content/blog/cat-archives/index.md).

### Blog articles and café books

Give each article a lowercase, hyphenated folder name under `content/blog/`. The folder name sets the article URL, such as `/blog/steeport-devlog/`. Put the title and placement in `index.md`. Write the introduction below the front matter.

```yaml
---
title: Steeport 開發日誌
language: zh-Hant
placement: window
---
```

- `window` uses the book at the window seat. `shelf` and `journal` use the two existing bookshelf props. Each slot holds one book. An optional `label` gives the toolbar a shorter name.
- `itinerary` publishes dated `NN-route.md` chapters at `/blog/<slug>/`. Use the same slug in Projects and add each date’s coordinates in Maps.
- `web` lists the article at `/blog/` and gives it a shareable page. This is the default placement.
- `draft` keeps the article and its images out of the generated site.

Put each chapter in a numbered Markdown file, such as `01-floor-plan.md`. Each chapter can have `title` and `date` fields in its front matter. Use `YYYY-MM-DD` for dates. Put raster images in the article’s `images/` folder. To add a caption, put the image on its own line and give it a Markdown title.

```markdown
![Floor plan with the window, bar and bookshelf](images/floor-plan.jpg 'The first floor plan.')
```

The café reader and the shareable page use the same chapter files. The reader's **Open shareable page** link opens the current chapter by its filename. Keep filenames stable once their links are shared.

To feature a development journal chapter in Finder’s **Steeport** gallery, add `gallery.title` and `gallery.caption` in English to its front matter. Finder uses the chapter date, title, and first standalone image with its Chinese caption. Add a title and caption under `gallery.ko` for Korean and `gallery.de` for German. Missing translations default to English. See [the floor plan chapter](content/blog/steeport-devlog/01-floor-plan.md).

## Rebuild the music

On macOS, render the score to a WAV with Python, then encode it with `afconvert`.

```sh
python3 scripts/compose_cafe_music.py /tmp/steeport-afternoon.wav
afconvert -f m4af -d aac -b 96000 /tmp/steeport-afternoon.wav public/afternoon-loop.m4a
```

## Rebuild Making Notion Kit

Open TV in the laptop Dock to play [episode 01](public/films/making-notion-kit.mp4). The film loads when you press Play. After the credits, choose **Try table view** to open the interactive Playground.

To edit the film, change the Canvas shots in `scripts/film/notion-kit.js` or the score in `scripts/score_notion_kit.py`. The renderer starts Vite and captures the Playground in a fresh Chrome profile. If you change the table layout, check the cursor positions in `demo()`.

Install the project dependencies, Chrome, Python 3 and FFmpeg with libx264 and AAC. Run the first command to preview selected seconds in a temporary directory. The second replaces the poster and 720p MP4 in `public/films`.

```sh
node scripts/film/render.mjs 3 15 23 31 37.5 44 50
node scripts/film/render.mjs
```

## Rebuild scene assets

Blender and the browser share the room dimensions, furniture footprints, and interaction positions in [scene/layout.json](scene/layout.json).

Use Blender 5.2 LTS and put `blender` on your PATH. The checked-in models came from Blender 5.2.3. Run the café generator from the repository root.

```sh
blender -b --factory-startup --python-exit-code 1 --python scripts/build_cafe.py
```

The command overwrites the following files.

- `scene/cafe.blend` is the editable scene.
- `public/cafe.glbz` and `public/street.glbz` contain the base interior and street. The editable scene and the browser also use the individual replacement models under `public/models/`. To regenerate them from the Sketchfab source files, run `blender -b -P scripts/build_cafe_plants.py`, `blender -b -P scripts/build_macbook.py`, and `blender -b --disable-autoexec -P scripts/build_charger.py` with Node.js on your PATH before running the café generator. See [café model credits](public/models/cafe-credits.txt).
- `public/room-irradiance.png` stores the diffuse light bake.
- `public/studies/street-depth.glbz` contains the alternate street exterior.
- `public/studies/window-seat.jpg` and `public/studies/standing-turn.jpg` are the reference stills.

Serve `.glbz` and `.glbbr` as binary assets. The scene loader expects a gzip stream for `.glbz` and a Brotli stream for `.glbbr` after any HTTP content decoding.

To keep the existing JPEGs when you rebuild, pass `--skip-stills`.

```sh
blender -b --factory-startup --python-exit-code 1 --python scripts/build_cafe.py -- --skip-stills
```

The room generator uses `cafe_geometry.py` for meshes, `cafe_surfaces.py` for materials, and `cafe_lighting.py` for light bakes. The editable room includes Leo from `public/models/leo.blend`. The browser loads Leo’s three poses from `public/models/leo.glbz`. [Leo model development log](content/blog/cat-archives/index.md) · [Rebuild Leo](scene/leo/reference_notes.md)

[Editable Blender scene](scene/cafe.blend) · [Seated still](public/studies/window-seat.jpg) · [Standing interior still](public/studies/standing-turn.jpg)

Run the studio prop generator separately when you change the repair bench, desk props, or safe. [Workshop model credits and rebuild](docs/workshop-props.md)

## Measure browser performance

Install Google Chrome and the project dependencies. From the repository root, start Vite on port 4173 and leave it running.

```sh
pnpm dev --host 127.0.0.1 --port 4173 --strictPort
```

In a second terminal at the repository root, run both street variants in sequence.

```sh
node scripts/measure-cafe.mjs
node scripts/measure-cafe.mjs 'http://127.0.0.1:4173/?street=depth'
```

The script defaults to `http://127.0.0.1:4173/`. Pass a full URL to measure a different running build. The script prints the Chrome version and results for desktop and iPhone 13 emulation as separate JSON arrays. It runs three times per viewport by default. Set `CAFE_RUNS` to a positive integer to change that count.

```sh
CAFE_RUNS=1 node scripts/measure-cafe.mjs
```

- `ready` is the second animation-frame timestamp after the camera switch becomes enabled, in milliseconds since navigation.
- `firstPerson` and `pixel` report median (`p50`) and 95th-percentile (`p95`) frame intervals during movement. The `switch` field measures from the click that leaves that view to the second animation-frame callback. All three values are in milliseconds.
- `glbBytes` totals the encoded response sizes for `.glb`, `.glbz`, and `.glbbr` files. It counts the café, the selected street, Leo, the replacement props, and both studio model bundles. The light atlas, JavaScript, and media are separate downloads.

Use the same browser, hardware, and network settings when comparing revisions.

## Verify changes

Install Google Chrome for the Playwright checks. Run these commands from the repository root.

```sh
pnpm build
pnpm lint
pnpm format
pnpm test
```

The full suite also checks keyboard and touch controls, camera switching, chapter links, and whether Build mode edits persist on reload. Playwright saves screenshots in `test-results/`. For studio changes, run `pnpm test tests/workshop.spec.ts` to check the keypad, chairs, safe, terminal, and HTML fallback.

Use `pnpx fallow dead-code` for a separate scan of unused JavaScript and TypeScript files, exports, and dependencies.

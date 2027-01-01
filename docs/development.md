# Development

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

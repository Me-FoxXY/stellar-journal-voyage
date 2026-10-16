# Cosmic Observatory

### Stellar Journal Voyage — an immersive 3D astronomy experience

A browser-based observatory built through vibe coding: human direction, AI-assisted
implementation, and repeated visual and technical checks.
Explore a living solar system, investigate worlds, collect discoveries, and experiment
with your own planetary systems.

![Solar system overview](docs/images/solar-system.jpg)

## Explore the observatory

- **Interactive solar system:** orbit, zoom, and inspect planets and natural satellites.
- **Detailed worlds:** locally hosted planetary maps, atmospheric rims, terrain relief,
  Earth cloud cover and night-side lights, and Saturn's shadowed ice rings.
- **Orbital navigation:** thin illuminated tracks with moving wakes and selected-orbit
  emphasis, including moon paths around their host planets.
- **Destination search:** find objects by name, type, category, or parent with Ctrl/⌘ + K.
- **Cosmic journal:** record discoveries and archive worlds you create.
- **World builder:** adjust a star and planet's conditions to explore habitability.
- **Interactive experiments:** launch probes, try gravity assists, measure distances,
  and simulate eclipse alignment.
- **Missions and progression:** earn discovery XP and advance through explorer ranks.
- **Postcards:** export a composed image of the current 3D view.
- **Device-aware rendering:** automatic detail reduction plus saved manual graphics modes.

![Earth inspection](docs/images/earth.jpg)

## Run locally

Use **Node.js 24** and npm. The included `.nvmrc` selects Node 24 when using nvm.

```sh
npm ci
npm run dev
```

Open the Local URL printed by Vite, usually http://localhost:5173.

| Command                 | Purpose                                                |
| ----------------------- | ------------------------------------------------------ |
| `npm run dev`           | Start development with hot reload                      |
| `npm test`              | Run save-data and graphics-preference regression tests |
| `npm run typecheck`     | Check TypeScript                                       |
| `npm run build`         | Produce a local Node server with Nitro                 |
| `npm start`             | Serve the local production build                       |
| `npm run build:vercel`  | Generate Vercel Build Output in `.vercel/output`       |
| `npm run verify:vercel` | Smoke-test built SSR, routing, runtime, and textures   |
| `npm run lint`          | Run the repository's ESLint configuration              |

No API key, account, database, or environment variable is needed for the current experience.
Texture preparation is optional: all runtime textures are already committed.

## Controls

| Action             | Desktop                                        | Touch                |
| ------------------ | ---------------------------------------------- | -------------------- |
| Orbit              | Drag                                           | One-finger drag      |
| Zoom               | Scroll                                         | Pinch                |
| Inspect a world    | Click it or use search                         | Tap it or use search |
| Pause/resume       | Space, outside text fields and focused buttons | Pause button         |
| Find a destination | Ctrl/⌘ + K                                     | Search button        |
| Close / return     | Escape or the close control                    | Close control        |

Open **Display settings** to select Automatic, High, Balanced, or Power Saver.

## Deploy to Vercel

The project uses **TanStack Start + Nitro**, including a Vercel-specific build preset.
The checked-in `vercel.json` selects the framework, npm install command, and build command.

1. Push this project to your GitHub repository.
2. In Vercel, choose **Add New → Project** and import that repository.
3. Set the root directory to the folder containing this `package.json`.
4. Use **TanStack Start** as the framework and **Node.js 24.x** as the runtime.
5. Keep `npm ci` for installation and `npm run build:vercel` for the build.
6. Leave the output-directory override unset so the framework uses the generated Build Output.
7. Deploy and check entrance, planet inspection, journal persistence, and postcard export.

The current implementation needs no deployment secrets. Each browser stores its own
journal and preferences; progress does not sync between devices or visitors.

Official references:
[Vercel's TanStack Start guide](https://vercel.com/docs/frameworks/full-stack/tanstack-start)
and [TanStack's hosting guide](https://tanstack.com/start/latest/docs/framework/react/guide/hosting).

## Publish on GitHub

Changes go through a feature or fix branch and a pull request targeting `main`.
See [contributing](CONTRIBUTING.md) for the workflow and validation checklist.

The repository includes a GitHub Actions workflow that installs with npm, runs tests and
type checks, and builds the Vercel output on pushes and pull requests. The workflow uses
read-only repository permissions.

Generated output, dependencies, local deployment settings, and environment files are ignored.
Use `git status` and review the files you intend to publish before committing.

Recommended repository description:

> An immersive 3D cosmic observatory built with React, Three.js, and TanStack Start.
> Explore planets, track discoveries, build worlds, and experiment with orbital motion.

## Architecture

| Area                                        | Files / responsibility                                 |
| ------------------------------------------- | ------------------------------------------------------ |
| Entry and navigation                        | `src/components/cosmos/Experience.tsx`, `Entrance.tsx` |
| Interactive 3D scene                        | `src/components/cosmos/Scene.tsx`                      |
| Planet atmosphere, rings, Sun, night lights | `src/components/cosmos/SolarEffects.tsx`               |
| Orbit ribbon shaders                        | `src/components/cosmos/OrbitalTrack.tsx`               |
| Local map loading and procedural fallbacks  | `src/lib/planet-maps.ts`, `textures.ts`                |
| Adaptive graphics                           | `src/lib/quality.ts`                                   |
| Discovery state and browser persistence     | `src/store/cosmos.ts`                                  |
| Celestial catalogue                         | `src/data/celestial.ts`                                |
| SSR and deployment                          | `src/server.ts`, `vite.config.ts`, `vercel.json`       |

The stack is React 19, TypeScript, Three.js / React Three Fiber / Drei, TanStack Start,
Vite, Nitro, Tailwind CSS, Framer Motion, Zustand, Radix UI, and Lucide.

## Performance decisions

- Load the 3D engine after entry and secondary workspaces only when opened.
- Use 512-pixel WebP maps for overview; selected objects can load 1024-pixel maps on higher tiers.
- Keep procedural fallback surfaces visible while maps load or if a map cannot load.
- Add Earth cloud and night layers when inspected, with fewer layers in Power Saver.
- Use instanced asteroids and layered point-based star fields.
- Render atmosphere, rings, and orbital effects locally without full-screen bloom.
- Keep animation telemetry in refs rather than repeatedly writing browser storage.
- Reuse frame-loop vectors and ruler buffers.
- Stop the frame loop in hidden tabs.
- Render postcard captures on demand instead of preserving every drawing buffer.

The Three.js bundle remains the largest download. Bundle size and visual verification are
recorded in [build notes](docs/BUILD_NOTES.md); no cross-device FPS benchmark is claimed.

## Scientific scope

This is an educational visualization. Planet radii, distances, orbital speeds, lighting,
and camera travel are adjusted for readability. Orbits are illustrative circles rather
than current ephemerides. The catalogue includes a broader discovery target, while the
implemented object data lives in `src/data/celestial.ts`. World-builder scores are an
explainable toy model, not an assessment of whether real life exists on a planet.

## Assets and attribution

Planet maps are adapted from **Solar System Scope / INOVE**, licensed under
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). They are resized and converted
to WebP. Attribution is also available in Display settings and
[the asset notice](public/textures/ATTRIBUTION.md).

The optional [texture preparation script](scripts/prepare-textures.py) requires Python
and Pillow. It downloads the attributed originals and reproduces the two bundled sizes.
It is not part of the npm build or Vercel deployment.

## How this was built

The process started with a detailed creative brief, then used AI-assisted implementation
and repeated code, build, and browser checks to refine the experience. The focus was
preserving an immersive spatial interface while making rendering and navigation practical.

Read the [vibe-coding record](docs/VIBE_CODING.md) for requests, development evidence,
and attribution; the [build notes](docs/BUILD_NOTES.md) for implementation decisions;
and the [experience ideas](docs/EXPERIENCE_IDEAS.md) for the next design directions.
The [original project brief](docs/PROJECT_BRIEF.md) and [roadmap](roadmap.md) preserve
the intended experience and track what is actually shipped.

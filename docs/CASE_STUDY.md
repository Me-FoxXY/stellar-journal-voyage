# Cosmic Observatory — project case study

**Interactive 3D web experience · Frontend engineering · Product iteration**

![Solar-system exploration](images/solar-system.jpg)

## Intent

Make astronomy feel explorable rather than presenting a static list of facts.
Visitors should be able to follow an orbit, inspect an unfamiliar world, and
leave with a small collection of discoveries. The interface combines a cinematic
entrance with practical navigation, field notes, and lightweight experiments.

## Creator role and process

[Me-FoxXY](https://github.com/Me-FoxXY) set the product direction, requested visual
and usability improvements, and evaluated the running experience. AI coding
assistance supported implementation, debugging, technical checks, and documentation.
The project evolved through concrete feedback about loading, mouse interaction,
constellation appearance, and the Sun's visual treatment.

The [development record](VIBE_CODING.md) connects those iterations to source and
review history. This case study describes the application work; third-party
libraries and planetary maps retain their own authorship and attribution.

## Architecture

```mermaid
flowchart TD
  Route["TanStack Start route / SSR"] --> Experience["React experience and navigation"]
  Experience --> Entry["Entrance and loading milestones"]
  Entry --> Scene["Lazy-loaded React Three Fiber scene"]
  Experience --> Tools["Lazy-loaded journal, search, and tools"]
  Scene --> Effects["Planet maps, shaders, and orbit tracks"]
  Scene --> Quality["Adaptive graphics preferences"]
  Experience <--> State["Zustand discovery state"]
  Tools <--> State
  State --> Storage["Browser local storage"]
  Route --> Hosting["Nitro / Vercel Node.js 24 output"]
```

The UI and simulation share selection and discovery state. Continuous animation
uses mesh refs and reusable vectors; persistence stores meaningful progress rather
than per-frame telemetry. This keeps the application understandable without
introducing a backend for a single-browser experience.

## Decisions that shaped the result

| Problem                                                          | Decision                                                                                                                                 | Tradeoff and evidence                                                                                                                                                                  |
| ---------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The first page carried the 3D engine and secondary workspaces.   | Split the scene and tools into lazy imports; prefetch scene code on entry intent.                                                        | Moves work out of the initial route, but the engine remains a substantial download after entry. [Entry orchestration](../src/components/cosmos/Experience.tsx).                        |
| The loader disappeared before planets were ready.                | Wait for base-map preparation, shader warm-up, and two drawable frames.                                                                  | Adds an explicit readiness boundary. Failed maps can use procedural surfaces; renderer failures show recovery UI. [Readiness gate](../src/lib/scene-readiness.ts).                     |
| Visual polish increased scene cost.                              | Use local texture tiers, instancing, analytical ring shadows, and local shader effects; reduce automatic graphics quality only downward. | Lower tiers sacrifice detail for interaction. No cross-device FPS claim is made. [Graphics policy](../src/lib/quality.ts), [solar effects](../src/components/cosmos/SolarEffects.tsx). |
| Mouse input stopped reaching the scene and zoom was pulled back. | Let empty HUD areas pass pointer input to the canvas; yield camera flights to controls.                                                  | Panels still receive input, while camera following preserves the user's view. [Experience](../src/components/cosmos/Experience.tsx), [camera rig](../src/components/cosmos/Scene.tsx). |
| Detail panels covered inspected objects on narrow screens.       | Reserve viewport space in the camera framing calculation.                                                                                | The framing is tailored to this interface rather than a general camera system. [Framing](../src/lib/camera-framing.ts).                                                                |
| Quality changes reshuffled the background sky.                   | Generate stars from a deterministic sequence whose lower-detail versions keep the same prefix.                                           | Fewer stars remain visible without changing their positions. [Star field](../src/lib/star-field.ts).                                                                                   |

## Delivered experience

The application includes orbital exploration, searchable destinations, planet and
moon inspection, a discovery journal, missions, guided tours, a world builder,
probe and flyby experiments, distance measurement, eclipse alignment, and postcard
export. Graphics preferences and discoveries persist locally.

![Earth with field notes](images/earth.jpg)

The scene uses locally hosted planetary maps with attributed source material.
Earth has cloud and night-side layers; Saturn's ring bands receive a planet shadow.
The Sun retains an animated surface and soft glow after decorative flare loops
were removed in [PR #1](https://github.com/Me-FoxXY/stellar-journal-voyage/pull/1).

## Validation and evidence

The native Node test suite has eight tests covering readiness ordering and
cancellation, deterministic star fields, desktop and phone camera framing,
ringed-planet framing, save migration, graphics preferences, and invalid persisted
values. CI also runs TypeScript checks and generates the Vercel production output.
The output verifier checks the Node 24 runtime, all 22 texture variants, SSR status
200, and missing-route status 404.

[Tests](../tests/cosmos.test.mjs) · [CI workflow](../.github/workflows/ci.yml) ·
[Output verifier](../scripts/verify-vercel.mjs) · [Build notes](BUILD_NOTES.md)

Browser observations cover entry, search, object inspection, mouse selection,
postcards, and desktop/narrow layouts. These are implementation checks, not a
formal usability study or a physical-device performance benchmark.

## What comes next

The first priorities are an explicit return-to-overview control, first-visit
hints, more forgiving selection for small worlds, and a calm exploration
preference. Short discovery trails and planet comparisons can then make the
existing catalogue more rewarding without expanding the system's operational
scope. See the [roadmap](ROADMAP.md) and [experience proposals](EXPERIENCE_IDEAS.md).

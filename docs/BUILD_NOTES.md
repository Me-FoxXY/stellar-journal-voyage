# Building Cosmic Observatory

## From creative brief to working experience

The initial brief called for a spatial observatory with a cinematic entrance,
interactive planets, a discovery journal, missions, and a world builder. It is
preserved in [the archived brief](archive/PROJECT_BRIEF.md) as design context; it also includes
ideas that are not yet implemented.

The implementation uses React and TypeScript for the interface and React Three
Fiber for the scene. Local Zustand state connects discovery, missions, and the
journal. The result is a browser experience rather than a live astronomical
instrument or a gravity-accurate orbital solver.

## Iterative AI-assisted development

Changes were made through a cycle of code inspection, implementation, TypeScript
and production-build checks, and browser testing. Browser checks exposed both
visual issues, such as panels obscuring planets, and development issues, such as
stale optimized React dependencies after introducing an import. The work included
source fixes, cache refreshes, and repeated interaction checks.

This repository describes the actual implementation and its limits. Features
listed in the original brief are not automatically treated as completed work.

## Making the scene lighter

The earlier production build placed approximately 1.28 MB of minified JavaScript
in the Experience chunk, alongside the application entry. Splitting the scene and
workspaces reduced the Experience chunk to approximately 38 KB and moved roughly
1.02 MB into a separate scene download. These are **chunk sizes**, not total page
weight or a measured loading-time improvement. Shared chunks still load, and the
scene is needed after entry.

Probe and flyby motion now update mesh and label refs rather than persisting
telemetry on every frame. Flight state is excluded from new browser saves; older
saves restore discoveries while dropping transient simulations and overlays.
Regression tests cover that migration, fixed manual graphics preferences,
downward-only automatic quality changes, and invalid saved graphics preferences.

## Planet and orbital visuals

The solar planets and Moon use attributed Solar System Scope maps, converted to
WebP at 512 × 256 and 1024 × 512. All 22 variants total approximately 822 KB. The
11 lower-resolution maps total approximately 180 KB. The loader fetches only the
needed maps, caches requests, and keeps a procedural fallback visible.

Earth adds an independently moving cloud layer and a shader-masked night map.
Atmospheric lighting uses world-space normals consistently with the Sun direction.
Rocky surfaces receive small-scale relief. Saturn's rings use radial texture
coordinates, fine density bands, and an analytical shadow instead of a shadow map.
The Sun uses an animated granular surface and a soft halo. Decorative tube-shaped
prominences were removed because their overlapping arcs looked like planetary rings.

Orbit tracks use narrow shader ribbons, periodic marks, and a wake that follows
the body's orbital phase. Moon tracks are centered on their host planets. The
selected track receives more emphasis; the existing orbit toggle controls them.
These paths illustrate the system and do not represent current measured orbits.

Camera framing reserves space for object details and adjusts close-up distance
to the available viewport, including room for Saturn's rings. It avoids adding a
new vertical offset every frame, which previously made inspection drift upward.

The full-screen HUD lets pointer input pass through its empty areas to the 3D
canvas; tools and open panels explicitly receive input. Camera flights yield when
orbit or zoom controls start, then follow a selected body's movement without
resetting the user's viewing angle or distance.

## Deployment preparation

The Vite configuration now includes the installed Nitro plugin. The Vercel build
uses Nitro's `vercel` preset and emits static files plus a Node.js 24 server
function under `.vercel/output`. `vercel.json` declares TanStack Start and the
build command. CI runs tests, type checking, and that production build.

The source can be published to a Git repository and imported into Vercel. Local
generation and smoke checks do not claim that a public deployment has occurred.

## What to verify before a public release

- Entrance, destination search, orbit visibility, and selected-object inspection.
- Earth clouds/night lighting, Saturn rings, and a rocky world's surface.
- Narrow-screen readability and the Power Saver setting on a physical phone.
- Journal persistence across reloads, missions, builder, and postcard output.
- Real-device loading and frame rate, especially with high time-warp settings.
- Asset credits, repository documentation, and the generated Vercel output.

No real-device frame-rate benchmark is included. The graphics tier reduces detail
to preserve interaction, and the Three.js scene remains the largest JS download.

## Validation of this update

The entry flow now starts scene preparation immediately on entry. It retains the
shared loading artwork through base-map loading, shader warm-up, and two drawable
frames, then fades the completed scene into view. The loading milestones reflect
actual work rather than a timed calibration sequence. Two additional regression
tests cover reveal ordering and cancelled startup. A deterministic-star-field
regression test verifies that graphics reductions preserve the remaining stars'
positions and colors, bringing the suite to eight.

Constellations now use small point sprites, faint line segments, and canvas-texture
labels on a camera-centered celestial sphere. Their patterns no longer stretch
as the camera travels. The overlay fades while inspecting an object, and the
existing constellation toggle remains available.

- Eight startup, sky, store, and camera-framing regression tests pass, along with TypeScript checks.
- Local Node and Vercel production builds complete successfully.
- The generated Vercel handler returns HTML with status 200 and status 404 for a missing route.
- Deployment checks verify the Node 24 runtime and all 22 texture files in the output.
- Browser checks cover the orbit overview and Earth inspection at 1280 × 800,
  and a 390 × 844 phone layout with the planet above field notes and no horizontal overflow.
- The higher-detail Earth cloud and night shaders compile without reported shader errors.

Development reloads can still emit React/Drei HTML-root cleanup messages. They did
not block the verified scene interactions; physical-device rendering benchmarks
remain a separate next step.

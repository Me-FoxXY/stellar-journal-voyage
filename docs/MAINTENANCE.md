# Repository maintenance

## Keep the source intentional

The application retains the shared UI components it actually imports. The initial
scaffold included 45 other UI components and a mobile hook that were unreachable
from the application entries. Those files and their unused direct dependencies
were removed after checking static imports, dynamic imports, routing entries,
styles, framework peers, and the production build.

The shared `Button`, `cn` utility, rendering helpers, server error handling,
documented screenshots, and runtime planet maps remain in use. `components.json`
is retained as configuration for generating future interface primitives.
Generate new components when a feature needs them rather than keeping a complete
unused component catalogue in the source tree.

## One package manager

Use npm with `package-lock.json`, matching CI and Vercel. The unused `bun.lock`
was removed. Keep dependency changes and the npm lockfile in the same PR; verify
them with `npm ci` and the checks in the [development guide](DEVELOPMENT.md).

Removing unused dependencies reduces installation and maintenance scope. Unused
modules were already excluded from the production module graph, so their removal
does not imply an equivalent reduction in browser download size or measured FPS.

The local Vercel build's CSS artifact did shrink because Tailwind no longer scans
the removed components: 97.93 kB (16.46 kB gzip) before cleanup versus 54.49 kB
(9.84 kB gzip) afterward. These are generated-file sizes, not timing or frame-rate
measurements; the 3D scene remains the largest JavaScript download.

## What should stay outside Git

`node_modules`, build output, deployment-local configuration, caches, and local
environment files are ignored. They are generated locally and should not be
committed. This cleanup does not remove the dependencies needed to run the local
development server or delete existing deployment settings.

## Before removing a file

1. Check imports and re-exports, including lazy/dynamic imports.
2. Check convention-based entries such as routes, server modules, and build config.
3. Check CSS references, public asset URLs, documentation, and generation scripts.
4. Remove only files whose role is understood; use Git to preserve recoverability.
5. Run relevant tests, type checks, builds, and asset/SSR verification.

Keep asset attribution with the assets and preserve the development record and
archived brief as project history. For prompt curation, see
[selected development prompts](PROMPTS.md).

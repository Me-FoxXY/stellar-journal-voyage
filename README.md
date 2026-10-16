<div align="center">

# Cosmic Observatory

**A living atlas of the universe, built for curiosity.**

Explore a 3D solar system, investigate distant worlds, and keep a journal of your discoveries.

**React · TypeScript · Three.js · TanStack Start**

[Case study](docs/CASE_STUDY.md) · [Development guide](docs/DEVELOPMENT.md) · [CI checks](https://github.com/Me-FoxXY/stellar-journal-voyage/actions/workflows/ci.yml) · [Documentation](docs/README.md)

</div>

![Solar system overview with illuminated orbit tracks and an observatory interface](docs/images/solar-system.jpg)

## The experience

Cosmic Observatory turns an astronomy catalogue into a place to explore. Move from
the solar-system overview to a planet's surface, follow a guided tour, or experiment
with planetary conditions in the world builder. A local discovery journal gives
each visit a sense of continuity.

| Explore                                                                            | Discover                                                                                      | Experiment                                                                         |
| ---------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| Orbit and zoom through a 3D solar system. Search destinations with **Ctrl/⌘ + K**. | Inspect planetary surfaces, atmospheres, and moons. Record discoveries and complete missions. | Launch probes, simulate flybys and eclipses, measure distances, and build a world. |

<table>
  <tr>
    <td width="50%"><img src="docs/images/earth.jpg" alt="Earth inspection with atmospheric lighting and field notes" width="100%" /></td>
    <td width="50%"><img src="docs/images/saturn.jpg" alt="Saturn inspection with detailed ring bands and planetary shadow" width="100%" /></td>
  </tr>
  <tr>
    <td align="center"><sub>Earth: atmosphere, clouds, and night-side lighting</sub></td>
    <td align="center"><sub>Saturn: radial ring bands and analytical shadow</sub></td>
  </tr>
</table>

## Engineering highlights

- **A deliberate entry flow.** The 3D engine loads after entry. The loading screen
  stays visible through base texture preparation, shader warm-up, and the first
  drawable frames.
- **Rendering that adapts.** Local WebP textures, instanced asteroids, reusable
  frame-loop data, and downward-only automatic quality adjustment control scene
  cost. Visitors can also choose a saved graphics mode.
- **A stable exploration interface.** Camera framing reserves space for field
  notes, mouse input takes precedence over camera flights, and deterministic star
  fields preserve the sky when detail is reduced.
- **Progress with a clear boundary.** Zustand persists discoveries and preferences
  in the browser; transient probe and flyby telemetry stays outside saved state.
- **A deployable application.** TanStack Start and Nitro produce a Node.js 24
  Vercel server and static assets. CI checks tests, types, builds, and SSR responses.

Read the [case study](docs/CASE_STUDY.md) for the problems, decisions, tradeoffs, and
evidence behind these choices.

## Run locally

Requires **Node.js 24** and npm. No API keys or account setup are needed.

```sh
git clone https://github.com/Me-FoxXY/stellar-journal-voyage.git
cd stellar-journal-voyage
npm ci
npm run dev
```

Open the local address printed by Vite, normally `http://localhost:5173`.
Drag to orbit, scroll to zoom, and click a world to inspect it. On touch screens,
use one finger to orbit and pinch to zoom.

For commands, keyboard controls, deployment, and troubleshooting, see the
[development guide](docs/DEVELOPMENT.md).

## Project scope

This is an interactive educational visualization. Sizes, distances, speeds, and
lighting are adjusted for readability. Progress stays in the current browser;
the application has no account system or cross-device synchronization. Physical-device
performance measurements and additional accessibility work are on the
[roadmap](docs/ROADMAP.md).

## Design and development

Created and directed by [Me-FoxXY](https://github.com/Me-FoxXY), using an iterative
AI-assisted workflow for implementation, debugging, and documentation. Human
direction, visual feedback, and review shaped the result. The
[development record](docs/VIBE_CODING.md) links that process to requests, commits,
pull requests, and validation.

Planet maps are adapted from **Solar System Scope / INOVE** under **CC BY 4.0**.
See [asset attribution](public/textures/ATTRIBUTION.md) for sources and transformations.

---

[Contributing](CONTRIBUTING.md) · [Roadmap](docs/ROADMAP.md) · [Build notes](docs/BUILD_NOTES.md) · [Development record](docs/VIBE_CODING.md)

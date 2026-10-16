# Vibe-coding development record

## Project statement

Cosmic Observatory is developed through vibe coding: the creator describes the
experience, explores the result, and reports what feels wrong; an AI coding agent
implements changes, investigates failures, and runs technical and browser checks.
The creator supplies direction and acceptance decisions. AI assistance is part of
the implementation and iteration, not just the initial concept.

This record makes that workflow inspectable. It is not an independent audit of
every historical line. Git commits alone cannot establish how code was authored,
and the complete original chat history is not bundled here. The original brief,
specific request excerpts, implementation diffs, screenshots, and PR discussions
provide evidence readers can examine together.

“Vibe-coded” describes the application development process. React, Three.js,
other dependencies, and attributed planet maps are existing third-party work.
It does not mean every library, image, or underlying algorithm was created by AI.

## Human direction and visible iterations

The excerpts below are actual creator requests from the development conversation.
Implementation descriptions are retrospective summaries, not fabricated agent
transcripts. The first three iterations were published together in
[commit 778ca7a](https://github.com/Me-FoxXY/stellar-journal-voyage/commit/778ca7a62c65dc7bf38fd7380c938b6ae1dca9f2).

| Human request excerpt                                                 | AI-assisted iteration                                                                                                                              | Inspectable evidence                                                                                                                                                                                    |
| --------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| “i need to make this orbits and planets as a visually enhanced”       | Added local WebP surfaces, Earth lighting layers, Saturn rings, orbit ribbons, and deployment preparation.                                         | [Solar effects](../src/components/cosmos/SolarEffects.tsx), [orbit tracks](../src/components/cosmos/OrbitalTrack.tsx), [asset notice](../public/textures/ATTRIBUTION.md), [build notes](BUILD_NOTES.md) |
| “after the loading screen there is an delay with showing the planets” | Kept loading artwork through texture preparation, shader warm-up, and two drawable frames; refined constellations and stabilized background stars. | [Readiness gate](../src/lib/scene-readiness.ts), [constellation layer](../src/components/cosmos/ConstellationSky.tsx), [regression tests](../tests/cosmos.test.mjs)                                     |
| “now the mouse actions are not seem to be working”                    | Found a full-screen HUD intercepting pointer input; restored canvas input and stopped camera flights from overwriting user navigation.             | [HUD and entry](../src/components/cosmos/Experience.tsx), [camera rig](../src/components/cosmos/Scene.tsx), [build notes](BUILD_NOTES.md)                                                               |
| “the sun is having two orbits”                                        | Removed decorative prominence tubes whose arcs resembled rings; retained the solar surface and soft glow.                                          | Changes in this branch's PR; [solar effects](../src/components/cosmos/SolarEffects.tsx)                                                                                                                 |
| “next time onwards we will be taking as branch and adding PR's”       | Adopted feature branches, PR descriptions, and a reviewable record of future iterations.                                                           | [Contributing](../CONTRIBUTING.md), [PR template](../.github/pull_request_template.md), repository PR history                                                                                           |

The original [creative brief](PROJECT_BRIEF.md) is a design artifact. Its aspirational
features are not all implemented. [Experience ideas](EXPERIENCE_IDEAS.md) are proposals,
and [the roadmap](../roadmap.md) separates shipped work from future work.

## Visual evidence

These repository screenshots capture the implemented visual direction. They are
not frame-rate benchmarks or proof that all interactions work on every device.

- [Solar system overview](images/solar-system.jpg)
- [Earth inspection](images/earth.jpg)
- [Saturn inspection](images/saturn.jpg)
- [Narrow viewport](images/mobile.jpg)
- [Sun after removing ring-like flares](images/sun.jpg)

## Reproduce the checks

With Node.js 24 installed:

```sh
npm ci
npm test
npm run typecheck
npm run build:vercel
npm run verify:vercel
```

The [CI workflow](../.github/workflows/ci.yml) runs these checks. Its linked runs
and PR checks establish results for specific commits. Local outcomes described
in build notes are separate from hosted CI results. There is no claimed
physical-device performance benchmark or independent AI-authorship certification.

## How future iterations are recorded

Each PR should preserve the human problem, AI-assisted implementation, corrections
after review, actual validation, and remaining limitations. Link screenshots when
appearance changes. Keep exact prompts only when available; otherwise label the
text as a summary. Preserve the Git history rather than replacing it with a
manufactured narrative or synthetic chat transcript.

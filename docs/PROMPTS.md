# Selected development prompts

These user-authored prompts show how the creator directed Cosmic Observatory's
development. Prompts are quoted verbatim from the development conversation;
the implementation notes below them are retrospective summaries. They document
the iteration process rather than a recipe that reproduces an identical build.

## 1. Visual direction

> i need to make this orbits and planets as a visually enhanced and after that i will be posting this as detailed vibe coding website on git and will host on vercel

The resulting work introduced attributed planetary maps, Earth lighting layers,
Saturn rings, orbit ribbons, and Vercel output preparation. The creator supplied
the direction; AI assistance implemented and checked the changes.

Evidence: [implementation commit](https://github.com/Me-FoxXY/stellar-journal-voyage/commit/778ca7a62c65dc7bf38fd7380c938b6ae1dca9f2),
[solar effects](../src/components/cosmos/SolarEffects.tsx),
[asset attribution](../public/textures/ATTRIBUTION.md).

## 2. Feedback on the experience

> i saw some places having troubles, in loading pages, after the loading screen there is an delay with showing the planets and the constellations feels different and not nice

This feedback exposed the difference between a scene module being downloaded and
the scene actually being ready to display. The entry flow gained a readiness
boundary through map preparation, shader warm-up, and initial frames. The sky
also moved to subtle constellation sprites and deterministic star positions.

Evidence: [readiness gate](../src/lib/scene-readiness.ts),
[constellation layer](../src/components/cosmos/ConstellationSky.tsx),
[regression tests](../tests/cosmos.test.mjs).

## 3. A regression found through use

> now the mouse actions are not seem to be working

The investigation found a full-screen HUD intercepting canvas input, plus camera
movement that overwrote the user's zoom. The fix made empty HUD areas transparent
to pointer input and made camera flights yield to controls.

Evidence: [HUD](../src/components/cosmos/Experience.tsx),
[camera rig](../src/components/cosmos/Scene.tsx),
[case-study tradeoffs](CASE_STUDY.md#decisions-that-shaped-the-result).

## 4. A visual correction

> the sun is having two orbits

This is an excerpt from the creator's longer request. Four decorative prominence
tubes were reading as overlapping rings from some angles. They were removed,
retaining the Sun's animated surface and soft glow.

Evidence: [PR #1](https://github.com/Me-FoxXY/stellar-journal-voyage/pull/1),
[Sun after correction](images/sun.jpg).

## 5. Portfolio presentation

> it feels like the repository is not that professional way for showing someone and include in the portfolio.

The repository was reorganized around the product and its engineering decisions:
a visual README, architecture and tradeoffs, a development guide, an archived
brief, and a clearer roadmap. AI assistance stayed disclosed in the supporting
development record.

Evidence: [PR #2](https://github.com/Me-FoxXY/stellar-journal-voyage/pull/2),
[case study](CASE_STUDY.md), [documentation index](README.md).

## Selecting future entries

Keep prompts that explain a meaningful decision, constraint, correction, or
tradeoff. Pair each with a result and evidence, including an unsuccessful approach
when it explains the final decision. Label excerpts and summaries accurately.
Leave routine follow-ups and private information out of the public record.

For the broader process and contributor roles, see the
[AI-assisted development record](VIBE_CODING.md).

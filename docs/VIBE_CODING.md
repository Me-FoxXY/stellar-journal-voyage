# AI-assisted development record

Cosmic Observatory is developed through vibe coding: human product direction,
AI-assisted implementation, and repeated technical and visual review. This record
connects that process to inspectable changes.

## Roles

| Contribution              | Responsibility                                                                                            |
| ------------------------- | --------------------------------------------------------------------------------------------------------- |
| Product direction         | The creator defines the experience, requests improvements, and evaluates the running application.         |
| Implementation assistance | AI coding tools inspect source, implement changes, investigate failures, and help maintain documentation. |
| Validation                | Automated checks cover selected regressions; browser review checks appearance and interactions.           |
| Review and release        | Changes go through branches and pull requests; the creator decides when to merge and publish.             |

## Selected iterations

| Iteration                   | Result                                                                                                                                         | Evidence                                                                                                                                                  |
| --------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Visual and rendering update | Local WebP planet maps, Earth lighting layers, Saturn rings, orbit ribbons, and Vercel preparation.                                            | [Commit 778ca7a](https://github.com/Me-FoxXY/stellar-journal-voyage/commit/778ca7a62c65dc7bf38fd7380c938b6ae1dca9f2), [build notes](BUILD_NOTES.md).      |
| Loading and sky correction  | A readiness boundary for texture/shader preparation and initial frames; subtle constellations and stable star positions across graphics tiers. | [Readiness gate](../src/lib/scene-readiness.ts), [constellation layer](../src/components/cosmos/ConstellationSky.tsx), [tests](../tests/cosmos.test.mjs). |
| Mouse-control correction    | Empty HUD areas pass input to the canvas; camera flights yield to user controls.                                                               | [Experience](../src/components/cosmos/Experience.tsx), [camera rig](../src/components/cosmos/Scene.tsx).                                                  |
| Sun visual correction       | Removed decorative prominence tubes whose overlapping arcs resembled rings.                                                                    | [PR #1](https://github.com/Me-FoxXY/stellar-journal-voyage/pull/1), [Sun screenshot](images/sun.jpg).                                                     |
| Portfolio presentation      | Reorganized the repository around the product, engineering decisions, and a clear development guide.                                           | [Case study](CASE_STUDY.md), [documentation index](README.md), branch and PR history.                                                                     |

<details>
<summary>Original request excerpts</summary>

The following excerpts come from the development conversation. The iteration
summaries above are retrospective descriptions, rather than a full chat export.

- “i need to make this orbits and planets as a visually enhanced”
- “after the loading screen there is an delay with showing the planets”
- “now the mouse actions are not seem to be working”
- “the sun is having two orbits”
- “next time onwards we will be taking as branch and adding PR's”

</details>

## Evidence and scope

The [original brief](archive/PROJECT_BRIEF.md) preserves design input. The
[case study](CASE_STUDY.md) explains decisions and tradeoffs, the
[build notes](BUILD_NOTES.md) record technical observations, and the
[gallery](README.md#gallery) shows the implemented visual direction.
Planned work stays separate in the [roadmap](ROADMAP.md).

The [CI workflow](../.github/workflows/ci.yml) ties automated results to commits.
The [development guide](DEVELOPMENT.md) lists reproducible checks. Screenshots and
browser observations supplement those checks; they are not hardware benchmarks.

This is a documented development process, not an independent audit of every
historical line. Third-party dependencies and the attributed Solar System Scope
maps retain their own authorship. See [asset attribution](../public/textures/ATTRIBUTION.md).

## Maintaining the record

For meaningful changes, preserve the human problem, implementation, review
corrections, actual validation, and limitations in the PR. Add concise entries
here when they explain the project's evolution. Link real commits, screenshots,
and checks, and label request summaries as summaries when an exact prompt is
not available. See [Contributing](../CONTRIBUTING.md).

# A more comfortable, interesting observatory

These are design proposals, not implemented features. The current experience
already has destination search, a grand tour, missions, a journal, graphics modes,
planet inspection, and postcards. The goal is to make those systems easier to
understand and more rewarding before expanding the catalogue.

## Design direction

Let the sky be the main attraction. Give visitors one clear next action, keep
their camera under their control, and let them choose how much motion and
interface detail they want. Interesting moments should emerge from discovering
something, not from constantly competing effects or unsolicited pop-ups.

## First: comfort and confidence

| Priority | Idea                                             | Why it helps                                                                      | Completion signal                                                                                                        | Relative effort |
| -------- | ------------------------------------------------ | --------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ | --------------- |
| 1        | A visible **Return to solar system** button      | A visitor can recover after zooming or travelling far away.                       | One action clears inspection and restores a useful overview without resetting progress.                                  | Small           |
| 2        | A dismissible first-visit controls hint          | Drag, scroll, click, and Escape become discoverable without opening settings.     | Hint stays out of the scene center; dismissal persists; touch users get touch instructions.                              | Small           |
| 3        | A **Calm exploration** preference                | Visitors can stop idle rotation, mouse parallax, meteors, and celebratory motion. | OS reduced-motion preference is respected and explicit choices persist; planet exploration remains usable.               | Medium          |
| 4        | A larger invisible picking area for tiny planets | Small worlds are difficult mouse and touch targets.                               | Mercury and moons can be selected reliably without enlarging their visible artwork or intercepting a neighboring planet. | Medium          |
| 5        | Progressive object details                       | A long facts panel currently competes with the scene and experiments.             | Initial view shows a short introduction and one main action; detailed facts and experiments expand on request.           | Medium          |
| 6        | A compact phone toolbar                          | A narrow screen needs more room for the object being explored.                    | Main actions remain reachable without covering the selected world; less-used tools open from one drawer.                 | Medium          |

Implement the first two together, then test calm exploration and picking accuracy
before changing panel layouts. Measure success with a short task: a first-time
visitor enters, selects a small planet, investigates it, and returns home unaided.

## Next: curiosity with a purpose

| Idea                       | Visitor experience                                                                                               | Keep it grounded                                                                                                      | Relative effort |
| -------------------------- | ---------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- | --------------- |
| Short discovery trails     | Choose “Rocky worlds”, “Moons with oceans”, or “The outer giants” for a three-stop version of the existing tour. | Each stop has one observation and one question; completion never locks free exploration.                              | Medium          |
| A two-world comparison     | Compare Earth and Mars side by side using existing radius, temperature, gravity, and orbit-period data.          | Show units and missing values; distinguish numerical measurements from qualitative descriptions.                      | Medium          |
| Distance and scale mode    | Toggle from the cinematic scene to a readable comparison strip explaining why space is so empty.                 | Clearly label illustrative sizes and compressed distances; do not imply current ephemerides.                          | Medium          |
| A personal discovery shelf | Pin favorite objects and add a short note to the existing local journal.                                         | Explain that notes stay in this browser; support export before introducing accounts.                                  | Medium          |
| A “Notice this” prompt     | Inspection highlights one visible detail: Saturn's ring shadow or Earth's night-side lights.                     | Link the prompt to the actual renderer and available detail tier, so it never asks visitors to see a disabled effect. | Small–Medium    |
| A shareable route          | A URL opens a named object or a short trail for another visitor.                                                 | Encode destination IDs only; do not embed private journal entries or claim cloud progress syncing.                    | Medium          |

## A suggested release sequence

1. **Find your way:** home button, first-visit hints, reliable picking.
2. **Set your pace:** calm exploration, simpler details, phone toolbar.
3. **Follow your curiosity:** short trails, comparisons, contextual observations.
4. **Make it yours:** favorites, journal export, shareable destinations.

For each release, check keyboard and touch navigation, visible focus, motion
preferences, text contrast, loading failures, and the ability to recover to the
overview. Add automated coverage for behavior with meaningful state transitions;
use browser checks for actual pointer targeting and scene appearance.

## Ideas to defer

Live astronomical feeds, account systems, public leaderboards, multiplayer, and
more full-screen effects add operational or rendering cost before improving the
core visit. Revisit them after real-device loading and interaction measurements.
Keep future factual content sourced and dated rather than presenting a decorative
simulation as a live scientific instrument.

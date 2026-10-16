# Contributing

## Branches and pull requests

Start each change from an up-to-date `main`, with a clean working tree. Use a
descriptive `feat/`, `fix/`, or `docs/` branch and open a pull request targeting
`main`. Keep unrelated changes in separate pull requests. Do not push changes
directly to `main`; the owner reviews and decides when to merge.

```sh
git switch main
git pull --ff-only origin main
git switch -c fix/describe-the-problem
```

After implementing and reviewing the diff:

```sh
npm test
npm run typecheck
npm run build:vercel
npm run verify:vercel
git diff --check
git add <changed-files>
git commit -m "Describe the resulting behavior"
git push -u origin <branch-name>
```

Open the pull request on GitHub. Explain the problem, resulting behavior, and
validation. For visual changes, include a screenshot and test the relevant UI
with a mouse and at a narrow viewport. Confirm asset attribution when adding
media. GitHub Actions runs the automated checks on branches and pull requests.

These are repository conventions. Branch protection must be configured separately
in GitHub settings if enforcement is wanted.

## Documentation changes

Keep the root README focused on the product, visual examples, and engineering
highlights. Put setup and deployment instructions in the
[development guide](docs/DEVELOPMENT.md), decisions and tradeoffs in the
[case study](docs/CASE_STUDY.md), and proposed features in the
[roadmap](docs/ROADMAP.md). Archived design input belongs under `docs/archive/`.

For documentation-only changes, check formatting, relative links, image paths,
and consistency with the actual source. Record runtime checks as not applicable
when application code is unchanged; do not mark checks as run if they were not.

## Keeping the vibe-coding record useful

Keep a small [selection of prompts](docs/PROMPTS.md) that explains meaningful
decisions and corrections, paired with outcomes and evidence. Keep the README
focused on the product; full chat dumps and routine follow-ups do not belong there.

Summarize the human request and AI-assisted work in the PR. Link changed files,
commits, screenshots, and checks that actually exist. Add meaningful iterations
to [the development record](docs/VIBE_CODING.md). Label reconstructed request
summaries as summaries; preserve exact prompts only when available and appropriate
to publish. Do not publish credentials, local machine details, or private chat
exports. Record limitations and remaining work instead of presenting planned
features or unmeasured performance as completed results.

Use npm and its lockfile for dependencies. Follow the
[maintenance guide](docs/MAINTENANCE.md) when adding or removing scaffold code.

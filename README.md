# locked-workflows

[![ci](https://github.com/fullstack-school/locked-workflows/actions/workflows/ci.yml/badge.svg)](https://github.com/fullstack-school/locked-workflows/actions/workflows/ci.yml) [![Node 24.7+](https://img.shields.io/badge/node-24.7%2B-2f6f4f)](https://nodejs.org) [![Article](https://img.shields.io/badge/article-fullstack.school-2f6f4f)](https://fullstack.school/github-actions-lockfile/) [![Open in Codespaces](https://img.shields.io/badge/open_in-Codespaces-24292f?logo=github&logoColor=white)](https://codespaces.new/fullstack-school/locked-workflows)

Five GitHub Actions workflows a coding agent wrote, scanned with zizmor as written, after `gh actions-lock`, and after the fixes, plus a tag moved under a workflow with and without the lockfile.

<!-- run compare -->
```console
$ npm run -s counts
zizmor 1.33.1, 5 workflows, 2026-12-09
audit                     written   locked    fixed
unpinned-uses                  18        0        0
artipacked                      4        4        0
excessive-permissions           2        2        0
cache-poisoning                 1        1        0
dangerous-triggers              1        1        0
total                          26        8        0
```

## What it shows

Scanned on 9 December 2026 with zizmor 1.33.1 and gh-actions-lock v0.5.1; the moved-tag runs ran the same day on GitHub-hosted `ubuntu-latest`. The article: [What does a GitHub Actions lockfile fix in your agent's workflows?](https://fullstack.school/github-actions-lockfile/)

- The agents referenced 18 actions by tag and pinned none. The lockfile cleared all 18 `unpinned-uses` findings and left the other 8 as they were: 4 checkouts that keep the token on disk, 2 workflow-wide write permissions, 1 setup-node cache in a release job, 1 `issue_comment` trigger.
- The drop comes from `actions.lock` itself. The same narrowed workflows without it still give 26.
- The lockfile pins what the agent picked, old majors included: all 12 entries were at least one major release behind on 9 December 2026, `actions/checkout@v4.4.0` against v7.0.1 ([results/latest-releases.json](results/latest-releases.json)).
- A tag moved forward to an unreviewed commit ran that commit without the lockfile; with it, the job ran the locked commit. After a history rewrite the locked job stopped at "Set up job": `Lockfile pin a8e2ed7… does not match ref v1.0.0`.

## Run it

```bash
git clone https://github.com/fullstack-school/locked-workflows.git && cd locked-workflows
npm install
npm test          # counts, lockfile coverage, the moved-tag record; a fresh scan when zizmor is on PATH
npm run counts    # the table above, from results/scan.json
npm run scan      # rescan all stages: needs zizmor 1.32+ on PATH, GH_TOKEN for its online audits
```

To lock the agent's workflows again, from `agent-workflows/locked/` with the [gh-actions-lock](https://github.com/github/gh-actions-lock) extension installed: `GH_ACTIONS_LOCK_REPO_ROOT=$PWD gh actions-lock`.

## Use it in your project

Lock your workflows once (`gh actions-lock`, commit `.github/workflows/actions.lock`), then add [workflow-checks.yml](.github/workflows/workflow-checks.yml) and lock it too. It fails a pull request when an action isn't locked, a locked tag has moved, or zizmor finds what the lockfile leaves:

<!-- include: .github/workflows/workflow-checks.yml#checks -->
```yaml
- uses: actions/checkout@v7.0.1
  with:
    persist-credentials: false
- name: Every action is locked and every pin still matches its tag
  env:
    GH_TOKEN: ${{ github.token }}
  run: |
    gh extension install github/gh-actions-lock --pin v0.5.1
    gh actions-lock --verify
- name: zizmor finds nothing the lockfile leaves
  env:
    GH_TOKEN: ${{ github.token }}
  run: pipx run zizmor==1.33.1 --format github .
```

Run zizmor on a git checkout. Version 1.33.1 reads `actions.lock` only when the folder it scans is a git repository; on a plain copy of the same files it reports every action as unpinned again.

## How it works

| File | What it does |
|---|---|
| [agent-workflows/PROMPTS.md](agent-workflows/PROMPTS.md) | The five requests, one per agent, and what each agent saw |
| `agent-workflows/written/` | The workflows exactly as the agents wrote them |
| `agent-workflows/locked/` | The same after `gh actions-lock`: `actions.lock`, and each `@v4` narrowed to a full version |
| `agent-workflows/fixed/` | The locked set with zizmor's fixes and one ignore, with its reason |
| [src/scan.ts](src/scan.ts) | Copies each stage into a fresh git repo and runs zizmor on it; writes `results/scan.json` |
| [src/findings.ts](src/findings.ts), [src/counts.ts](src/counts.ts) | Counts findings per audit and prints the table |
| [results/moved-tag.json](results/moved-tag.json) | The moved-tag runs: the commit each tag pointed at, what each job ran, the run ids |
| [moved-tag/](moved-tag) | The two workflows that ran the test, and the lockfile they ran with |
| [fullstack-school/moving-tag-action](https://github.com/fullstack-school/moving-tag-action) | The action whose tags were moved, a stand-in for a third-party action |

The moved-tag workflows ran from `.github/workflows/` at commits `53040a7`, `33d86bc` and `08a8b50`, and were moved to `moved-tag/` afterwards: the action's tags now point at a rewritten history, so the locked one would fail on every push. The runs are on the Actions tab: [locked, refused](https://github.com/fullstack-school/locked-workflows/actions/runs/48429033274), [unlocked, ran commit C](https://github.com/fullstack-school/locked-workflows/actions/runs/48429033290).

## What the tests prove

- The agents pinned none of their 18 action references (`test/counts.test.ts`).
- The lockfile clears every `unpinned-uses` finding and changes no other audit's count.
- Narrowing `@v4` to `@v4.4.0` without the lockfile clears nothing.
- Seven edits and one ignore with a reason take the eight findings left to zero.
- `actions.lock` lists every action each locked workflow uses, and locking changed only the 18 `uses:` lines (`test/lockfile.test.ts`).
- The recorded runs: without the lockfile each job ran the tag's commit; with it, the locked commit or nothing (`test/moved-tag.test.ts`).
- Every action the agents chose was at least one major release behind on the day (`test/releases.test.ts`).
- A fresh zizmor 1.33.1 scan matches the committed results (`test/rescan.test.ts`, skipped without zizmor).

## Limits

- Five workflows from one model on one day. Another agent, or the same one on another day, writes different files; the agents here already set `permissions:` and kept `${{ }}` out of `run:` lines, which is why zizmor found no template injection.
- Counts are zizmor's regular persona. Its auditor persona reports 42 findings as written and 24 locked, with the same 18 `unpinned-uses` cleared.
- The lockfile doesn't pin reusable workflow calls: this repo's `ci.yml` pins the kit's by commit SHA.
- The moved-tag test ran on a public repo without the Require lockfile policy. With the policy on, a workflow missing from `actions.lock` doesn't run at all.

MIT licence. Questions and corrections: [open an issue](https://github.com/fullstack-school/locked-workflows/issues).

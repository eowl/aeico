# Aeico Agent Skills

Aeico's Agent Skills. Install them into your project so your AI coding agent knows how to use Aeico without reading the docs by hand. They follow the [Agent Skills](https://agentskills.io/) specification.

## What's included

| Skill | Maps to npm package | Use when you... |
|---|---|---|
| [`aeico`](./aeico/SKILL.md) | `aeico` (meta package) | import from `'aeico'` — entry overview, routing to the other skills |
| [`aeico-element`](./aeico-element/SKILL.md) | `aeico-element` | write Web Components: props, decorators, lifecycle, events, styles |
| [`aeico-view`](./aeico-view/SKILL.md) | `aeico-view` | write templates with `build()`, `render()`, keyed lists, props syntax |
| [`aeico-ssr`](./aeico-ssr/SKILL.md) | `aeico-ssr` | render Aeico components to HTML on the server (DSR + hydration) |
| [`aeico-localize`](./aeico-localize/SKILL.md) | `aeico-localize` | add i18n with `t()` / `locale` |
| [`aeico-signals`](./aeico-signals/SKILL.md) | `aeico-signals` | use the standalone TC39 Signals polyfill |

Each skill has a short `SKILL.md` plus `references/` files that the agent reads only when it needs more detail.

## Install

### With `npx skills add` (recommended)

```bash
# Install all Aeico skills into your project
npx skills add <owner>/aeico

# Or install only the skills that match the packages you use
npx skills add <owner>/aeico --skill aeico-element aeico-view

# Using the meta package
npx skills add <owner>/aeico --skill aeico aeico-element aeico-view
```

Replace `<owner>` with the GitHub account that hosts the aeico repository. The installer copies each skill into your agent's convention directory (e.g. `.claude/skills/<name>/SKILL.md` for Claude Code, `.github/skills/<name>/SKILL.md` for VS Code Copilot, `.cursor/skills/` for Cursor).

### Manual copy

Copy the skill directories you need into your agent's skills directory:

```bash
mkdir -p .claude/skills        # Claude Code
cp -r skills/aeico-element skills/aeico-view .claude/skills/
```

Common target directories:

| Agent | Directory |
|---|---|
| Claude Code | `.claude/skills/<name>/SKILL.md` |
| VS Code Copilot | `.github/skills/<name>/SKILL.md` |
| Cursor | `.cursor/skills/<name>/SKILL.md` |

## How the skills load (and why installing all is fine)

Agent Skills load in layers:

1. At startup the agent reads only each `SKILL.md` frontmatter (`name` + `description`).
2. A skill's body is read only when the task matches its `description`.
3. `references/*.md` files are read only when the body points to them for that task.

So a project that only uses `aeico-element` + `aeico-view` does not "load" `aeico-ssr` when all skills are installed — the SSR skill is simply never read because its description doesn't match the task. If you prefer, use `--skill` to install just the subset you need.

## Updating

Re-run the install command after upgrading Aeico packages to refresh the skills. If you copied manually, replace the skill directories with the latest from the aeico repository.

## Authoring notes

- Frontmatter `name` must equal the directory name; `description` must state when the skill should be used (it is the only text the agent sees before deciding to load the skill).
- Run `npm run skills:check` at the repo root to validate frontmatter and `references/` links before committing.

# @owlmetry/cli

CLI for [Owlmetry](https://owlmetry.com) — self-hosted metrics tracking for mobile and backend apps.

Manage projects, apps, metrics, funnels, and events from the terminal. Ships with AI skill files to teach your coding agent how to use Owlmetry.

## Install

```bash
npm install -g @owlmetry/cli
```

## Quick Start

```bash
# Sign up or log in
owlmetry auth send-code --email you@example.com
owlmetry auth verify --email you@example.com --code 123456

# Save your credentials
owlmetry setup --endpoint https://api.owlmetry.com --api-key owl_agent_...

# Explore
owlmetry projects
owlmetry apps
owlmetry events --last 1h
owlmetry metrics
owlmetry funnels
```

For a web app, pass the site hostname as the bundle ID: `owlmetry apps create --project-id <id> --name "My Site" --platform web --bundle-id app.example.com`.

## AI Skills

Owlmetry's six Claude Code skills (`owlmetry-cli`, `owlmetry-swift`, `owlmetry-android`, `owlmetry-browser`, `owlmetry-node`, `owlmetry-investigate-issues`) live in the [owlmetry-skills](https://github.com/owlmetry/owlmetry-skills) plugin marketplace. Run:

```bash
owlmetry skills
```

for the install snippet (`/plugin marketplace add` + `/plugin install`).

## Contributing

Relative imports use `.js` extensions (e.g. `import { x } from "./shared/index.js"`) to satisfy ESM resolution under `module: ESNext` / `moduleResolution: bundler`. Preserve the extension when adding or editing files.

`src/shared/` is **vendored** from the monorepo's `packages/shared/` and every file is marked `AUTO-GENERATED` — don't edit by hand. Refresh against a sibling `../owlmetry/` checkout with:

```bash
npm run sync-shared
```

## Links

- [Website](https://owlmetry.com)
- [GitHub](https://github.com/owlmetry/owlmetry-cli)

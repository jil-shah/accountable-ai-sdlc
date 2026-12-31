# Accountable

Read [`docs/spec.md`](docs/spec.md) first. It is the source of truth for the whole product. Keep it up to date when product behavior changes.

## Where to find things

Each change has a folder at `docs/changes/<branch name>/` containing `intent.md` for the problem and desired outcome and `plan.md` for the implementation steps. Use `git branch --show-current` to identify the current branch. Within `docs/changes/`, read only the current branch's folder. If it doesn't exist, skip the other folders.

- [`docs/TECH_STACK.md`](docs/TECH_STACK.md) describes the technology stack.
- [`docs/STANDARDS.md`](docs/STANDARDS.md) defines the coding standards to follow.
- [`docs/STATUS.md`](docs/STATUS.md) covers progress, setup and verification.
- [`docs/REVIEW.md`](docs/REVIEW.md) lists review checks.

This repo is part of a course by Ed Donner. If the student needs help, read `course/for_agents/`.

Update `docs/STATUS.md` when you finish a piece of work

## Testing

Run `npm run check` from the repository root before handing off changes. It checks formatting, lint rules, complexity, types and secrets, then runs `npm test` with pytest, Vitest and Playwright in desktop Google Chrome. Both unit test suites must reach 80% coverage. Any failing check fails the command.

CI runs `npm run check:quick`, which skips Playwright. Use the same command for quick checks during development and run the full check locally before merging. Use `npm run format` to apply Prettier and Ruff formatting.

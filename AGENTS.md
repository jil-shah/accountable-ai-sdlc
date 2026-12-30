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

Run `npm test` from the repository root before handing off changes. It runs all backend tests with pytest, frontend unit tests with Vitest, and end-to-end tests with Playwright in desktop Google Chrome. It runs all three suites even when one fails and exits with a nonzero status if any suite fails.

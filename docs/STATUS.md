# Accountable status

The [product specification](spec.md) describes the current CRM. Each change keeps its intent and plan in `docs/changes/<branch name>/`. The original MVP documents now live in `docs/changes/mvp/`.

The [agent instructions](../AGENTS.md) and [review checklist](REVIEW.md) now refer to the same [coding standards](STANDARDS.md).

The local CRM has five sections. Organizations, contacts, deals, activities, follow-ups, and pipeline order are saved in SQLite. Dashboard figures and pipeline changes use the same sales rules. The Dashboard and Pipeline follow the [Follow-up Desk mockup](mockups/follow-up-desk.html).

Record IDs now stay retired after deletion or a sample reset. Existing records keep their IDs when the app upgrades the database. Pipeline columns accept drops across their full width and at the footer. Activity forms reject nonexistent local times during daylight-saving changes and preserve the recorded occurrence of a repeated hour when editing other fields.

The shared sidebar has a keyboard-accessible **Dark mode** toggle. Accountable starts in light mode and remembers the browser profile's choice. The selected mode also applies to the sales chart, dialogs and native controls. See the [dark mode intent](changes/dark-mode/intent.md) and [implementation plan](changes/dark-mode/plan.md).

## First-time setup

Install Node.js 24 or later with npm, uv, and desktop Google Chrome. Run the setup commands from the repository root while connected to the internet.

```sh
uv python install 3.12
uv sync --locked
npm ci
```

In Windows PowerShell, use `npm.cmd` in place of `npm` if PowerShell blocks the npm script.

For the checks, install [Gitleaks](https://github.com/gitleaks/gitleaks/releases) 8.30.1 on your PATH or unpack the binary into `.cache/gitleaks/` at the repository root.

## Start Accountable

```sh
npm run dev
```

Open [Accountable](http://127.0.0.1:5173) in Chrome. The API listens on port 8000. Both services use the installed dependencies, bundled fonts, and loopback connections, so you can start and use the app offline after setup. Press Ctrl+C to stop both services.

The first launch creates `accountable.db` at the repository root and adds sample records. Later launches preserve the current records, including an empty database. Set `ACCOUNTABLE_DB_PATH` before starting the app to use a different SQLite file.

## Check changes

Run `npm run check` before handing off changes. It runs every check and exits with a nonzero status if any fail. Use `npm run check:quick` to skip only the Chrome tests.

The [CI workflow](../.github/workflows/ci.yml) runs on pushes to every branch. It scans Git history and the checkout with Gitleaks before setting up Node.js, uv, and project dependencies. It then runs `npm run check:quick` for formatting, lint, type and secret checks plus the pytest and Vitest suites. Run `npm run check` locally before merging to include Playwright in desktop Google Chrome.

- Git, EditorConfig, Prettier and Ruff use LF line endings on every platform. Both checks flag CRLF and mixed endings in tracked and non-ignored untracked text files. Run `npm run format` to normalize line endings and apply Prettier and Ruff formatting.
- ESLint applies the recommended JavaScript, TypeScript, React Hooks and accessibility rules. ESLint and Ruff limit each function to a cyclomatic complexity of 15.
- TypeScript and ty check the frontend and backend types.
- Gitleaks scans Git history, staged changes and the working tree, including untracked source files. The working tree scan allows the local, Git-ignored `.env` and skips generated dependencies, caches and build output.
- pytest measures backend coverage including branches. Vitest checks frontend statements, branches, functions and lines. Each threshold is 80%. Browser tests do not contribute to coverage.

## Git and Codex hooks

During local setup, `npm ci` installs [Lefthook](../lefthook.yml). Run `npx lefthook install` to reinstall it. Before a commit, Lefthook formats staged frontend and Python files and stages the fixes. It then runs ESLint, Ruff, TypeScript, ty and a Gitleaks scan of staged changes. Tests stay out of the commit hook.

In a trusted checkout, open `/hooks` in the Codex CLI and review and trust both [project hooks](../.codex/hooks.json). Codex skips untrusted hooks.

- `Stop` runs `npm run check:quick` at the end of a turn. A failure sends the diagnostics back to Codex for one correction. The next stop proceeds without running the hook again.
- `PreToolUse` denies patches targeting `.env`, explicit file operations on that path and shell commands that mention it, except for simple reads. It allows `.env.example`. This check inspects tool arguments. It cannot prevent an arbitrary program from computing a path or writing indirectly.

## Codex project subagents

Both agents run on GPT-6.2 Sol with medium reasoning. Ask Codex to use `reviewer` to review branch changes against the [review checklist](REVIEW.md) and report findings by severity using read-only commands.

With Accountable running, ask Codex to use `ui-check` to inspect the pages in light and dark mode against the spec and brand skill. The [project configuration](../.codex/config.toml) connects Playwright MCP. The agent reports issues and saves screenshots under the Git-ignored `.playwright-mcp/` directory.

## Run the tests

```sh
npm test
```

The command runs the full pytest, Vitest, and Playwright suites. It runs all three suites even when one fails and returns a nonzero exit code if any suite fails. Browser tests start their own services with installed Google Chrome, available loopback ports, and a fresh database for each scenario. The test databases are separate from `accountable.db`.

## Reset to the sample data

```sh
npm run seed
```

This replaces all organizations, contacts, deals, histories, activities, and follow-ups in the selected database with fresh sample records. Use this command only when you want to discard your current records.

## Verification

The dark mode walkthrough in desktop Chrome checked all five sections, organization, contact and deal details, and an unknown route in both modes. The saved mode survived reloading, closing and reopening a tab, and starting Chrome again with the same profile. The [Dashboard light](changes/dark-mode/dashboard-light.png), [Dashboard dark](changes/dark-mode/dashboard-dark.png), [Pipeline light](changes/dark-mode/pipeline-light.png), and [Pipeline dark](changes/dark-mode/pipeline-dark.png) screenshots use the same seeded data and 1440 × 900 viewport. The light baseline comparison found differences only in the added toggle and the recent-activity timestamps generated during seeding.

Chrome checks measured text contrast for chart axes and tooltips, stage headers, a lifted pipeline card, dialogs, form placeholders, and loading, error and validation messages. The chart axis labels measured 10.66:1 and the tooltip text measured 8.93:1. The other sampled text pairs reached at least 6.40:1. At 1090 × 850, the dark Pipeline scrolled to Lost without horizontal page overflow.

The appearance browser test pauses the entry module on reload to check the saved dark page background and browser theme color before React renders. It measures contrast from the axis labels and tooltip text that Chart.js draws on the canvas. A separate Chrome check verified both modes paint correctly in the production build with the app assets blocked.

For the first-paint and chart contrast fixes, the default full run hit time limits in existing tests. `npm run check:quick` passed with one Vitest worker, and all nine Chrome tests passed with Playwright's `--timeout=120000` option.

For dark mode, `npm run check` passed formatting, lint, type and secret checks, all 46 pytest tests, all 30 Vitest tests and all nine Chrome tests. Backend coverage was 94.41%. Frontend coverage was at least 84.97% on all four measures. The shared Playwright fixture has a separate timeout for service setup. The startup and reset test uses Playwright's longer timeout because it starts both services twice and runs the sample reset.

On Windows, the frontend build and all 54 automated tests passed. The headed Chrome walkthrough used a loopback-only connection and a separate database. It covered all five sections, a keyboard move to Won, logging an activity, and completing its follow-up. The browser console showed no errors. The reset command restored the sample records in the walkthrough database.

Three separate `npm test` runs each introduced one temporary failure in pytest, Vitest, or Playwright. Each run completed all three suites and exited with code 1.

Playwright compared the live Dashboard and Pipeline with Follow-up Desk in desktop Chrome at 1440 × 900 and 1090 × 850. The Dashboard panels now align across columns, with compact follow-up dates and a clearer chart. The Pipeline shows open and total deal counts above compact stage cards. The walkthrough checks panel alignment and confirms that the laptop board scrolls to Lost without horizontal page overflow.

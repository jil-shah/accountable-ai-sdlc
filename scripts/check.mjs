import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { root, runAll, start, startJs, startPython } from './processes.mjs'

const frontend = resolve(root, 'frontend')
const [mode, ...files] = process.argv.slice(2)
const format = mode === '--format'
const quick = mode === '--quick'
const precommit = mode === '--pre-commit'
const localScanner = resolve(
  root,
  '.cache/gitleaks',
  process.platform === 'win32' ? 'gitleaks.exe' : 'gitleaks',
)
const gitleaks = existsSync(localScanner) ? localScanner : 'gitleaks'
const scan = (...args) => start(gitleaks, [...args, '--redact', '--no-banner', '--verbose', '.'])

const steps = []
if (mode === '--format-staged') {
  const web = files.filter((file) => file.startsWith('frontend/'))
  const python = files.filter((file) => file.startsWith('backend/'))
  if (web.length) {
    steps.push([
      'Prettier',
      () =>
        startJs(
          'prettier',
          'prettier',
          ['--write', '--ignore-unknown', '--', ...web.map((file) => resolve(root, file))],
          frontend,
        ),
    ])
  }
  if (python.length) {
    steps.push(['ruff format', () => startPython(['-m', 'ruff', 'format', '--', ...python])])
  }
} else if (!precommit) {
  steps.push(
    [
      'LF line endings',
      () => start(process.execPath, ['scripts/line-endings.mjs', ...(format ? ['--write'] : [])]),
    ],
    [
      'Prettier',
      () =>
        startJs(
          'prettier',
          'prettier',
          [format ? '--write' : '--check', '.', '--ignore-path', '../.gitignore'],
          frontend,
        ),
    ],
    [
      'ruff format',
      () => startPython(['-m', 'ruff', 'format', ...(format ? [] : ['--check']), 'backend']),
    ],
  )
}

if (!format && mode !== '--format-staged') {
  steps.push(
    ['ESLint', () => startJs('eslint', 'eslint', ['.', '--max-warnings=0'], frontend)],
    ['ruff check', () => startPython(['-m', 'ruff', 'check', 'backend'])],
    ['tsc', () => startJs('typescript', 'tsc', ['--noEmit'], frontend)],
    ['ty', () => startPython(['-m', 'ty', 'check', 'backend'])],
    ['Gitleaks (staged changes)', () => scan('git', '--staged')],
  )
}

if (!format && !precommit && mode !== '--format-staged') {
  steps.push(
    ['Gitleaks (history)', () => scan('git', '--log-opts=--all')],
    ['Gitleaks (working tree)', () => scan('dir', '--config', 'scripts/gitleaks-worktree.toml')],
    [
      'npm test',
      () =>
        start(process.execPath, [
          process.env.npm_execpath,
          'test',
          '--',
          ...(quick ? ['--unit-only'] : ['--workers=1']),
        ]),
    ],
  )
}

process.exitCode = await runAll(steps)

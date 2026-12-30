import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { root, runAll, start, startJs, startPython } from './processes.mjs'

const frontend = resolve(root, 'frontend')
const format = process.argv.includes('--format')
const quick = process.argv.includes('--quick')
const localScanner = resolve(
  root,
  '.cache/gitleaks',
  process.platform === 'win32' ? 'gitleaks.exe' : 'gitleaks',
)
const gitleaks = existsSync(localScanner) ? localScanner : 'gitleaks'
const scan = (...args) => start(gitleaks, [...args, '--redact', '--no-banner', '--verbose', '.'])

const steps = [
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
]

if (!format) {
  steps.push(
    ['ESLint', () => startJs('eslint', 'eslint', ['.', '--max-warnings=0'], frontend)],
    ['ruff check', () => startPython(['-m', 'ruff', 'check', 'backend'])],
    ['tsc', () => startJs('typescript', 'tsc', ['--noEmit'], frontend)],
    ['ty', () => startPython(['-m', 'ty', 'check', 'backend'])],
    ['Gitleaks (history)', () => scan('git', '--log-opts=--all')],
    ['Gitleaks (staged changes)', () => scan('git', '--staged')],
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

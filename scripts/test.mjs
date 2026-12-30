import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { root, runAll, startJs, startPython } from './processes.mjs'

const temporary = await mkdtemp(join(tmpdir(), 'accountable-pytest-'))
const suites = [
  [
    'pytest',
    () => startPython(['-m', 'pytest', '--cov', '-p', 'no:cacheprovider', '--basetemp', temporary]),
  ],
  ['Vitest', () => startJs('vitest', 'vitest', ['run', '--coverage'], resolve(root, 'frontend'))],
]
if (!process.argv.includes('--unit-only')) {
  suites.push([
    'Playwright Test',
    () => startJs('@playwright/test', 'playwright', ['test', ...process.argv.slice(2)]),
  ])
}

try {
  process.exitCode = await runAll(suites)
} finally {
  await rm(temporary, { recursive: true, force: true })
}

const { spawnSync } = require('node:child_process')
const { readFileSync } = require('node:fs')
const { resolve } = require('node:path')

const event = JSON.parse(readFileSync(0, 'utf8'))
if (event.stop_hook_active) process.exit(0)

const check = spawnSync('npm run check:quick', {
  cwd: resolve(__dirname, '..'),
  shell: true,
  encoding: 'utf8',
  windowsHide: true,
  timeout: 540_000,
})

if (check.status !== 0) {
  const output = [check.error?.message, check.stderr, check.stdout].filter(Boolean).join('\n')
  const details = output.length > 16000
    ? output.slice(0, 8000) + '\n… output truncated …\n' + output.slice(-8000)
    : output
  console.log(JSON.stringify({
    decision: 'block',
    reason: 'npm run check:quick failed. Fix the failures and rerun the checks before finishing.\n' + details,
  }))
}

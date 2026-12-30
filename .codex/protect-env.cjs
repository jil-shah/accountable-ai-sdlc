const { readFileSync } = require('node:fs')

const { tool_name: tool, tool_input: input } = JSON.parse(readFileSync(0, 'utf8'))

function isEnv(path) {
  return typeof path === 'string' && /(?:^|[\\/:])\.env[. ]*$/i.test(path.trim())
}

function targetsEnv(patch) {
  // Only inspect patch headers. File contents can legitimately mention .env.
  const paths = patch.matchAll(/^\*\*\* (?:Add File|Update File|Delete File|Move to): (.+)$/gm)
  return Array.from(paths).some(([, path]) => isEnv(path))
}

function shellTargetsEnv(command) {
  // Mutations can be redirects, utilities, or code passed to an interpreter.
  if (/^\s*(?:cat|type|Get-Content|Get-Item|Test-Path)\s+(?:-LiteralPath\s+)?['"]?[\w./\\:-]+['"]?\s*$/i.test(command)) {
    return false
  }
  return /(?:^|[^\w.-])\.env(?![\w.-])/i.test(command)
}

function containsEnvPath(value) {
  if (value && typeof value === 'object') return Object.values(value).some(containsEnvPath)
  return isEnv(value)
}

function blocksEdit() {
  const command = input?.command ?? input?.cmd ?? input?.patch ?? input
  if (tool === 'apply_patch' && typeof command === 'string') return targetsEnv(command)
  if (tool === 'Bash' || tool === 'exec_command') return shellTargetsEnv(command)
  if (/^(?:Read|view_image)$|__read(_file)?$/i.test(tool)) return false
  return containsEnvPath(input)
}

if (blocksEdit()) {
  console.log(JSON.stringify({
    hookSpecificOutput: {
      hookEventName: 'PreToolUse',
      permissionDecision: 'deny',
      permissionDecisionReason: 'Codex must not edit .env. Use .env.example for configuration examples.',
    },
  }))
}

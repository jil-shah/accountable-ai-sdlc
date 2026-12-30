import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'

const write = process.argv.includes('--write')
const entries = execFileSync(
  'git',
  ['ls-files', '--eol', '--cached', '--others', '--exclude-standard', '-z'],
  { encoding: 'utf8' },
)

let count = 0
for (const entry of entries.split('\0')) {
  const separator = entry.indexOf('\t')
  const metadata = entry.slice(0, separator)
  if (!/\bw\/(crlf|mixed)\b/.test(metadata) || metadata.includes('attr/-text')) continue

  const path = entry.slice(separator + 1)
  count++
  if (write) {
    // Latin-1 maps each byte one-to-one, preserving the file's original encoding.
    const content = readFileSync(path, 'latin1')
    writeFileSync(path, content.replaceAll('\r\n', '\n'), 'latin1')
  } else {
    console.error(`${path} contains CRLF line endings`)
  }
}

if (write) console.log(`Files normalized to LF: ${count}`)
else if (count) {
  console.error('Run npm run format to normalize line endings.')
  process.exitCode = 1
} else console.log('All text files use LF.')

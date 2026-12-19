// Fails if any part of the mod could use up some of the weekly limit.
// Run it with: node tests/no-usage.mjs
// It reads what `claude plugin validate` says the mod calls and listens to, and
// allows only what is on these lists, none of which reaches Claude.
import { execSync } from 'node:child_process'
import { readFileSync, readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const CALLS = [
  'audio.play', 'clock.after', 'clock.every', 'clock.now', 'clock.sleep',
  'command.register', 'fs.exists', 'state.get', 'state.set', 'store.get', 'store.set',
  'ui.open', 'ui.resolve', 'ui.toast',
]
const HEARS = [
  'session.start', 'session.measure', 'command.run', 'turn.start',
  'turn.complete', 'tool.call', 'ui.fault', 'ui.message', 'ui.render',
]

const root = fileURLToPath(new URL('..', import.meta.url))
const said = execSync('claude plugin validate .', { cwd: root, encoding: 'utf8' })
const lineOf = label => new RegExp(`register\\.tsx ${label}: (.*)`).exec(said)?.[1]
const bad = []

const calls = lineOf('calls')
const hears = lineOf('hooks')
if (calls === undefined || hears === undefined) {
  bad.push('validate no longer says what the mod calls and hears')
} else {
  for (const [, call] of calls.matchAll(/\$\.([\w.]+)/g)) {
    if (!CALLS.includes(call)) bad.push(`calls $.${call}`)
  }
  for (const [, event] of hears.matchAll(/(?:^|, )([a-z]+\.[\w.]+)(?=[{,]|$)/g)) {
    if (!HEARS.includes(event)) bad.push(`listens to ${event}`)
  }
}
for (const file of readdirSync(`${root}hooks`).filter(name => /\.tsx?$/.test(name))) {
  const source = readFileSync(`${root}hooks/${file}`, 'utf8')
  // What goes on to Claude goes on as it came.
  for (const [call] of source.matchAll(/\bnext\((?!e\))[^)]*\)/g)) bad.push(`${file}: ${call}`)
  for (const [word] of source.matchAll(/\bcontext:|\bfetch\(|\$\[/g)) bad.push(`${file}: ${word}`)
}
if (!/isTextDisplayOnly: true/.test(readFileSync(`${root}hooks/register.tsx`, 'utf8'))) {
  bad.push('/toucans answers with a text that Claude would read')
}

if (bad.length > 0) {
  console.error(`Could use up the weekly limit:\n- ${bad.join('\n- ')}`)
  process.exit(1)
}
console.log('Nothing here can use up the weekly limit.')

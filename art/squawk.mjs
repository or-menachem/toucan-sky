// Makes the squawks from nothing but numbers and writes them to assets/.
// Run after editing: node art/squawk.mjs
import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const RATE = 22_050
let seed = 11
const noise = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff) * 2 - 1

// One cry: from `high` to `low` hertz in `long` seconds, with a rasp of `rasp` hertz.
function cry({ high, low, long, rasp, bend = 0.25 }) {
  const n = Math.floor(long * RATE)
  const out = new Float64Array(n)
  let phase = 0
  let a = 0
  let b = 0
  for (let i = 0; i < n; i++) {
    const t = i / n
    // Up a little first, then down.
    const pitch = (t < bend ? low + (high - low) * Math.sin((t / bend) * Math.PI / 2) : high + (low - high) * ((t - bend) / (1 - bend)) ** 1.4) * (1 + 0.02 * Math.sin(i / 90))
    phase += pitch / RATE
    const saw = 2 * (phase % 1) - 1
    const pulse = phase % 1 < 0.3 ? 1 : -0.45
    const rough = 0.55 + 0.45 * Math.sign(Math.sin((2 * Math.PI * rasp * i) / RATE))
    const raw = (0.55 * saw + 0.45 * pulse + 0.22 * noise()) * rough
    // A beak is a small room: it rings near 1.9 kHz.
    const f = 2 * Math.sin((Math.PI * (1500 + 700 * Math.sin(Math.PI * t))) / RATE)
    a += f * b
    b += f * (raw - a - 0.35 * b)
    const loud = Math.min(1, t / 0.04) * Math.min(1, (1 - t) / 0.3)
    out[i] = (0.75 * b + 0.35 * a) * loud
  }

  return out
}

const gap = seconds => new Float64Array(Math.floor(seconds * RATE))
const join = parts => {
  const out = new Float64Array(parts.reduce((sum, one) => sum + one.length, 0))
  let at = 0
  for (const one of parts) {
    out.set(one, at)
    at += one.length
  }

  return out
}

const SQUAWKS = [
  [cry({ high: 980, low: 520, long: 0.28, rasp: 74 })],
  [cry({ high: 1180, low: 760, long: 0.12, rasp: 92 }), gap(0.04), cry({ high: 1080, low: 560, long: 0.24, rasp: 80 })],
  [cry({ high: 720, low: 360, long: 0.36, rasp: 52, bend: 0.4 })],
  [cry({ high: 1420, low: 980, long: 0.1, rasp: 110 }), gap(0.03), cry({ high: 1500, low: 1040, long: 0.1, rasp: 110 }), gap(0.03), cry({ high: 1380, low: 700, long: 0.16, rasp: 96 })],
  [cry({ high: 620, low: 900, long: 0.22, rasp: 60, bend: 0.1 }), cry({ high: 1100, low: 480, long: 0.22, rasp: 70 })],
]

SQUAWKS.forEach((parts, i) => {
  const sound = join(parts)
  const peak = sound.reduce((most, one) => Math.max(most, Math.abs(one)), 0)
  const bytes = Buffer.alloc(44 + sound.length * 2)
  bytes.write('RIFF', 0)
  bytes.writeUInt32LE(36 + sound.length * 2, 4)
  bytes.write('WAVEfmt ', 8)
  bytes.writeUInt32LE(16, 16)
  bytes.writeUInt16LE(1, 20)
  bytes.writeUInt16LE(1, 22)
  bytes.writeUInt32LE(RATE, 24)
  bytes.writeUInt32LE(RATE * 2, 28)
  bytes.writeUInt16LE(2, 32)
  bytes.writeUInt16LE(16, 34)
  bytes.write('data', 36)
  bytes.writeUInt32LE(sound.length * 2, 40)
  // Half of full loudness: it plays beside someone's work.
  sound.forEach((one, k) => bytes.writeInt16LE(Math.round((one / peak) * 0.5 * 32_767), 44 + k * 2))
  writeFileSync(fileURLToPath(new URL(`../assets/squawk-${i + 1}.wav`, import.meta.url)), bytes)
  console.log(`squawk-${i + 1}`, bytes.length, `${(sound.length / RATE).toFixed(2)}s`)
})

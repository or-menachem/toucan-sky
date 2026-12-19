import { FRAME } from './frame'
// The sign in the middle: how much of the week is used, and when it starts over.
// It is a drawing of its own, the size of the scene and laid over it, so that
// the countdown can change without the birds starting their flights again.

const BIG: Readonly<Record<string, string>> = {
  '0': '.###.##.####.####.####.####.##.###.',
  '1': '..##..###...##...##...##...##..####',
  '2': '.###.##.##...##..##..##..##...#####',
  '3': '####....##...##.###....##...######.',
  '4': '...##..###.#.###..#######...##...##',
  '5': '#######...####....##...####.##.###.',
  '6': '.###.##...####.##.####.####.##.###.',
  '7': '#####...##..##...##..##...##...##..',
  '8': '.###.##.####.##.###.##.####.##.###.',
  '9': '.###.##.####.##.####...##...##.###.',
  '%': '##..###.##...#...#...#...##.###..##',
  '-': '...............#####...............',
  D: '####.##.####.####.####.####.######.',
  H: '##.####.####.#########.####.####.##',
  S: '.######...##....###....##...######.',
  T: '#####..##...##...##...##...##...##.',
  O: '.###.##.####.####.####.####.##.###.',
  U: '##.####.####.####.####.####.##.###.',
  C: '.###.##.####...##...##...##.##.###.',
  A: '.###.##.####.#########.####.####.##',
  N: '##..####.####.#######.####.####..##',
  P: '####.##.####.######.##...##...##...',
  R: '####.##.####.######.###..####.##.##',
  Y: '##.####.####.##.###..###...#....#..',
  '!': '.###..###..###...#........###..###.',
  M: '#...###.#############.#.##...##...#',
  B: '####.##.####.######.##.####.######.',
  E: '#######...##...####.##...##...#####',
  F: '#######...##...####.##...##...##...',
  G: '.###.##.####...##.####.####.##.###.',
  I: '####..##...##...##...##...##..####.',
  J: '..###...##...##...##...####.##.###.',
  K: '##.####.######.###..####.##.####.##',
  L: '##...##...##...##...##...##...#####',
  Q: '.###.##.####.####.####.##.###...###',
  V: '##.####.####.####.##.###..###...#..',
  W: '#...##...##.#.##.#.######.###...###',
  X: '##.####.##.###...#...###.##.####.##',
  Z: '#####...##..##..##..##...##...#####',
  ' ': '',
}
const SMALL: Readonly<Record<string, string>> = {
  '0': '####.##.##.####', '1': '.#.##..#..#.###', '2': '###..#####..###', '3': '###..#.##..####',
  '4': '#.##.####..#..#', '5': '####..###..####', '6': '####..####.####', '7': '###..#.#..#..#.',
  '8': '####.#####.####', '9': '####.####..####', '%': '#.#..#.#.#..#.#', M: '#.########.##.#',
  A: '.#.#.#####.##.#', E: '####..##.#..###', F: '####..##.#..#..', G: '.###..#.##.#.##',
  H: '#.##.#####.##.#', I: '###.#..#..#.###', K: '#.##.###.#.##.#', N: '##.#.##.##.##.#',
  R: '##.#.###.#.##.#', S: '.###...#...###.', T: '###.#..#..#..#.', W: '#.##.#######.##',
  ' ': '',
}

/** The outline of some words: centred on x = 180 unless it starts at `from`, `size` pixels to a dot. */
export const letters = (
  words: string,
  y: number,
  size: number,
  isBig: boolean,
  from?: number,
): string => {
  const wide = isBig ? 5 : 3
  const step = (wide + 1) * size
  const left = from ?? Math.round(180 - (words.length * step - size) / 2)
  let d = ''

  ;[...words].forEach((letter, at) => {
    const dots = (isBig ? BIG : SMALL)[letter] ?? ''
    for (let row = 0; row * wide < dots.length; row++) {
      for (const run of dots.slice(row * wide, (row + 1) * wide).matchAll(/#+/g)) {
        const w = run[0].length * size
        d += `M${left + at * step + run.index * size} ${y + row * size}h${w}v${size}h-${w}z`
      }
    }
  })

  return d
}

const text = (
  words: string,
  y: number,
  size: number,
  isBig: boolean,
  color: string,
  from?: number,
) => {
  const d = letters(words, y, size, isBig, from)

  return `<path transform="translate(1 1)" fill="#0b0d20" d="${d}"/><path fill="${color}" d="${d}"/>`
}

// One digit of the clock: the figures it will show, one under the other, behind
// a window the size of one. The strip moves up a figure each `unit` seconds.
const digit = (x: number, y: number, count: number, unit: number, left: number) => {
  let d = ''
  for (let k = 0; k < count; k++) {
    const dots = BIG[String(count - 1 - k)] ?? ''
    for (let row = 0; row < 7; row++) {
      for (const run of dots.slice(row * 5, row * 5 + 5).matchAll(/#+/g)) {
        d += `M${run.index} ${k * 9 + row}h${run[0].length}v1h-${run[0].length}z`
      }
    }
  }
  const lap = count * unit
  const gone = (lap - (left % lap)).toFixed(2)

  return `<svg x="${x}" y="${y}" width="6" height="8" viewBox="0 0 6 8"><g class="d${count}" style="animation-duration:${lap}s;animation-delay:-${gone}s"><path transform="translate(1 1)" fill="#0b0d20" d="${d}"/><path fill="#ffffff" d="${d}"/></g></svg>`
}

const prefix = (hours: number) =>
  hours >= 24 ? `${Math.floor(hours / 24)}D ${hours % 24}H ` : hours > 0 ? `${hours}H ` : ''

// `left` seconds, as 3D 14H 05M 09S. It runs by itself until it is drawn again.
export const ticking = (left: number, y: number): string => {
  const hours = Math.floor(left / 3600)
  const now = prefix(hours)
  const start = Math.round(180 - ((now.length + 7) * 6 - 1) / 2) + now.length * 6
  const before = (words: string) =>
    text(words, y, 1, true, '#ffffff', start - words.length * 6)
  const turn = `animation-delay:${(left % 3600).toFixed(2)}s`

  return (
    `<g class="gone" style="${turn}">${before(now)}</g>` +
    (hours > 0 ? `<g class="come" style="${turn}">${before(prefix(hours - 1))}</g>` : '') +
    digit(start, y, 6, 600, left) +
    digit(start + 6, y, 10, 60, left) +
    text('M', y, 1, true, '#ffffff', start + 12) +
    digit(start + 24, y, 6, 10, left) +
    digit(start + 30, y, 10, 1, left) +
    text('S', y, 1, true, '#ffffff', start + 36)
  )
}

export const SIGN_CSS = `.d6{animation:d6 1s steps(6) infinite}.d10{animation:d10 1s steps(10) infinite}
@keyframes d6{to{transform:translateY(-54px)}}
@keyframes d10{to{transform:translateY(-90px)}}
.gone{animation:gone .01s step-end both}.come{animation:come .01s step-end both}
@keyframes gone{from{opacity:1}to{opacity:0}}
@keyframes come{from{opacity:0}to{opacity:1}}`

/** In words, to the minute. */
export const countdown = (minutes: number): string => {
  const days = Math.floor(minutes / 1440)
  const hours = Math.floor(minutes / 60) % 24
  const rest = `${minutes % 60}M`

  return days > 0
    ? `${days}D ${hours}H ${rest}`
    : hours > 0
      ? `${hours}H ${rest}`
      : rest
}

/** A few small, faint words about `x`, with their feet at `y`. */
const note = ({ words, x, y }: Note): string => {
  const wide = words.length * 4 - 1
  const left = Math.round(x - wide / 2)

  // No shadow under letters this small: they stand on a faint plate instead.
  return (
    `<path fill="#1b1f3a" opacity=".3" d="M${left - 2} ${y - 7}h${wide + 4}v9h-${wide + 4}z"/>` +
    `<path fill="#ffffff" opacity=".85" d="${letters(words, y - 5, 1, false, left)}"/>`
  )
}

/** What the little tree says of itself. */
export type Note = { words: string; x: number; y: number }

/** `percent` is null before the first reading, `left` (seconds) when no reset is known. */
export const sign = (
  percent: number | null,
  left: number | null,
  small: Note | null = null,
): string => {
  const number = percent === null ? '--%' : `${Math.round(percent)}%`
  const words =
    text(number, 35, 2, true, '#ffffff') +
    // Half as large again, about the middle of its top edge.
    `<g transform="translate(-90 -27) scale(1.5)">${
      left !== null
        ? ticking(left, 54)
        : text(percent === null ? 'WAITING' : 'FRESH WEEK', 55, 1, false, '#ffffff')
    }</g>`

  return `<svg xmlns="http://www.w3.org/2000/svg" ${FRAME}><style>${SIGN_CSS}</style><path fill="#1b1f3a" opacity=".6" d="M116 31h128v1h1v36h-1v1h-128v-1h-1v-36h1z"/>${words}${small === null ? '' : note(small)}</svg>`
}

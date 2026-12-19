import * as art from './art'
import { DECOR } from './decor'
import { TOP } from './frame'
import type { Holiday, Today } from './holiday'

// What a holiday puts into the picture: things in the grass, in the trees and
// in the air. It moves by the classes of `scene.ts`.

const at = (x: number, y: number, body: string, css = '') =>
  `<g transform="translate(${x} ${y})"><g${css}>${body}</g></g>`
const moves = (name: string, late: number, lasts?: number) =>
  ` class="${name}" style="animation-delay:-${late.toFixed(1)}s${lasts === undefined ? '' : `;animation-duration:${lasts.toFixed(1)}s`}"`

/** Things that fall all over the sky. */
const falling = (pieces: readonly string[], count: number, lasts: number): string => {
  let out = ''
  for (let i = 0; i < count; i++) {
    out += at((i * 139) % 350, 244, pieces[i % pieces.length] as string, moves('fall', (i * 2.3) % lasts, lasts + (i % 4)))
  }

  return out
}

// How low a string hangs at `x`, from one tree to the other.
const dip = (x: number) => Math.round(TOP + 13 + 15 * (1 - ((x - 180) / 176) ** 2))
const string = (): string => {
  let d = ''
  for (let x = 4; x < 356; x += 8) {
    d += `M${x} ${dip(x)}h8`
  }

  return `<path stroke="#3b2418" d="${d}"/>`
}

/** Little flags on a string. */
const flags = (colors: readonly string[]): string => {
  const paths = colors.map(() => '')
  for (let i = 0; i < 25; i++) {
    const x = 6 + i * 14
    const y = dip(x + 5)
    for (let row = 0; row < 6; row++) {
      paths[i % colors.length] += `M${x + row} ${y + row}h${11 - row * 2}`
    }
  }

  return string() + paths.map((d, i) => `<path stroke="${colors[i]}" d="${d}"/>`).join('')
}

/** Little lights on a string. */
const lights = (colors: readonly string[]): string => {
  let out = string()
  for (let i = 0; i < 24; i++) {
    const x = 10 + i * 15
    out += at(x, dip(x) + 1, `<path stroke="${colors[i % colors.length]}" d="M1 0h2M0 1h4M0 2h4M0 3h4M1 4h2"/>`, moves('glow', (i % 4) * 0.6))
  }

  return out
}

/** `thing` here and there in the two tree tops. */
const inTrees = (things: readonly string[]): string =>
  ([
    [14, 34], [40, -6], [62, 40], [84, 8], [20, -24], [98, 34], [60, -34],
    [344, 34], [318, -6], [296, 40], [274, 8], [338, -24], [258, 32], [298, -34],
  ] as const)
    .map(([x, y], i) => at(x, y, things[i % things.length] as string))
    .join('')

const rockets = (colors: readonly string[]): string =>
  ([[140, -20], [222, -40], [182, 84], [118, -56], [246, 6], [150, 130], [216, 120]] as const)
    .map(([x, y], i) => `<g transform="translate(${x} ${y})" style="--b:-${(i * 0.57).toFixed(2)}s;color:${colors[i % colors.length]}"><use href="#burst"/></g>`)
    .join('')

/** The nine branches: on night `night` that many candles are lit, from the right, and the one in the middle lights them. */
const menorah = (night: number): string => {
  const gold = '#ffd84a'
  let out = `<path stroke="${gold}" d="`
  for (const r of [4, 8, 12, 16]) {
    for (let y = 0; y <= r; y++) {
      const wide = Math.round(Math.sqrt(r * r - y * y))
      out += `M${30 - wide - 1} ${8 + y}h2M${30 + wide - 1} ${8 + y}h2`
    }
  }
  for (let y = 4; y < 28; y++) {
    out += `M29 ${y}h2`
  }
  out += 'M24 28h12M21 29h18"/>'
  for (let i = 0; i < 9; i++) {
    const x = 14 + i * 4
    const isHelper = i === 4
    const top = isHelper ? 0 : 4
    const isLit = isHelper || (i < 4 ? 8 - i : 9 - i) <= night
    out += `<path stroke="${i % 2 ? '#ffffff' : '#8fc4ff'}" d="M${x - 1} ${top}h2m-2 1h2m-2 1h2m-2 1h2"/>`
    if (isLit) {
      out += `<g${moves('glow', i * 0.37, 0.9)}><path stroke="#ff9a2e" d="M${x - 1} ${top - 2}h2m-2 1h2"/><path stroke="#fff3d0" d="M${x - 1} ${top - 3}h1"/></g>`
    }
  }

  return out
}

type Parts = { behind?: string; front?: string; air?: string }
const bit = (id: Holiday, i: number): string => DECOR[id].bits[i] ?? ''

const PARTS: Readonly<Record<Holiday, (day: number) => Parts>> = {
  'rosh-hashanah': () => ({
    behind: inTrees([bit('rosh-hashanah', 1)]),
    air: [[130, 150], [214, 120], [168, 92]].map(([x, y], i) => at(x as number, y as number, bit('rosh-hashanah', 0), moves('buzz', i * 1.7, 5 + i))).join(''),
  }),
  hanukkah: day => ({
    behind: lights(['#4a8ff0', '#ffffff', '#ffd84a']),
    front: at(150, 207, menorah(Math.min(8, Math.max(0, day)))),
  }),
  purim: () => ({
    behind: flags(['#ff5d9e', '#ffd84a', '#4fbf5f', '#8a4fd0', '#4ac8ff']),
    air: falling(['#ff5d9e', '#ffe04a', '#4ac8ff', '#7dff9a', '#b48bff'].map(c => `<path stroke="${c}" d="M0 0h2M0 1h2"/>`), 34, 7),
  }),
  passover: () => ({
    front: [[112, 228, 0], [246, 228, 0.5], [30, 226, 1], [318, 226, 1.4]].map(([x, y, late]) => at(x as number, y as number, bit('passover', 0), moves('leap', late as number))).join(''),
  }),
  'yom-haatzmaut': () => ({
    behind: flags(['#ffffff', '#4a8ff0']) + rockets(['#4a8ff0', '#ffffff', '#8fc4ff']),
    air: [0, 1, 2].map(i => at(172 + i * 6, 200, bit('yom-haatzmaut', 0), moves('rise', i * 1.6))).join(''),
  }),
  'lag-baomer': () => ({
    front: at(160, 196, `<g class="a">${bit('lag-baomer', 0)}</g><g class="b">${bit('lag-baomer', 1)}</g>`),
    air: Array.from({ length: 9 }, (_, i) => at(164 + ((i * 11) % 32), 204, '<path stroke="#ffb84a" d="M0 0h1"/>', moves('rise', i * 0.6, 3 + (i % 3)))).join(''),
  }),
  shavuot: () => ({
    behind: inTrees([0, 1].map(i => at(0, 0, bit('shavuot', i)) + at(5, 3, bit('shavuot', 1 - i)))),
    air: falling([bit('shavuot', 0), bit('shavuot', 1)], 12, 11),
  }),
  christmas: () => ({
    behind:
      lights(['#ff5d6c', '#4fbf5f', '#ffd84a', '#4ac8ff']) +
      inTrees([1, 2, 3].map(i => bit('christmas', i))) +
      // Snow lies on the log.
      '<path stroke="#ffffff" d="M144 209h80m-82 1h84m-84 1h84m-80 1h30m10 0h20m6 0h9"/>',
    air: falling([bit('christmas', 0), '<path stroke="#ffffff" d="M0 0h1"/>', '<path stroke="#ffffff" d="M0 0h2M0 1h2"/>'], 46, 12),
  }),
  halloween: () => ({
    behind: lights(['#ff9a2e', '#8a4fd0', '#9ade4a']),
    air:
      [[70, 92], [200, 128], [268, 84], [150, -30]].map(([x, y], i) => at(x as number, y as number, bit('halloween', 0), moves('buzz', i * 2.1, 6 + i))).join('') +
      `<g opacity=".8">${at(176, 92, bit('halloween', 1), moves('float', 1))}${at(112, 170, bit('halloween', 1), moves('float', 3, 5))}</g>`,
  }),
  thanksgiving: () => ({
    air: falling([0, 1, 2].map(i => bit('thanksgiving', i)), 16, 13),
  }),
  'st-patricks': () => ({
    behind: `${at(50, 66, art.RAINBOW)}${flags(['#4fbf5f', '#ffffff', '#ff9a2e'])}`,
    air: falling([bit('st-patricks', 0)], 12, 11),
  }),
  'july-4': () => ({
    behind: flags(['#e23b3b', '#ffffff', '#4a8ff0']) + rockets(['#ff5d6c', '#ffffff', '#6aa8ff']),
  }),
}

/** What hangs in the trees on the day, for the little one. */
export const hangings = (today: readonly Today[]): readonly string[] =>
  today.flatMap(({ id }) =>
    id === 'christmas' ? [1, 2, 3].map(i => bit(id, i)) : id === 'shavuot' ? [0, 1].map(i => bit(id, i)) : [],
  )

/** What is behind everything in the grass, what stands there, and what is in the air. */
export const festive = (today: readonly Today[]): Required<Parts> => {
  const out = { behind: '', front: '', air: '' }
  today.forEach(({ id, day }, i) => {
    const parts = PARTS[id](day)
    const shift = today.length > 1 ? (i === 0 ? -42 : 42) : 0
    out.behind += parts.behind ?? ''
    out.front += at(150 + shift, 208, DECOR[id].main) + (shift === 0 ? (parts.front ?? '') : `<g transform="translate(${shift} 0)">${parts.front ?? ''}</g>`)
    out.air += parts.air ?? ''
  })

  return out
}

// Snow on the grass, as the last colors of `art.GROUND`.
const NO_SNOW: Readonly<Record<number, string>> = {}
const SNOW: Readonly<Record<number, string>> = { 14: '#d4e6f0', 15: '#ffffff', 16: '#b8d2e2', 17: '#9cbccf' }

/** Other colors for the land and the trees on the day, by their place in `art.GROUND`. */
export const groundFor = (today: readonly Today[]): Readonly<Record<number, string>> => {
  for (const { id } of today) {
    const decor = DECOR[id]
    const leaves: readonly string[] | null = 'leaves' in decor ? decor.leaves : null
    if (leaves !== null) {
      return { ...Object.fromEntries(leaves.entries()), ...(id === 'christmas' ? SNOW : NO_SNOW) }
    }
  }

  return {}
}

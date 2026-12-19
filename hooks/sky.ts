import * as art from './art'
import { TOP } from './frame'

const DAY = 86_400
// The first of `art.GROUND`: six for leaves and five for bark.
const TREE_INKS = 11
const NIGHT = ['#10174a', '#4353a8'] as const
const DAWN = ['#5a78cc', '#ffc9a3'] as const
const NOON = ['#2f9df0', '#c9f3ff'] as const
const SUNSET = ['#4d4fa8', '#ff9c6e'] as const
const DUSK = ['#2b2a72', '#b8649f'] as const

type Stop<T> = readonly [hour: number, value: T]
const SKY: readonly Stop<readonly [string, string]>[] = [
  [0, NIGHT],
  [4.6, NIGHT],
  [6, DAWN],
  [7.7, NOON],
  [16.3, NOON],
  [18, SUNSET],
  [19.2, DUSK],
  [20.8, NIGHT],
  [24, NIGHT],
]
// How much it is night: stars, fireflies and the blue over the land.
const DARK: readonly Stop<number>[] = [
  [0, 1],
  [4.6, 1],
  [7, 0],
  [17, 0],
  [20.8, 1],
  [24, 1],
]

/** Seconds since midnight where the person is. */
export const localSeconds = (ms: number): number => {
  const date = new Date(ms)

  return date.getHours() * 3600 + date.getMinutes() * 60 + date.getSeconds()
}

export const mix = (a: string, b: string, t: number): string => {
  const at = (s: string, i: number) => parseInt(s.slice(i, i + 2), 16)
  const part = (i: number) =>
    Math.round(at(a, i) + (at(b, i) - at(a, i)) * t)
      .toString(16)
      .padStart(2, '0')

  return `#${part(1)}${part(3)}${part(5)}`
}

const valueAt = <T>(
  stops: readonly Stop<T>[],
  hour: number,
  blend: (a: T, b: T, t: number) => T,
): T => {
  const next = Math.max(
    1,
    stops.findIndex(([h]) => h > hour),
  )
  const [from, a] = stops[next - 1] as Stop<T>
  const [to, b] = stops[next] as Stop<T>

  return blend(a, b, Math.min(1, Math.max(0, (hour - from) / (to - from))))
}

const BANDS = 10
const bandColor = (pair: readonly [string, string], i: number) =>
  mix(pair[0], pair[1], i / (BANDS - 1))

export const bandAt = (i: number, hour: number): string =>
  valueAt(
    SKY.map(([h, pair]) => [h, bandColor(pair, i)] as const),
    hour,
    mix,
  )

export const darkAt = (hour: number): number =>
  valueAt(DARK, hour, (a, b, t) => a + (b - a) * t)

/** Where the sun is: up at 6, highest at 12, down at 18. The moon is 12 hours off. */
export const sunAt = (hour: number): readonly [x: number, y: number] => {
  const turn = ((hour - 6) / 12) * Math.PI

  return hour < 5 || hour > 19
    ? [180 + (hour > 19 ? 1 : -1) * 145, 262]
    : [
        Math.round(180 - 150 * Math.cos(turn)),
        Math.round(176 - 216 * Math.sin(turn)),
      ]
}

const percent = (hour: number) => `${Number(((hour / 24) * 100).toFixed(2))}%`

const frames = <T>(
  name: string,
  stops: readonly Stop<T>[],
  css: (value: T) => string,
) => {
  const groups = new Map<string, string[]>()
  for (const [hour, value] of stops) {
    const rule = css(value)
    groups.set(rule, [...(groups.get(rule) ?? []), percent(hour)])
  }

  return `@keyframes ${name}{${[...groups].map(([rule, at]) => `${at.join()}{${rule}}`).join('')}}`
}

// The day runs as one 24-hour animation that starts at the present moment, so
// the sky keeps moving with the clock while the picture stays the same.
export const SKY_CSS = [
  `.t{animation:dark ${DAY}s linear var(--now) infinite}`,
  '.z{animation-name:light}.o{animation-name:orb}',
  ...Array.from(
    { length: BANDS },
    (_, i) =>
      `.s${i}{animation-name:s${i}}` +
      frames(`s${i}`, SKY, pair => `color:${bandColor(pair, i)}`),
  ),
  ...art.GROUND.map((color, i) => {
    const name = `g${String.fromCharCode(97 + i)}`

    return (
      `.${name}{animation-name:${name}}` +
      frames(
        name,
        DARK,
        value => `stroke:${mix(color, '#17205e', value * 0.46)}`,
      )
    )
  }),
  frames('dark', DARK, value => `opacity:${value}`),
  frames('light', DARK, value => `opacity:${1 - value * 0.65}`),
  frames(
    'orb',
    [
      0, 4.9, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 19.1, 24,
    ].map(hour => [hour, sunAt(hour)] as const),
    ([x, y]) => `transform:translate(${x}px,${y}px)`,
  ),
].join('\n')

/** The land in other colors, by their place in `art.GROUND`. */
export const groundCss = (colors: Readonly<Record<number, string>>): string =>
  Object.entries(colors)
    .map(([i, color]) =>
      frames(`g${String.fromCharCode(97 + Number(i))}`, DARK, value => `stroke:${mix(color, '#17205e', value * 0.46)}`),
    )
    .join('')

const NIGHT_BLUE = '#17205e'
const NIGHTFALL = 0.46

/**
 * The same day and night for what stands in another picture than the land:
 * the land's colors, changed as `groundCss` does, and some `inks` by name.
 */
export const dayCss = (
  colors: Readonly<Record<number, string>>,
  inks: readonly (readonly [name: string, color: string])[],
): string => {
  const all = [
    ...art.GROUND.slice(0, TREE_INKS).map((color, i) => [`g${String.fromCharCode(97 + i)}`, colors[i] ?? color] as const),
    ...inks,
  ]

  return (
    `.t{animation:none ${DAY}s linear var(--now) infinite}` +
    all
      .map(([name, color]) =>
        `.${name}{stroke:${color};animation-name:${name}}` +
        frames(name, DARK, value => `stroke:${mix(color, NIGHT_BLUE, value * NIGHTFALL)}`),
      )
      .join('')
  )
}

/** And the same for the party, at any hour. */
export const partyTreeCss = (inks: readonly (readonly [name: string, color: string])[]): string =>
  [
    ...art.GROUND.slice(0, TREE_INKS).map((color, i) => [`g${String.fromCharCode(97 + i)}`, color] as const),
    ...inks,
  ]
    .map(([name, color]) => `.${name}{stroke:${mix(color, '#4a1a8a', 0.34)}}`)
    .join('')

/** The last evening of the week: a sunset over whatever sky there is. */
export const sunset = (): string => {
  let out = ''
  for (let i = 0; i < BANDS; i++) {
    const color = mix('#8a3a9a', '#ff7a2e', i / (BANDS - 1))
    const y = TOP + i * 28
    out += `<g opacity="${(0.34 + i * 0.045).toFixed(2)}"><path fill="${color}" stroke="none" d="M0 ${y}h360v28h-360z"/></g>`
  }

  return out
}

/** Where in the day everything in `.t` starts; set on the whole picture. */
export const startAt = (seconds: number): string =>
  `--now:-${Math.round((seconds + DAY) % DAY)}s`

/** A group that is there at night, and gone by day. */
export const atNight = (seconds: number, body: string): string =>
  `<g class="t" style="opacity:${darkAt(seconds / 3600).toFixed(2)}">${body}</g>`

/** A group that fades at night. */
export const byDay = (seconds: number, body: string): string =>
  `<g class="t z" style="opacity:${(1 - darkAt(seconds / 3600) * 0.65).toFixed(2)}">${body}</g>`

const orb = (seconds: number, half: number, body: string) => {
  const own = (seconds + DAY) % DAY
  const [x, y] = sunAt(own / 3600)

  return `<g class="t o" style="${startAt(own)};transform:translate(${x}px,${y}px)"><g transform="translate(-${half} -${half})">${body}</g></g>`
}

// One stripe of sky, dotted into the one above it.
const band = (i: number, name: string, style: string) => {
  const y = TOP + i * 28

  return `<g class="${name}" stroke="currentColor" style="${style}"><path fill="currentColor" stroke="none" d="M0 ${y - 1}h360v29h-360z"/>${
      i > 0
        ? `<path stroke-dasharray="1 1" d="M0 ${y - 3}h360M1 ${y - 2}h360"/><path stroke-dasharray="1 3" d="M0 ${y - 5}h360M2 ${y - 4}h360"/>`
        : ''
    }</g>`
}

/** At the party the sky has lost its mind: colors run down it, and rays turn. */
export const PARTY_SKY_CSS = `.trip{animation:trip 12s linear infinite}
@keyframes trip{${['#4a1a9a', '#a81f9a', '#d8345f', '#d9752a', '#2a9a72', '#2466c8', '#4a1a9a'].map((c, i) => `${Math.round((i / 6) * 100)}%{color:${c}}`).join('')}}
.spin{transform-origin:180px ${TOP + 42}px;animation:spin 36s linear infinite}
@keyframes spin{to{transform:rotate(360deg)}}
${art.GROUND.map((color, i) => `.g${String.fromCharCode(97 + i)}{stroke:${mix(color, '#4a1a8a', 0.34)}}`).join('')}`

export const partySky = (): string => {
  let out = ''
  for (let i = 0; i < BANDS; i++) {
    out += band(i, 'trip', `animation-delay:-${(24 - i * 0.9).toFixed(1)}s`)
  }
  let rays = ''
  for (let i = 0; i < 14; i++) {
    const [a, b] = [i, i + 0.5].map(k => (k / 14) * 2 * Math.PI) as [number, number]
    const end = (turn: number) =>
      `${Math.round(180 + 360 * Math.cos(turn))} ${Math.round(TOP + 42 + 360 * Math.sin(turn))}`
    rays += `M180 ${TOP + 42}L${end(a)}L${end(b)}z`
  }

  return `${out}<path class="spin" fill="#ffffff" stroke="none" opacity=".16" d="${rays}"/>`
}

export const sky = (seconds: number, isHappy: boolean): string => {
  let out = ''

  for (let i = 0; i < BANDS; i++) {
    out += band(i, `t s${i}`, `color:${bandAt(i, seconds / 3600)}`)
  }

  let stars = ''
  for (let i = 0; i < 68; i++) {
    stars += `M${(i * 97) % 356} ${TOP + ((i * 53) % 230)}h${1 + (i % 2)}`
  }

  return (
    out +
    atNight(seconds, `<path stroke="#fff3d0" d="${stars}"/>`) +
    orb(seconds, 30, isHappy ? art.SUN_HAPPY : art.SUN) +
    orb(seconds - DAY / 2, 24, art.MOON)
  )
}

/** The land and trees, with what `body` puts in the grass. */
export const land = (body: string): string => art.LAND + art.TREES + body

/** Little lights that drift over the grass after dark. */
export const fireflies = (seconds: number): string => {
  let out = ''
  for (let i = 0; i < 14; i++) {
    out += `<path class="glow" style="animation-delay:-${((i * 0.7) % 4.8).toFixed(1)}s" d="M${(i * 73 + 20) % 350} ${150 + ((i * 37) % 82)}h2m-2 1h2"/>`
  }

  return atNight(seconds, `<g stroke="#f4ff8a">${out}</g>`)
}

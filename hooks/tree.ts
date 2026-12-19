import { dice } from './dice'
import type { Holiday, Today } from './holiday'
import { BITTEN, FRUIT, SAPLINGS } from './sapling'
import { mix } from './sky'

// The little tree behind the log. It grows with the five-hour limit, from a
// sprout to a tree full of fruit, and when that limit starts over the flock
// pulls it up and carries it away. It is drawn with the flock, so that a bite
// and a pull come at the same moment as the toucan that does it.

/** Where its foot is: on the grass, just behind the log. */
const X = 183
const FOOT = 211

/** From here on toucans come to eat: below it the fruit hangs among those on the log. */
const FEAST = 45
const FIRST_FRUIT = 35

type Point = readonly [x: number, y: number]
/** A fruit that gets eaten, and where the feet of the toucan are that eats it. */
export type Spot = { fruit: Point; feet: Point; isLeft: boolean }

export type Growth = { stage: number; fruits: number; isFeast: boolean; isFull: boolean }

/** What the tree looks like at `percent` of the five-hour limit. */
export const growthAt = (percent: number): Growth => {
  const used = Math.min(100, Math.max(0, percent))

  return {
    stage: Math.min(SAPLINGS.length - 1, Math.floor(used / 9)),
    fruits: used < FIRST_FRUIT ? 0 : Math.min(9, 1 + Math.floor((used - FIRST_FRUIT) / 8)),
    isFeast: used >= FEAST,
    isFull: used >= 99.5,
  }
}

type Sapling = (typeof SAPLINGS)[number]
const saplingOf = (stage: number) => SAPLINGS[stage] as Sapling
const middleOf = ({ high, ry }: Sapling) => FOOT - high + ry

/** The top row of the tree. */
export const topAt = (percent: number): number => FOOT - saplingOf(growthAt(percent).stage).high

/** Where its few words go: over the crown, and over the toucans on the log. */
export const noteAt = (percent: number): { x: number; y: number } => ({
  x: X,
  y: Math.min(topAt(percent) - (growthAt(percent).isFull ? 10 : 4), 172),
})

// Where fruit hangs, in halves of the crown. The first two get eaten.
const HANGS: readonly Point[] = [
  [-0.74, -0.34], [0.74, -0.34], [0.02, 0.2], [-0.4, 0.52], [0.42, 0.56],
  [-0.22, -0.62], [0.34, -0.3], [-0.78, 0.36], [0.8, 0.34],
]
const hang = (tree: Sapling, i: number): Point => {
  const [a, b] = HANGS[i] as Point

  return [Math.round(X + a * tree.rx) - 2, Math.round(middleOf(tree) + b * tree.ry) - 1]
}

/** The places at the tree where a toucan can eat. */
export const spotsAt = (percent: number): readonly Spot[] => {
  const { stage, fruits, isFeast } = growthAt(percent)
  if (!isFeast) {
    return []
  }

  return [0, 1].slice(0, fruits).map(i => {
    const fruit = hang(saplingOf(stage), i)
    const isLeft = i === 1

    // The tip of a flying toucan's beak is 29 before its feet and 17 above them.
    return { fruit, feet: [fruit[0] + (isLeft ? 31 : -27), fruit[1] + 19], isLeft }
  })
}

// ---- Its colors. The leaves and the bark are the big trees', from `sky.ts`;
// the fruit goes with the leaves of the day.
const MANGO = ['#ffe08a', '#ff9a2e', '#e2542a']
const APPLE = ['#ff9a8a', '#e23b3b', '#9c1f33']
const PLUM = ['#d9a8ff', '#9a4fd8', '#5f2a9a']
const LEMON = ['#fffbd0', '#ffe04a', '#e0a82a']
const FRUIT_OF: Partial<Readonly<Record<Holiday, readonly string[]>>> = {
  'rosh-hashanah': APPLE,
  christmas: APPLE,
  halloween: PLUM,
  thanksgiving: PLUM,
  shavuot: LEMON,
}

/** The three inks of the fruit, for `dayCss`, and its stalk. */
export const fruitInks = (today: readonly Today[]): readonly (readonly [name: string, color: string])[] => {
  const colors = today.map(({ id }) => FRUIT_OF[id]).find(one => one !== undefined) ?? MANGO

  return [
    ...['qh', 'qb', 'qd'].map((name, i) => [name, colors[i] as string] as const),
    ['qg', mix('#3b2418', '#2a7a42', 0.4)],
  ]
}

// ---- The carrying away, in seconds from the moment the limit started over.
const GRIP = 2.7
const LIFT = 4.6
const GONE = 8.4
/** All are back where they would have been, and the new sprout is up. */
export const CARRY_S = 13

// How the tree moves, and everyone who holds it: some tugs, then up and away.
const HAUL: readonly (readonly [time: number, x: number, y: number])[] = [
  [GRIP, 0, 0], [3, 0, -2], [3.3, 0, 0], [3.6, 0, -3], [3.9, 0, 0], [4.2, 0, -5],
  [LIFT, 1, -8], [5.4, 8, -30], [6.4, 60, -72], [7.4, 160, -128], [GONE, 320, -190],
]

export type Stop = readonly [time: number, css: string]
export const frames = (name: string, length: number, stops: readonly Stop[]): string => {
  const rules = new Map<string, string[]>()
  for (const [time, css] of stops) {
    const at = `${Number(((time / length) * 100).toFixed(2))}%`
    rules.set(css, [...(rules.get(css) ?? []), at])
  }

  return `@keyframes ${name}{${[...rules].map(([css, at]) => `${at.join()}{${css}}`).join('')}}`
}
export const put = ([x, y]: Point): string => `translate:${Math.round(x)}px ${Math.round(y)}px`

export type Trip = {
  /** When it leaves what it was doing, and when it is back at it. */
  leaves: number
  returns: number
  way: readonly (readonly [time: number, x: number, y: number])[]
  look: readonly (readonly [time: number, isLeft: boolean])[]
}

/**
 * How toucan `index` of `count` helps with a tree of `percent`. `whereAt` says
 * where it would be, so many seconds after the start, had there been no tree.
 */
export const tripOf = (
  index: number,
  count: number,
  percent: number,
  whereAt: (seconds: number) => { x: number; y: number; isLeft: boolean },
): Trip => {
  const tree = saplingOf(growthAt(percent).stage)
  const turn = count < 2 ? 0 : index / (count - 1)
  const isRight = index % 2 === 1
  const inSide = Math.ceil((count - (isRight ? 1 : 0)) / 2)
  const row = Math.floor(index / 2)
  // Each side holds on from the top of the tree to its foot; a crowd in two lines.
  const high = Math.max(44, tree.high)
  const down = inSide < 2 ? 0.45 : row / (inSide - 1)
  const edge = Math.max(3, tree.rx * Math.sqrt(Math.max(0.06, 1 - (down * 1.5 - 0.6) ** 2)))
  const out = edge + 22 + (inSide > 5 && row % 2 === 1 ? 17 : 0)
  const spot: Point = [X + (isRight ? out + 2 : -out), FOOT - high + 12 + down * (high - 4)]

  const leaves = turn * 0.7
  const arrives = 1.8 + turn * 0.7
  const from = whereAt(leaves)
  const starts = GONE + 0.3 + turn * 1.5
  const returns = starts + 2.2
  const home = whereAt(returns)

  return {
    leaves,
    returns,
    way: [
      [leaves, from.x, from.y],
      [(leaves + arrives) / 2, (from.x + spot[0]) / 2, (from.y + spot[1]) / 2 - 16],
      [arrives, ...spot],
      ...HAUL.map(([time, x, y]) => [time, spot[0] + x, spot[1] + y] as const),
      // Out of sight it goes round to where it comes back in.
      [starts, 410, home.y - 60],
      [(starts + returns) / 2, (410 + home.x) / 2, home.y - 34],
      [returns, home.x, home.y],
    ],
    look: [
      [0, spot[0] < from.x],
      [arrives, isRight],
      [GONE, true],
    ],
  }
}

export const TREE_CSS = `
.pull,.hole,.bud,.trip,.turns,.gone0,.gone1{animation:pull ${CARRY_S}s linear var(--c) both}
.pull{transform-origin:${X}px ${FOOT}px;opacity:0}
.hole{animation-name:hole;opacity:0}
.bud{animation-name:bud;transform-origin:${X}px ${FOOT}px}
.wilt{animation:wilt 2s ease-in var(--c) both;transform-origin:${X}px ${FOOT}px;opacity:0}
.turns,.gone0,.gone1{animation-timing-function:step-end}
.gone1{opacity:0}
.full{animation:full 3.6s ease-in-out infinite alternate}
@keyframes full{from{opacity:.4}to{opacity:1}}
@keyframes wilt{from{opacity:1;transform:none}to{opacity:0;transform:scaleY(.5)}}
`
const haulCss = (): string =>
  frames('pull', CARRY_S, [
    [0, 'opacity:1;translate:0 0;rotate:0deg'],
    ...HAUL.map(([time, x, y], i): Stop => [
      time,
      `opacity:1;translate:${x}px ${y}px;rotate:${time < LIFT ? [0, -3, 0, 3, 0, -4][i] : Math.round((time - LIFT) * 3)}deg`,
    ]),
    [GONE + 0.05, 'opacity:0;translate:320px -190px;rotate:11deg'],
    [CARRY_S, 'opacity:0;translate:320px -190px;rotate:11deg'],
  ]) +
  frames('hole', CARRY_S, [
    [0, 'opacity:0;translate:0 4px'], [LIFT - 0.1, 'opacity:0;translate:0 4px'],
    [LIFT, 'opacity:1;translate:0 0'], [LIFT + 0.5, 'opacity:1;translate:0 -9px'],
    [LIFT + 1.1, 'opacity:0;translate:0 2px'], [CARRY_S, 'opacity:0;translate:0 2px'],
  ]) +
  frames('bud', CARRY_S, [
    [0, 'transform:scale(0)'], [GONE + 1.4, 'transform:scale(0)'],
    [GONE + 2.3, 'transform:scale(1.25)'], [GONE + 2.7, 'transform:scale(1)'], [CARRY_S, 'transform:scale(1)'],
  ])

/** When toucans bite into fruit `spot`, in seconds of a plan that runs `length` seconds round and round. */
export type Meals = { spot: number; length: number; at: readonly number[] }

const at = (x: number, y: number, body: string) => `<g transform="translate(${x} ${y})">${body}</g>`

// Roots, which show once it is out of the ground, and the earth that flies up.
const ROOTS = '<path stroke="#553420" d="M-4 0h8m-7 1h2m1 0h2m1 0h2m-9 1h2m2 0h1m2 0h2m-10 1h1m3 0h1m3 0h2m-7 1h1m4 0h1"/>'
const EARTH = '<path stroke="#75492b" d="M-12 2h2m-1 1h1m5-5h2m-1 1h1m4-4h2m-1 1h1m4 2h2m-2 1h1m4 2h2"/><path stroke="#3b2418" d="M-8-1h1m6-4h2m5 3h1m4 3h1m-18 3h2"/>'

// A soft light in steps, behind the crown of a full tree.
const glow = (tree: Sapling): string =>
  `<g class="full" stroke="none" fill="#fff0a0">${[9, 5]
    .map(more => `<ellipse cx="${X}" cy="${middleOf(tree)}" rx="${tree.rx + more}" ry="${tree.ry + more}" opacity=".16"/>`)
    .join('')}</g>`

// Little things that hang in the big trees on some days hang here too.
const trim = (tree: Sapling, things: readonly string[]): string => {
  if (things.length === 0 || tree.rx < 13) {
    return ''
  }
  const roll = dice(tree.high)

  return ([[-0.5, 0], [0.5, 0.1], [0.06, -0.75], [0.1, 0.66]] as const)
    .map(([a, b], i) =>
      at(Math.round(X + a * tree.rx + roll() * 3) - 3, Math.round(middleOf(tree) + b * tree.ry) - 3, things[i % things.length] as string),
    )
    .join('')
}

const drawn = (percent: number, meals: readonly Meals[], things: readonly string[]): { css: string; body: string } => {
  const { stage, fruits, isFull } = growthAt(percent)
  const tree = saplingOf(stage)
  let css = ''
  let body = (isFull ? glow(tree) : '') + at(X - 34, FOOT - 84, tree.body) + trim(tree, things)

  for (let i = 0; i < fruits; i++) {
    const [x, y] = hang(tree, i)
    const eaten = meals.find(one => one.spot === i && one.at.length > 0)
    if (eaten === undefined) {
      body += at(x, y, FRUIT)
      continue
    }
    const { length } = eaten
    const whole: Stop[] = [[0, 'opacity:1']]
    const half: Stop[] = [[0, 'opacity:0']]
    eaten.at.forEach((time, k) => {
      const next = eaten.at[k + 1] ?? length
      whole.push([time, 'opacity:0'], [Math.min(time + 11, next - 0.5), 'opacity:1'])
      half.push([time, 'opacity:1'], [time + 1.4, 'opacity:0'])
    })
    css += frames(`e${i}`, length, whole) + frames(`h${i}`, length, half)
    const ripe = (name: string, opacity: number, fruit: string) =>
      `<g class="v" style="--l:${length.toFixed(2)}s;animation-name:${name};opacity:${opacity}">${fruit}</g>`
    body += at(x, y, ripe(`e${i}`, 1, FRUIT) + ripe(`h${i}`, 0, BITTEN))
  }

  return { css, body }
}

/** The tree; with `old`, that one is carried off first, by `hands` toucans. */
export const tree = (
  percent: number,
  meals: readonly Meals[],
  things: readonly string[],
  old: number | null,
  hands: number,
): { css: string; body: string } => {
  const now = drawn(percent, meals, things)
  if (old === null) {
    return { css: now.css + (growthAt(percent).isFull ? TREE_CSS : ''), body: now.body }
  }
  const before = drawn(old, [], things).body
  const leaving =
    hands === 0
      ? `<g class="wilt">${before}</g>`
      : `<g class="pull">${at(X, FOOT, ROOTS)}${before}</g><g class="hole">${at(X, FOOT - 3, EARTH)}</g>`

  return { css: now.css + TREE_CSS + haulCss(), body: `<g class="bud">${now.body}</g>${leaving}` }
}

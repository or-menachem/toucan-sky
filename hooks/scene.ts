import * as art from './art'
import { festive, groundFor, hangings } from './festive'
import { FLOCK_CSS, defsFor, flock } from './flock'
import type { Flock } from './flock'
import { FRAME, TOP } from './frame'
import type { Today } from './holiday'
import { letters } from './sign'
import { TOUCANS } from './species'
import { fruitInks } from './tree'
import {
  PARTY_SKY_CSS,
  SKY_CSS,
  byDay,
  dayCss,
  fireflies,
  groundCss,
  land,
  partySky,
  partyTreeCss,
  sky,
  startAt,
  sunset,
} from './sky'

export const MAX_TOUCANS = 24

/** Each toucan is this much of the weekly limit, so a full flock is 96%. */
export const PERCENT_EACH = 4

/** Shown as 100%, so the party starts there. */
export const isPartyAt = (percent: number): boolean => percent >= 99.5

export const toucansFor = (percent: number): number =>
  Math.min(MAX_TOUCANS, Math.floor(Math.max(0, percent) / PERCENT_EACH))

const at = (x: number, y: number, body: string, css = '') =>
  `<g transform="translate(${x} ${y})"><g${css}>${body}</g></g>`

const PARTY_COLORS = ['#ff5d9e', '#ffe04a', '#4ac8ff', '#7dff9a', '#ff9f40', '#b48bff']

// A burst in three drawings, shown one after another.
const BURST = (() => {
  const ring = (r: number, long: number) => {
    let d = ''
    for (let i = 0; i < 12; i++) {
      for (let k = 0; k < long; k++) {
        const a = (i * Math.PI) / 6
        d += `M${Math.round(Math.cos(a) * (r + k * 2))} ${Math.round(Math.sin(a) * (r + k * 2))}h2`
      }
    }

    return d
  }

  return `<defs><g id="burst">${[ring(3, 1), ring(6, 3), ring(15, 4)]
    .map(
      (d, i) =>
        `<path class="burst${i + 1}" style="animation-delay:var(--b)" stroke="${i === 2 ? 'currentColor' : '#fff3d0'}" d="${d}"/>`,
    )
    .join('')}</g></defs>`
})()
const firework = (x: number, y: number, color: string, wait: number): string =>
  `<g transform="translate(${x} ${y})" style="--b:${wait.toFixed(2)}s;color:${color}"><use href="#burst"/></g>`

const partyLights = (): string => {
  const beams = (wide: number) =>
    [-190, -114, -38, 38, 114, 190]
      .map(
        (x, i) =>
          `<path fill="${PARTY_COLORS[(i + wide) % 6]}" stroke="none" opacity=".13" d="M180 ${TOP + 42}L${180 + x - wide} 262h${wide * 2}z"/>`,
      )
      .join('')
  let out = `<g class="sweep">${beams(22)}</g><g class="sweep back">${beams(13)}</g>`

  // Bulbs on a wire that hangs from one tree to the other.
  const dip = (x: number) => Math.round(94 - 26 * (1 - ((x - 180) / 136) ** 2) * -0.3 - 18)
  let wire = ''
  for (let x = 46; x < 316; x += 6) {
    wire += `M${x} ${dip(x)}h6`
  }
  out += `<path stroke="#2a2440" d="${wire}"/>`
  for (let i = 0; i < 14; i++) {
    const x = 52 + i * 19
    out += at(
      x,
      dip(x) + 1,
      `<path stroke="${PARTY_COLORS[i % 6]}" d="M1 0h2M0 1h4M0 2h4M0 3h4M1 4h2"/>`,
      ` class="glow" style="animation-delay:-${(i % 4) * 0.6}s"`,
    )
  }

  return out + at(162, TOP, art.DISCO)
}

const CSS = `
.a,.b{animation:flap .28s step-end infinite}.b{animation-delay:-.14s;opacity:0}
@keyframes flap{0%{opacity:1}50%{opacity:0}}
.buzz{animation:buzz 5s ease-in-out infinite}
@keyframes buzz{0%,to{transform:none}20%{transform:translate(34px,-16px)}45%{transform:translate(62px,8px)}70%{transform:translate(18px,20px)}85%{transform:translate(-14px,6px)}}
.leap{animation:leap 2.4s ease-in-out infinite}
@keyframes leap{0%,40%,90%,to{transform:none}55%{transform:translate(10px,-18px)}70%{transform:translate(20px,0)}80%{transform:translate(10px,-7px)}}
@keyframes drift{from{transform:translateY(-5px)}to{transform:translateY(5px)}}
.cloud{animation:cloud 60s linear infinite alternate}
@keyframes cloud{from{transform:translateX(-14px)}to{transform:translateX(26px)}}
.rise{animation:rise 5s linear infinite}
@keyframes rise{from{transform:translateY(0);opacity:1}70%{opacity:1}to{transform:translateY(-46px);opacity:0}}
.float{animation:drift 4s ease-in-out infinite alternate}
.fall{animation:fall 7s linear infinite}
@keyframes fall{from{transform:translateY(-330px)}to{transform:translateY(0)}}
.sweep{transform-origin:180px ${TOP + 42}px;animation:sweep 5s ease-in-out infinite alternate}.back{animation-duration:3.4s;animation-direction:alternate-reverse}
.beat{animation:beat .6s ease-in-out infinite alternate}
@keyframes beat{from{transform:translateY(1px)}to{transform:translateY(-3px)}}
@keyframes sweep{from{transform:rotate(-24deg)}to{transform:rotate(24deg)}}
.glow{animation:glow 2.4s ease-in-out infinite alternate}
@keyframes glow{from{opacity:.45}to{opacity:1}}
.thump{animation:thump .9s step-end infinite}
@keyframes thump{0%{transform:translateY(0)}50%{transform:translateY(-2px)}}
.burst1,.burst2{opacity:0}
.burst1{animation:burst1 4s step-end infinite}
.burst2{animation:burst2 4s step-end infinite}
.burst3{animation:burst3 4s linear infinite}
@keyframes burst1{0%{opacity:1}6%{opacity:0}}
@keyframes burst2{0%{opacity:0}6%{opacity:1}14%{opacity:0}}
@keyframes burst3{0%,13.9%{opacity:0}14%{opacity:1}55%,100%{opacity:0}}`

const FLOWER_SPOTS = [
  [126, 214], [246, 206], [18, 206], [84, 200], [282, 202], [346, 214],
  [140, 226], [206, 228], [108, 228], [176, 226], [8, 228], [262, 228],
] as const

const confetti = (pieces: number): string => {
  let out = ''
  for (let i = 0; i < pieces; i++) {
    out += `<g transform="translate(${(i * 139) % 350 + 5} 242)"><path class="fall" style="animation-delay:-${((i * 1.9) % 7).toFixed(1)}s;animation-duration:${6 + (i % 4)}s" stroke="${PARTY_COLORS[i % 6]}" d="M0 0h${1 + (i % 2)}M0 1h2"/></g>`
  }

  return out
}

const svg = (css: string, defs: string, body: string, start = ''): string =>
  `<svg xmlns="http://www.w3.org/2000/svg" ${FRAME}><style>${css}
@media (prefers-reduced-motion:reduce){*:not(.t){animation:none!important}.early{opacity:0}}</style>${defs}<g style="${start}" transform="translate(0 .5)" fill="none" stroke-width="1">${body}</g></svg>`

const notes = (spots: readonly (readonly [number, number])[], gap: number, more = ''): string =>
  spots
    .map(([x, y], i) =>
      at(x, y, art.NOTES[i % art.NOTES.length] ?? '', ` class="rise" style="animation-delay:-${(i * gap).toFixed(1)}s${more}"`),
    )
    .join('')

export type Backdrop = {
  /** How many toucans there are: the sky gets happier with each few. */
  count: number
  /** Seconds after midnight. */
  seconds: number
  today: readonly Today[]
  isLastCall: boolean
}

/** Everything behind the toucans. It is a picture of its own, so that they can change without it. */
export const backdrop = ({ count, seconds, today, isLastCall }: Backdrop): string => {
  let flowers = ''
  FLOWER_SPOTS.slice(0, Math.max(0, count - 3)).forEach(([x, y], i) => {
    flowers += at(x, y, art.FLOWERS[i % art.FLOWERS.length] ?? '')
  })
  const day = festive(today)
  const hasRainbow = count >= 9 && today.every(({ id }) => id !== 'st-patricks')

  let out = BURST + sky(seconds, count >= 6)
  out += byDay(
    seconds,
    (hasRainbow ? `<g opacity=".75">${at(50, 66, art.RAINBOW)}</g>` : '') +
      at(112, 4, art.CLOUD_A, ' class="cloud"') +
      at(196, -42, art.CLOUD_B, ' class="cloud" style="animation-duration:43s"'),
  )
  if (isLastCall) {
    out += sunset()
  }
  out += land(flowers) + day.behind

  if (count >= 16) {
    ;([[116, 168], [230, 164], [126, -8]] as const).forEach(([x, y], i) => {
      out += at(x, y, art.BALLOONS[i] ?? '', ` class="float" style="animation-delay:-${i * 1.3}s"`)
    })
  }
  if (count >= 5) {
    out += notes(([[158, 74], [206, 70], [132, 184], [222, 180], [190, 176]] as const).slice(0, Math.ceil(count / 5)), 1.7)
  }
  if (count >= 20) {
    out += confetti(26)
  }

  return svg(SKY_CSS + groundCss(groundFor(today)) + CSS, '', out + day.air + fireflies(seconds), startAt(seconds))
}

/** Behind the party, the same at any hour. */
export const partyBackdrop = (): string => {
  let out = BURST + partySky()
  ;(
    [
      [140, -8], [222, -14], [182, 104], [118, -50], [246, -46],
      [60, -62], [306, -60], [150, 150], [216, 146],
    ] as const
  ).forEach(([x, y], i) => {
    out += firework(x, y, PARTY_COLORS[i % 6] ?? '#ffffff', -i * 0.47)
  })
  out += land('') + partyLights()
  out += at(12, 190, art.SPEAKER, ' class="thump"') + at(322, 190, art.SPEAKER, ' class="thump"')

  return svg(CSS + PARTY_SKY_CSS, '', out)
}

// One flies by and pulls some words after it.
const banner = (words: string): string => {
  const wide = words.length * 6 + 9

  return (
    `<g transform="translate(0 -14)"><g class="tow"><g class="wave"><path stroke="#4a2c18" d="M${wide} 8h14"/>` +
    `<path fill="#9c1f33" stroke="none" d="M-9 2h9v14h-9l5-7zM0 0h${wide}v17h-${wide}z"/><path fill="#fff3d0" stroke="none" d="M1 1h${wide - 2}v15h-${wide - 2}z"/><path fill="#c9283a" stroke="none" d="${letters(words, 5, 1, true, 5)}"/>` +
    `<g transform="translate(${wide + 10} -12)"><use href="#F"/></g></g></g></g>`
  )
}

const TOW_CSS = `
.tow{animation:tow 30s linear var(--e) infinite}
@keyframes tow{from{transform:translateX(-200px)}70%,to{transform:translateX(370px)}}
.wave{animation:wave 1.4s ease-in-out infinite alternate}
@keyframes wave{from{transform:translateY(-2px)}to{transform:translateY(3px)}}`

/**
 * The toucans and the little tree, with nothing behind them, at `seconds` after midnight. The same numbers always give the same
 * text, so a redraw for another reason does not restart them.
 */
export const toucans = (look: Flock, seconds: number, words: string | null = null): string => {
  const { isParty, today } = look
  const { css, body, defs, tree } = flock(look, isParty ? [] : hangings(today))
  // What stands in front of the log also stands in front of the tree behind it.
  const front = isParty ? '' : festive(today).front
  let out = tree + front + body
  if (isParty) {
    out =
      tree +
      `<g class="beat">${body}</g>` +
      at(162, 207, art.CAKE, ' class="thump"') +
      notes([[34, 172], [322, 172], [140, 180], [216, 176]], 1.2, ';animation-duration:2.5s')
  } else if (words !== null) {
    out += banner(words)
  }

  return svg(
    FLOCK_CSS + art.BIRD_CSS + (isParty || front !== '' ? CSS : '') + (words === null || isParty ? '' : TOW_CSS) +
      (look.tree === null ? '' : isParty ? partyTreeCss(fruitInks([])) : dayCss(groundFor(today), fruitInks(today))) +
      css,
    defs,
    out,
    `--e:-${look.elapsed.toFixed(1)}s;--c:-${(look.tree?.carry?.elapsed ?? 0).toFixed(1)}s;${startAt(seconds)}`,
  )
}

/** One toucan by itself for the album; a shadow of it when it has not come yet. */
export const portrait = (species: number, isFound: boolean, isBusy = false): string => {
  const kind = TOUCANS[species]
  const gear = kind?.gear ?? []
  const patterns = kind?.pattern === undefined ? [] : [kind.pattern]
  const vars = [
    kind?.colors ?? '',
    ...gear.map(name => `--g-${name}:inline`),
    ...patterns.map(name => `--p-${name}:inline`),
    kind?.fade === undefined || !isFound ? '' : `opacity:${kind.fade}`,
  ]
    .filter(one => one !== '')
    .join(';')
  const [sky, low] = CARD[kind?.rarity ?? 0] ?? ['#8fd0f0', '#6cb4dc']

  return `<svg xmlns="http://www.w3.org/2000/svg" width="248" height="224" viewBox="-12 -19 62 56" shape-rendering="crispEdges"><style>${art.BIRD_CSS}${isBusy ? `${FLOCK_CSS}` : ''}${isFound ? '' : 'path{stroke:#2a3148!important}'}</style>${only(gear, patterns, isBusy)}<rect x="-12" y="-19" width="62" height="56" fill="${isFound ? sky : '#4a5270'}"/><rect x="-12" y="30" width="62" height="7" fill="${isFound ? low : '#3b4260'}"/><g transform="translate(0 .5)" fill="none" stroke-width="1" style="--d:0s;${vars}">${isBusy ? `<g transform="translate(15 34)"><g class="k jump"><g transform="translate(-15 -34)"><use href="#H"/></g></g></g>` : '<use href="#B"/>'}</g></svg>`
}

// The sky and the ground on a card, by rarity.
const CARD: readonly (readonly [string, string])[] = [
  ['#a8dcf4', '#7cc653'],
  ['#b8ecc0', '#4f9a5c'],
  ['#9cc0ff', '#4a6cc8'],
  ['#d8b4ff', '#8a4fd0'],
  ['#ffe9a0', '#e8a82e'],
]

// A card needs one drawing out of them all.
const only = (gear: readonly string[], patterns: readonly string[], isBusy: boolean): string => {
  const defs = defsFor(gear, patterns)
  const end = defs.indexOf('<g id="B">')
  const id = isBusy ? 'H' : 'B'
  const from = defs.indexOf(`<g id="${id}">`)
  const to = defs.indexOf(`<g id="${isBusy ? 'Z' : 'H'}">`)

  return `${defs.slice(0, end)}${defs.slice(from, to)}</defs>`
}

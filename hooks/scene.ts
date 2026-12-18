import * as art from './art'
import { FLOCK_CSS, FLOCK_DEFS, flock } from './flock'
import { FRAME, TOP } from './frame'
import {
  PARTY_SKY_CSS,
  SKY_CSS,
  byDay,
  fireflies,
  land,
  partySky,
  sky,
  startAt,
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

const CSS = `${FLOCK_CSS}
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
@keyframes burst3{0%,13.9%{opacity:0}14%{opacity:1}55%,100%{opacity:0}}
@media (prefers-reduced-motion:reduce){*:not(.t){animation:none!important}}`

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

// How far into its plans the flock is.
const since = (elapsed: number) => `--e:-${elapsed.toFixed(1)}s`

const wrap = (css: string, body: string, start: string): string =>
  `<svg xmlns="http://www.w3.org/2000/svg" ${FRAME}><style>${CSS}
${art.BIRD_CSS}${css}</style>${FLOCK_DEFS}<g style="${start}" transform="translate(0 .5)" fill="none" stroke-width="1">${body}</g></svg>`

/**
 * The whole week is used, and the full flock has a party. It is the same at any
 * hour. `partySign` goes over it.
 */
export const party = (seed: number, elapsed = 0): string => {
  let out = BURST + partySky()
  ;(
    [
      [140, -8], [222, -14], [182, 104], [118, -50], [246, -46],
      [60, -62], [306, -60], [150, 150], [216, 146],
    ] as const
  ).forEach(([x, y], i) => {
    out += firework(x, y, PARTY_COLORS[i % 6] ?? '#ffffff', -i * 0.47)
  })
  out += land('')
  out += partyLights()
  out += at(12, 190, art.SPEAKER, ' class="thump"')
  out += at(322, 190, art.SPEAKER, ' class="thump"')

  const birds = flock(MAX_TOUCANS, MAX_TOUCANS, seed, true)
  out += `<g class="beat">${birds.body}</g>`
  out += at(162, 207, art.CAKE, ' class="thump"')
  ;([[34, 172], [322, 172], [140, 180], [216, 176]] as const).forEach(([x, y], i) => {
    out += at(x, y, art.NOTES[i % art.NOTES.length] ?? '', ` class="rise" style="animation-delay:-${i * 1.2}s;animation-duration:2.5s"`)
  })

  return wrap(PARTY_SKY_CSS + birds.css, out, since(elapsed))
}

/**
 * The whole picture for `count` toucans, of which those from `from` on are just
 * arriving, at `seconds` after midnight. The same numbers always give the same
 * text, so a redraw for another reason does not restart the birds. `seed` is
 * what the flock gets up to, and `elapsed` how many seconds it has been at it.
 */
export const scene = (
  count: number,
  from: number,
  seconds: number,
  seed = seconds,
  elapsed = 0,
): string => {
  // Only the last few fly in at once: each carries its flying drawings too.
  const firstNew = Math.max(from, count - 4)
  let flowers = ''
  FLOWER_SPOTS.slice(0, Math.max(0, count - 3)).forEach(([x, y], i) => {
    flowers += at(x, y, art.FLOWERS[i % art.FLOWERS.length] ?? '')
  })

  let out = sky(seconds, count >= 6)
  out += byDay(
    seconds,
    (count >= 9 ? `<g opacity=".75">${at(50, 66, art.RAINBOW)}</g>` : '') +
      at(112, 4, art.CLOUD_A, ' class="cloud"') +
      at(196, -42, art.CLOUD_B, ' class="cloud" style="animation-duration:43s"'),
  )
  out += land(flowers)

  if (count >= 16) {
    ;([[116, 168], [230, 164], [126, -8]] as const).forEach(([x, y], i) => {
      out += at(x, y, art.BALLOONS[i] ?? '', ` class="float" style="animation-delay:-${i * 1.3}s"`)
    })
  }

  const birds = flock(count, firstNew, seed, false)
  out += birds.body

  if (count >= 5) {
    ;([[158, 74], [206, 70], [132, 184], [222, 180], [190, 176]] as const)
      .slice(0, Math.ceil(count / 5))
      .forEach(([x, y], i) => {
        out += at(x, y, art.NOTES[i % art.NOTES.length] ?? '', ` class="rise" style="animation-delay:-${i * 1.7}s"`)
      })
  }

  if (count >= 20) {
    out += confetti(26)
  }

  return wrap(SKY_CSS + birds.css, out + fireflies(seconds), `${startAt(seconds)};${since(elapsed)}`)
}
